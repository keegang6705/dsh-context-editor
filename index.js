import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { Session, SessionId, SessionLogOffset } from '@deepseek-ai/dsh-session'

export const name = 'dsh-context-editor'
export const inject = ['webServer', 'connection', 'agents', 'sessions', 'workspaceRegistry']

const API_PREFIX = '/api/dsh-context-editor'
const MUTATION_HEADER = 'x-dsh-context-editor'
const MAX_BODY_BYTES = 64 * 1024 * 1024
const OVERRIDE_SECTION = 'dsh-context-editor:system'
const CONFIG_EVENT_TYPES = [
  'permission/preset', 'sandbox/mode', 'approval/policy',
  'subagent/model-selection-policy', 'model/selection', 'agent-preset/selected',
]

class ApiError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.code = code
    this.status = status
  }
}

function str(payload, key, optional = false) {
  const value = payload?.[key]
  if (value === undefined && optional) return undefined
  if (typeof value !== 'string' || value === '') throw new ApiError('bad-request', `Missing ${key}`)
  return value
}

function textOf(blocks) {
  return (blocks ?? []).filter((b) => b?.type === 'text').map((b) => b.text).join('\n\n')
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function sessionEvents(session) {
  return session.snapshotEvents()
}

function overrideTextOf(session) {
  let text
  for (const event of sessionEvents(session)) {
    if (event.type !== 'system/message') continue
    const message = event.data.message
    const source = message.source ?? {}
    if (source.sections === undefined) { text = undefined; continue }
    if (source.reset) text = undefined
    for (const section of source.sections) {
      if (section.name !== OVERRIDE_SECTION) continue
      if (section.state === 'active') text = message.content[section.contentIndex]?.text ?? ''
      else text = undefined
    }
  }
  return text
}

function installOverride(agentCtx, text) {
  const prompt = agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt
  if (prompt === undefined) return
  prompt.section({ name: OVERRIDE_SECTION, order: 0, text, interpolate: false, complete: true })
}

function lastConfigEvents(events) {
  const latest = new Map()
  for (const event of events) if (CONFIG_EVENT_TYPES.includes(event.type)) latest.set(event.type, event)
  return [...latest.values()].sort((a, b) => a.seq - b.seq)
}

function presetOf(ctx, session, events) {
  let preset
  for (const event of events) if (event.type === 'agent-preset/selected') preset = event.data.agentPreset
  if (preset !== undefined) return preset
  try {
    const projected = ctx.get('agentPresets')?.presetForSession?.(session)
    if (typeof projected === 'string') return projected
  } catch {}
  return session.header?.agentPreset
}

async function openSource(ctx, sessionId) {
  const id = SessionId(sessionId)
  const live = ctx.sessions.get(id)
  if (live !== undefined) {
    return { session: live, agent: ctx.agents.get(id), live: true, release() {} }
  }
  const query = ctx.get('sessionQuery')
  if (query === undefined) throw new ApiError('session-not-live', 'Open this chat once, then try again.', 409)
  let observation
  try {
    observation = await query.observeSession(id)
  } catch (error) {
    throw new ApiError('not-found', `Chat not found: ${String(error?.message ?? error)}`, 404)
  }
  try {
    const session = Session.create(id, observation.events, observation.header, observation.inheritedEventCount, ctx.sessions.messageProjections)
    return { session, agent: undefined, live: false, release() { observation[Symbol.dispose]?.() } }
  } catch (error) {
    observation[Symbol.dispose]?.()
    throw new ApiError('session-not-live', `Open this chat once, then try again. (${String(error?.message ?? error)})`, 409)
  }
}

function anchorOf(session, event) {
  let anchor = event
  while (anchor.surfaceOp !== undefined && anchor.surfaceOp !== 'append') {
    const previous = session.eventAt(anchor.surfaceOp.startSeq)
    if (previous === undefined || previous.seq >= anchor.seq) break
    anchor = previous
  }
  return anchor.seq
}

function surfaceEvents(session) {
  const out = []
  for (const seq of session.surface.nodes) {
    const event = session.eventAt(seq)
    if (event === undefined) continue
    const message = session.deriveEventMessage(event)
    if (message === null) continue
    out.push({ event, message, anchor: anchorOf(session, event) })
  }
  return out
}

function snapshotItems(session) {
  const items = []
  const pendingCalls = new Map()
  let headSeen = false
  const toolEvents = new Map()
  for (const event of sessionEvents(session)) {
    if (event.type === 'tool/result') toolEvents.set(event.data.message.toolCallId ?? event.data.message.source?.callId, event)
  }
  const dropped = []
  for (const { event, message } of surfaceEvents(session)) {
    switch (message.role) {
      case 'system': {
        const head = !headSeen
        headSeen = true
        const sections = message.source?.sections
        const custom = sections?.some((s) => s.name === OVERRIDE_SECTION && s.state === 'active') === true
        items.push({
          kind: 'system', ref: event.seq, head,
          mode: head ? (custom ? 'custom' : 'preset') : 'note',
          text: textOf(message.content),
        })
        break
      }
      case 'user': {
        const kind = message.source?.kind ?? 'user'
        items.push({
          kind: 'user', ref: event.seq, messageId: message.id,
          sourceKind: kind,
          source: message.source,
          label: message.source?.form ?? kind,
          blocks: message.content.map((block) => block.type === 'text' ? { type: 'text', text: block.text } : { type: block.type, opaque: block }),
        })
        break
      }
      case 'assistant': {
        const blocks = message.content.map((block) => {
          if (block.type === 'text' || block.type === 'reasoning') return { type: block.type, text: block.text }
          if (block.type === 'tool-call') {
            const call = { type: 'tool-call', id: block.id, name: block.name, arguments: block.arguments, result: null }
            pendingCalls.set(block.id, call)
            return call
          }
          return { type: block.type, opaque: block }
        })
        items.push({ kind: 'assistant', ref: event.seq, messageId: message.id, turn: event.data?.turn, step: event.data?.step, blocks })
        break
      }
      case 'tool': {
        const callId = message.toolCallId ?? message.source?.callId
        const call = pendingCalls.get(callId)
        if (call === undefined) { dropped.push(event.seq); break }
        pendingCalls.delete(callId)
        call.result = {
          ref: event.seq,
          isError: message.isError === true,
          blocks: message.content.map((block) => block.type === 'text' ? { type: 'text', text: block.text } : { type: block.type, opaque: block }),
        }
        break
      }
      case 'developer':
        break
      default:
        break
    }
  }
  return { items, dropped, toolEvents }
}

function blocksFromWire(blocks) {
  if (!Array.isArray(blocks)) throw new ApiError('bad-request', 'Invalid blocks')
  return blocks.flatMap((block) => {
    if (block?.type === 'text') return typeof block.text === 'string' ? [{ type: 'text', text: block.text }] : []
    if (block?.opaque !== undefined) return [block.opaque]
    return []
  })
}

function syntheticStream(content, time) {
  const records = []
  content.forEach((block, index) => {
    if (block.type === 'text') records.push({ type: 'text-chunks', time0: time, index, dt: [], texts: [block.text] })
    else if (block.type === 'reasoning') records.push({ type: 'reasoning-chunks', time0: time, index, dt: [], texts: [block.text] })
    else if (block.type === 'tool-call') records.push({ type: 'tool-call-chunks', time0: time, index, dt: [], id: block.id, name: block.name, args: [block.arguments] })
  })
  const hasCalls = content.some((block) => block.type === 'tool-call')
  records.push({ type: 'chunk', time, chunk: { type: 'finish', reason: { kind: hasCalls ? 'tool-calls' : 'stop' } } })
  return records
}

function keepReplay(original, content) {
  if (original.length !== content.length) return false
  for (let i = 0; i < content.length; i += 1) {
    if (original[i].type !== content[i].type) return false
    if (content[i].type === 'reasoning' && original[i].text !== content[i].text) return false
  }
  return true
}

function messageId() {
  return randomUUID()
}

function buildSeed(source, wireItems, options) {
  const sourceEvents = sourceEventsOf(source)
  const byseq = (seq) => (Number.isSafeInteger(seq) ? sourceEvents[seq] : undefined)
  const rebuilt = Session.create(SessionId(`session-ctxedit-${randomUUID()}`))
  const now = Date.now()
  let turn = 0
  let step = 0
  let turnOpen = false
  let stepOpen = false
  let turnHasAssistant = false
  let stepHasAssistant = false
  const userSeqMap = new Map()
  let override

  const closeStep = () => {
    if (!stepOpen) return
    rebuilt.append('step/end', { turn, step })
    stepOpen = false
    stepHasAssistant = false
  }
  const closeTurn = () => {
    if (!turnOpen) return
    closeStep()
    rebuilt.append('turn/end', { turn, reason: { kind: 'completed' } })
    turnOpen = false
    turnHasAssistant = false
  }
  const openStep = () => {
    if (!turnOpen) {
      turn += 1
      step = 0
      rebuilt.append('turn/start', { turn })
      turnOpen = true
    }
    if (!stepOpen) {
      step += 1
      rebuilt.append('step/start', { turn, step })
      stepOpen = true
    }
  }

  for (const event of options.configEvents) rebuilt.append(event.type, event.data)

  const items = Array.isArray(wireItems) ? wireItems : []
  let headWritten = false
  for (const item of items) {
    if (item === null || typeof item !== 'object') continue
    if (item.kind === 'system') {
      openStep()
      const original = byseq(item.ref)
      const isHead = !headWritten
      headWritten = true
      if (isHead) {
        if (options.freshSystem || item.mode === 'preset-fresh') {
          rebuilt.append('system/message', { turn, step, message: { id: messageId(), role: 'system', content: [], source: { kind: 'system-prompt' } } }, { surfaceOp: 'append' })
          continue
        }
        const unchanged = original?.type === 'system/message' && item.mode !== 'custom-new' && textOf(original.data.message.content) === item.text
        if (unchanged && item.mode !== 'custom') {
          rebuilt.append('system/message', { ...original.data, turn, step }, { surfaceOp: 'append' })
          continue
        }
        const text = typeof item.text === 'string' ? item.text : ''
        override = text
        rebuilt.append('system/message', {
          turn, step,
          message: {
            id: messageId(), role: 'system',
            content: [{ type: 'text', text }],
            source: { kind: 'system-prompt', complete: true, reset: true, sections: [{ name: OVERRIDE_SECTION, state: 'active', order: 0, contentIndex: 0 }] },
          },
        }, { surfaceOp: 'append' })
        continue
      }
      const text = typeof item.text === 'string' ? item.text : ''
      if (original?.type === 'system/message' && textOf(original.data.message.content) === text && !options.freshSystem) {
        rebuilt.append('system/message', { ...original.data, turn, step }, { surfaceOp: 'append' })
      } else if (!options.freshSystem && text.trim() !== '') {
        rebuilt.append('system/message', {
          turn, step,
          message: { id: messageId(), role: 'system', content: [{ type: 'text', text }], source: { kind: 'system-prompt', sections: [] } },
        }, { surfaceOp: 'append' })
      }
      continue
    }
    if (item.kind === 'user') {
      const content = blocksFromWire(item.blocks)
      if (content.length === 0) continue
      const original = byseq(item.ref)
      const isPrompt = (item.sourceKind ?? 'user') === 'user'
      if (isPrompt && turnHasAssistant) closeTurn()
      if (!headWritten && options.freshSystem) {
        openStep()
        rebuilt.append('system/message', { turn, step, message: { id: messageId(), role: 'system', content: [], source: { kind: 'system-prompt' } } }, { surfaceOp: 'append' })
        headWritten = true
      }
      if (stepHasAssistant) closeStep()
      openStep()
      let data
      if (original?.type === 'user/message' && same(original.data.content, content)) data = original.data
      else if (original?.type === 'user/message') data = { ...original.data, id: messageId(), content }
      else data = { id: messageId(), role: 'user', content, source: item.source !== null && typeof item.source === 'object' && typeof item.source.kind === 'string' ? item.source : { kind: 'user' } }
      const appended = rebuilt.append('user/message', data, { surfaceOp: 'append' })
      if (original?.type === 'user/message') userSeqMap.set(original.seq, appended.seq)
      continue
    }
    if (item.kind === 'assistant') {
      const wireBlocks = Array.isArray(item.blocks) ? item.blocks : []
      const content = []
      const results = []
      const seenIds = new Set()
      for (const block of wireBlocks) {
        if (block?.type === 'text' || block?.type === 'reasoning') {
          if (typeof block.text === 'string') content.push({ type: block.type, text: block.text })
          continue
        }
        if (block?.type === 'tool-call') {
          let id = typeof block.id === 'string' && block.id !== '' ? block.id : `call_${randomUUID().replace(/-/g, '').slice(0, 24)}`
          while (seenIds.has(id)) id = `call_${randomUUID().replace(/-/g, '').slice(0, 24)}`
          seenIds.add(id)
          const name = typeof block.name === 'string' && block.name !== '' ? block.name : 'unknown_tool'
          const args = typeof block.arguments === 'string' ? block.arguments : '{}'
          content.push({ type: 'tool-call', id, name, arguments: args })
          results.push({ id, result: block.result ?? null, originalId: block.id })
          continue
        }
        if (block?.opaque !== undefined) content.push(block.opaque)
      }
      if (content.length === 0) continue
      if (!headWritten && options.freshSystem) {
        openStep()
        rebuilt.append('system/message', { turn, step, message: { id: messageId(), role: 'system', content: [], source: { kind: 'system-prompt' } } }, { surfaceOp: 'append' })
        headWritten = true
      }
      if (stepHasAssistant) closeStep()
      openStep()
      const original = byseq(item.ref)
      let data
      if (original?.type === 'assistant/message' && same(original.data.message.content, content)) {
        data = { ...original.data, turn, step }
      } else {
        const prior = original?.type === 'assistant/message' ? original.data.message : undefined
        const sourceMeta = prior?.source ?? { kind: 'model', provider: options.provider ?? 'dsh-context-editor', model: options.model ?? 'manual' }
        const { replayState, ...rest } = sourceMeta
        const keep = prior !== undefined && replayState !== undefined && keepReplay(prior.content, content)
        data = {
          turn, step,
          message: { id: messageId(), role: 'assistant', content, source: keep ? sourceMeta : rest },
          stream: syntheticStream(content, original?.time ?? now),
          ...(original?.type === 'assistant/message' && original.data.usage !== undefined ? { usage: original.data.usage } : {}),
        }
      }
      rebuilt.append('assistant/message', data, { surfaceOp: 'append' })
      stepHasAssistant = true
      turnHasAssistant = true
      for (const call of content) {
        if (call.type !== 'tool-call') continue
        rebuilt.append('tool/call', { turn, step, callId: call.id, name: call.name, arguments: call.arguments })
      }
      for (const { id, result } of results) {
        const resultContent = result === null ? [{ type: 'text', text: '[no result]' }] : blocksFromWire(result.blocks)
        const isError = result === null ? true : result.isError === true
        const original = result === null ? undefined : byseq(result.ref)
        let payload
        if (original?.type === 'tool/result' && original.data.message.toolCallId === id
          && same(original.data.message.content, resultContent) && (original.data.message.isError === true) === isError) {
          payload = { ...original.data, turn, step }
        } else {
          payload = {
            turn, step,
            message: { id: messageId(), role: 'tool', source: { kind: 'tool', callId: id }, toolCallId: id, content: resultContent, isError },
            ...(isError && original?.type === 'tool/result' && original.data.error !== undefined ? { error: original.data.error } : {}),
          }
        }
        rebuilt.append('tool/result', payload, { surfaceOp: 'append' })
      }
      continue
    }
  }
  if (!headWritten && options.freshSystem) {
    openStep()
    rebuilt.append('system/message', { turn, step, message: { id: messageId(), role: 'system', content: [], source: { kind: 'system-prompt' } } }, { surfaceOp: 'append' })
  }
  closeTurn()

  if (options.title === undefined) {
    const title = [...sourceEvents].reverse().find((event) => event.type === 'session/title')
    if (title !== undefined) {
      const messageSeqs = (title.data.messageSeqs ?? []).flatMap((seq) => userSeqMap.has(seq) ? [userSeqMap.get(seq)] : [])
      if (title.data.source?.kind === 'user' || messageSeqs.length > 0) {
        try { rebuilt.append('session/title', { ...title.data, messageSeqs }) } catch {}
      }
    }
  }
  return { events: rebuilt.snapshotEvents(), override }
}

const sourceEventsCache = new WeakMap()
function sourceEventsOf(session) {
  if (session === null || session === undefined) return []
  let events = sourceEventsCache.get(session)
  if (events === undefined) {
    events = sessionEvents(session)
    sourceEventsCache.set(session, events)
  }
  return events
}

function requestConfig(session, agent) {
  let header
  try { header = session?.requestHeader()?.config } catch {}
  const options = agent?.options ?? {}
  const pick = (key) => header?.[key] ?? options[key]
  const out = {}
  for (const key of ['provider', 'model', 'reasoningEffort']) if (pick(key) !== undefined) out[key] = pick(key)
  if (options.maxTokens !== undefined) out.maxTokens = options.maxTokens
  return out
}

function withDefaultModel(ctx, config) {
  if (config.provider !== undefined && config.model !== undefined) return config
  let selection
  try { selection = ctx.get('agentDefaultModel')?.currentSelection?.() } catch {}
  if (selection?.provider === undefined || selection?.model === undefined) return config
  return { ...config, provider: selection.provider, model: selection.model, ...(selection.reasoningEffort === undefined || config.reasoningEffort !== undefined ? {} : { reasoningEffort: selection.reasoningEffort }) }
}

function workspaceOf(ctx, sessionId) {
  return ctx.workspaceRegistry.list().find((candidate) => candidate.sessionIds.includes(sessionId))
}

async function createContinuation(ctx, plan) {
  const childId = SessionId(`session-${randomUUID()}`)
  const roster = ctx.get('agentPresets')
  const child = await ctx.agents.create({
    sessionId: childId,
    seed: plan.seed,
    inheritedEventCount: SessionLogOffset(0),
    meta: {
      ...(plan.cwd === undefined ? {} : { cwd: plan.cwd }),
      ...(plan.parent === undefined ? {} : { parentSession: plan.parent }),
      isSeeded: false,
      ...(plan.preset === undefined ? {} : { agentPreset: plan.preset }),
    },
    agentOptions: plan.agentOptions,
    setup: async (agentCtx) => {
      if (roster !== undefined) {
        if (plan.composeFrom !== undefined && typeof roster.composeFrom === 'function') {
          roster.composeFrom(agentCtx, plan.composeFrom)
        } else if (typeof roster.mount === 'function') {
          try { await roster.mount(agentCtx, plan.preset) } catch (error) {
            if (plan.preset !== undefined) throw error
          }
        }
      }
      if (plan.override !== undefined) installOverride(agentCtx, plan.override)
    },
  })
  const workspace = plan.workspace
  let attached = false
  try {
    if (workspace !== undefined) {
      await workspace.attachSession(childId)
      attached = true
    }
    if (plan.title !== undefined) {
      try { ctx.get('sessionTitle')?.rename(child.agent.session, plan.title) } catch {}
    }
    if (plan.followup !== undefined) child.agent.followup(plan.followup)
    if (plan.archive !== undefined) {
      try { await ctx.workspaceRegistry.archiveSession(plan.archive) } catch {}
    }
    return { sessionId: childId }
  } catch (error) {
    if (attached) { try { await workspace.detachSession(childId) } catch {} }
    try { await child.dispose() } catch {}
    throw error
  }
}

async function snapshotRoute(ctx, payload) {
  const source = await openSource(ctx, str(payload, 'sessionId'))
  try {
    const { items, dropped } = snapshotItems(source.session)
    const events = sourceEventsOf(source.session)
    return {
      sessionId: source.session.id,
      live: source.live,
      running: source.agent !== undefined && source.agent.status !== 'idle',
      preset: presetOf(ctx, source.session, events) ?? null,
      items,
      droppedToolResults: dropped,
      eventCount: events.length,
    }
  } finally {
    source.release()
  }
}

async function commitRoute(ctx, payload) {
  const sessionId = str(payload, 'sessionId')
  const source = await openSource(ctx, sessionId)
  try {
    if (source.agent !== undefined && source.agent.status !== 'idle') {
      throw new ApiError('session-busy', 'The chat is still running. Stop it or wait until it is idle.', 409)
    }
    const events = sourceEventsOf(source.session)
    const items = Array.isArray(payload.items) ? [...payload.items] : []
    let followup
    if (payload.resendLast === true) {
      const last = items.at(-1)
      if (last?.kind === 'user' && (last.sourceKind ?? 'user') === 'user') {
        items.pop()
        const content = blocksFromWire(last.blocks)
        if (content.length > 0) followup = { id: messageId(), role: 'user', content, source: { kind: 'user' } }
      }
    }
    const config = requestConfig(source.session, source.agent)
    const built = buildSeed(source.session, items, {
      configEvents: lastConfigEvents(events),
      freshSystem: false,
      provider: config.provider,
      model: config.model,
      title: typeof payload.title === 'string' && payload.title !== '' ? payload.title : undefined,
    })
    const run = () => createContinuation(ctx, {
      seed: built.events,
      cwd: source.session.header?.cwd,
      parent: source.session.id,
      preset: presetOf(ctx, source.session, events),
      composeFrom: source.agent?.ctx,
      agentOptions: config,
      override: built.override,
      workspace: workspaceOf(ctx, source.session.id),
      title: typeof payload.title === 'string' && payload.title !== '' ? payload.title : undefined,
      followup,
      archive: payload.archiveSource === true ? source.session.id : undefined,
    })
    if (source.agent !== undefined && typeof source.agent.runMaintenance === 'function') {
      try {
        return await source.agent.runMaintenance(async () => run())
      } catch (error) {
        if (error instanceof ApiError) throw error
        if (String(error?.message ?? '').toLowerCase().includes('maintenance')) {
          throw new ApiError('session-busy', 'The chat just started new work. Try again when it is idle.', 409)
        }
        throw error
      }
    }
    return await run()
  } finally {
    source.release()
  }
}

async function templateRoute(ctx, payload) {
  const templateId = str(payload, 'templateSessionId')
  const targetId = str(payload, 'targetSessionId')
  const keepSystem = payload.keepSystem === true
  const template = await openSource(ctx, templateId)
  try {
    const target = ctx.sessions.get(SessionId(targetId))
    const targetAgent = ctx.agents.get(SessionId(targetId))
    const targetEvents = target === undefined ? [] : sessionEvents(target)
    const { items } = snapshotItems(template.session)
    const config = withDefaultModel(ctx, requestConfig(target ?? template.session, targetAgent ?? template.agent))
    const preset = typeof payload.preset === 'string' && payload.preset !== ''
      ? payload.preset
      : (target !== undefined ? presetOf(ctx, target, targetEvents) : undefined) ?? ctx.get('agentPresets')?.defaultId
    const configEvents = lastConfigEvents(targetEvents).filter((event) => event.type !== 'agent-preset/selected')
    if (preset !== undefined) configEvents.push({ type: 'agent-preset/selected', data: { agentPreset: preset } })
    const built = buildSeed(template.session, items, {
      configEvents,
      freshSystem: !keepSystem,
      provider: config.provider,
      model: config.model,
      title: typeof payload.title === 'string' && payload.title !== '' ? payload.title : undefined,
    })
    const cwd = target?.header?.cwd ?? template.session.header?.cwd
    const workspace = workspaceOf(ctx, SessionId(targetId)) ?? workspaceOf(ctx, template.session.id)
    return await createContinuation(ctx, {
      seed: built.events,
      cwd,
      parent: undefined,
      preset,
      composeFrom: undefined,
      agentOptions: config,
      override: keepSystem ? built.override : undefined,
      workspace,
      title: typeof payload.title === 'string' && payload.title !== '' ? payload.title : undefined,
      followup: undefined,
      archive: undefined,
    })
  } finally {
    template.release()
  }
}

function templatesDir() {
  return join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'dsh-context-editor', 'templates')
}

function templateId(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(value)) throw new ApiError('bad-request', 'Invalid template id')
  return value
}

async function readTemplate(id) {
  try {
    return JSON.parse(await readFile(join(templatesDir(), `${templateId(id)}.json`), 'utf8'))
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('not-found', 'Template not found', 404)
  }
}

async function writeTemplate(template) {
  const dir = templatesDir()
  await mkdir(dir, { recursive: true })
  const file = join(dir, `${templateId(template.id)}.json`)
  const temp = `${file}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(template), 'utf8')
  await rename(temp, file)
  return template
}

function summarize(template) {
  const items = template.items ?? []
  return {
    id: template.id, name: template.name, createdAt: template.createdAt, updatedAt: template.updatedAt,
    sourceSessionId: template.sourceSessionId ?? null, preset: template.preset ?? null,
    count: items.length,
    preview: (items.find((item) => item.kind === 'user' && (item.sourceKind ?? 'user') === 'user')?.blocks ?? [])
      .filter((block) => block.type === 'text').map((block) => block.text).join(' ').slice(0, 160),
  }
}

async function listTemplates() {
  let names = []
  try { names = await readdir(templatesDir()) } catch {}
  const out = []
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    try { out.push(summarize(JSON.parse(await readFile(join(templatesDir(), name), 'utf8')))) } catch {}
  }
  return { templates: out.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)) }
}

function cleanItems(items) {
  if (!Array.isArray(items)) throw new ApiError('bad-request', 'Invalid items')
  return items.map((item) => {
    const { ref, messageId, turn, step, ...rest } = item ?? {}
    if (Array.isArray(rest.blocks)) {
      rest.blocks = rest.blocks.map((block) => {
        if (block?.type !== 'tool-call' || block.result === null || block.result === undefined) return block
        const { ref: _ref, ...result } = block.result
        return { ...block, result }
      })
    }
    if (rest.kind === 'system' && rest.head) rest.mode = rest.mode === 'preset' ? 'preset-text' : rest.mode
    return rest
  })
}

async function saveTemplateRoute(ctx, payload) {
  const now = Date.now()
  let items
  let preset
  let sourceSessionId
  let cwd
  if (Array.isArray(payload.items)) items = payload.items
  else {
    const source = await openSource(ctx, str(payload, 'sessionId'))
    try {
      items = snapshotItems(source.session).items
      preset = presetOf(ctx, source.session, sourceEventsOf(source.session))
      sourceSessionId = source.session.id
      cwd = source.session.header?.cwd
    } finally {
      source.release()
    }
  }
  const name = typeof payload.name === 'string' && payload.name.trim() !== '' ? payload.name.trim() : `Template ${new Date(now).toLocaleString()}`
  return summarize(await writeTemplate({
    id: randomUUID(), name, createdAt: now, updatedAt: now,
    sourceSessionId, preset, cwd, items: cleanItems(items),
  }))
}

async function updateTemplateRoute(payload) {
  const template = await readTemplate(str(payload, 'id'))
  if (typeof payload.name === 'string' && payload.name.trim() !== '') template.name = payload.name.trim()
  if (Array.isArray(payload.items)) template.items = cleanItems(payload.items)
  template.updatedAt = Date.now()
  return summarize(await writeTemplate(template))
}

async function deleteTemplateRoute(payload) {
  try { await unlink(join(templatesDir(), `${templateId(str(payload, 'id'))}.json`)) } catch {}
  return { deleted: true }
}

async function getTemplateRoute(payload) {
  const template = await readTemplate(str(payload, 'id'))
  return { ...summarize(template), items: template.items ?? [] }
}

async function startTemplateRoute(ctx, payload) {
  const template = await readTemplate(str(payload, 'id'))
  const keepSystem = payload.keepSystem === true
  const targetId = str(payload, 'targetSessionId', true)
  const target = targetId === undefined ? undefined : ctx.sessions.get(SessionId(targetId))
  const targetAgent = targetId === undefined ? undefined : ctx.agents.get(SessionId(targetId))
  const targetEvents = target === undefined ? [] : sessionEvents(target)
  const config = withDefaultModel(ctx, requestConfig(target, targetAgent))
  const roster = ctx.get('agentPresets')
  const preset = (typeof payload.preset === 'string' && payload.preset !== '' ? payload.preset : undefined)
    ?? (target !== undefined ? presetOf(ctx, target, targetEvents) : undefined)
    ?? roster?.defaultId
  const configEvents = lastConfigEvents(targetEvents).filter((event) => event.type !== 'agent-preset/selected')
  if (preset !== undefined) configEvents.push({ type: 'agent-preset/selected', data: { agentPreset: preset } })
  const items = (template.items ?? []).map((item) => item.kind === 'system' && item.head && item.mode === 'preset-text' ? { ...item, mode: 'custom-new' } : item)
  const built = buildSeed(null, items, {
    configEvents, freshSystem: !keepSystem, provider: config.provider, model: config.model, title: template.name,
  })
  let workspace = targetId === undefined ? undefined : workspaceOf(ctx, SessionId(targetId))
  if (workspace === undefined && template.sourceSessionId) workspace = workspaceOf(ctx, SessionId(template.sourceSessionId))
  if (workspace === undefined && typeof payload.workspaceId === 'string') workspace = ctx.workspaceRegistry.list().find((w) => w.id === payload.workspaceId)
  const cwd = target?.header?.cwd ?? template.cwd ?? workspace?.path
  return createContinuation(ctx, {
    seed: built.events, cwd, parent: undefined, preset, composeFrom: undefined, agentOptions: config,
    override: keepSystem ? built.override : undefined, workspace,
    title: typeof payload.title === 'string' && payload.title !== '' ? payload.title : template.name,
    followup: undefined, archive: undefined,
  })
}

function toolsOf(session) {
  let header
  try { header = session?.requestHeader?.() } catch {}
  return (header?.tools ?? []).map((tool) => ({ name: tool.name, description: tool.description ?? '', parameters: tool.parameters ?? tool.inputSchema ?? null }))
}

async function toolsRoute(ctx, payload) {
  let sessionId = str(payload, 'sessionId', true)
  if (sessionId === undefined && typeof payload.templateId === 'string') {
    try { sessionId = (await readTemplate(payload.templateId)).sourceSessionId ?? undefined } catch {}
  }
  if (sessionId !== undefined) {
    try {
      const source = await openSource(ctx, sessionId)
      try {
        const tools = toolsOf(source.session)
        if (tools.length > 0) return { tools }
      } finally { source.release() }
    } catch {}
  }
  let best = []
  for (const agent of ctx.agents.list?.() ?? []) {
    const tools = toolsOf(agent.session)
    if (tools.length > best.length) best = tools
  }
  return { tools: best }
}

function presetsRoute(ctx) {
  const roster = ctx.get('agentPresets')
  if (roster === undefined) return { presets: [], defaultId: null }
  return roster.list().then((presets) => ({
    presets: presets.filter((preset) => preset.broken === undefined).map((preset) => ({ id: preset.id, name: preset.name ?? preset.id })),
    defaultId: roster.defaultId ?? null,
  }))
}

function header(req, key) {
  const value = req.headers[key]
  return typeof value === 'string' ? value : undefined
}

function isLoopback(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  const parts = hostname.split('.')
  return parts.length === 4 && parts[0] === '127' && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function trusted(req, trustedHosts) {
  if (header(req, MUTATION_HEADER) !== '1') return false
  const hostText = header(req, 'host')
  if (hostText === undefined) return false
  let host
  try { host = new URL(`http://${hostText}`) } catch { return false }
  const listed = (trustedHosts ?? []).some((entry) => {
    try {
      const parsed = new URL(`http://${entry}`)
      return parsed.port === '' ? parsed.hostname === host.hostname : parsed.host === host.host
    } catch { return false }
  })
  if (!isLoopback(host.hostname) && !listed) return false
  if (header(req, 'sec-fetch-site') === 'cross-site') return false
  const origin = header(req, 'origin')
  if (origin === undefined) return true
  try { return new URL(origin).host === host.host } catch { return false }
}

async function readJson(stream) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    const bytes = Buffer.from(chunk)
    size += bytes.length
    if (size > MAX_BODY_BYTES) throw new ApiError('payload-too-large', 'Request too large', 413)
    chunks.push(bytes)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  try { return JSON.parse(text) } catch { throw new ApiError('bad-request', 'Invalid JSON') }
}

function errorBody(error) {
  if (error instanceof ApiError) return { status: error.status, body: { ok: false, error: { code: error.code, message: error.message } } }
  return { status: 500, body: { ok: false, error: { code: 'internal', message: String(error?.message ?? error) } } }
}

export function apply(ctx) {
  const logger = ctx.logger(name)
  const routes = {
    snapshot: (payload) => snapshotRoute(ctx, payload),
    commit: (payload) => commitRoute(ctx, payload),
    template: (payload) => templateRoute(ctx, payload),
    presets: () => presetsRoute(ctx),
    tools: (payload) => toolsRoute(ctx, payload),
    'templates/list': () => listTemplates(),
    'templates/get': (payload) => getTemplateRoute(payload),
    'templates/save': (payload) => saveTemplateRoute(ctx, payload),
    'templates/update': (payload) => updateTemplateRoute(payload),
    'templates/delete': (payload) => deleteTemplateRoute(payload),
    'templates/start': (payload) => startTemplateRoute(ctx, payload),
  }

  ctx.on('agent/created', ({ agent }) => {
    try {
      const text = overrideTextOf(agent.session)
      if (text !== undefined) installOverride(agent.ctx, text)
    } catch (error) {
      logger.warn('custom system prompt restore failed: %s', String(error))
    }
  })

  const dispatch = async (route, payload) => {
    const handler = routes[route]
    if (handler === undefined) throw new ApiError('not-found', 'Unknown route', 404)
    return { ok: true, value: await handler(payload) }
  }

  const fetchApi = ctx.connection?.fetch
  if (fetchApi?.register !== undefined) {
    for (const route of Object.keys(routes)) {
      ctx.effect(() => fetchApi.register({
        path: `${API_PREFIX}/${route}`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          try {
            if (request.headers.get(MUTATION_HEADER) !== '1') throw new ApiError('forbidden', 'Untrusted request', 403)
            const stream = request.body === null ? Readable.from([]) : Readable.fromWeb(request.body)
            const result = await dispatch(route, await readJson(stream))
            return new Response(JSON.stringify(result), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
          } catch (error) {
            if (!(error instanceof ApiError) || error.status >= 500) logger.error('%s failed: %s', route, String(error?.stack ?? error))
            const { status, body } = errorBody(error)
            return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
          }
        },
      }), `${name}: ${route}`)
    }
    return
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: async (req, res) => {
      const send = (status, body) => {
        res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
        res.end(JSON.stringify(body))
      }
      try {
        if (!trusted(req, ctx.get('webRuntime')?.trustedHosts)) throw new ApiError('forbidden', 'Untrusted request', 403)
        if (req.method !== 'POST') throw new ApiError('method-not-allowed', 'POST only', 405)
        const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname
        const route = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(API_PREFIX.length + 1) : ''
        send(200, await dispatch(route, await readJson(req)))
      } catch (error) {
        if (!(error instanceof ApiError) || error.status >= 500) logger.error('request failed: %s', String(error?.stack ?? error))
        const { status, body } = errorBody(error)
        send(status, body)
      }
    },
  }), `${name}: api`)
}
