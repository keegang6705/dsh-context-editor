window.__ModuleLoader__.load({
  id: 'dsh-context-editor',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    let createRoot
    try { createRoot = require('react-dom/client').createRoot } catch { createRoot = ReactDOM.createRoot }
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React
    let prims = {}
    try { prims = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const fallbackEdit = ({ size }) => h('svg', { width: size ?? 16, height: size ?? 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M10.8 2.7a1.4 1.4 0 0 1 2 2L5.6 11.9 3 12.6l.7-2.6z' }), h('path', { d: 'M9.6 3.9l2 2' }))
    const fallbackLayers = ({ size }) => h('svg', { width: size ?? 16, height: size ?? 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M8 2.5 14 5.5 8 8.5 2 5.5z' }), h('path', { d: 'M2 8.5l6 3 6-3' }), h('path', { d: 'M2 11l6 3 6-3' }))
    const fallbackSave = ({ size }) => h('svg', { width: size ?? 16, height: size ?? 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M3 2.5h8l2 2v9H3z' }), h('path', { d: 'M5.5 2.5v3h5v-3' }), h('rect', { x: 5, y: 9, width: 6, height: 4.5 }))
    const EditIcon = typeof prims.IconEditOutlineRegular === 'function' || typeof prims.IconEditOutlineRegular === 'object' ? prims.IconEditOutlineRegular : fallbackEdit
    const LayersIcon = prims.IconLayersOutlineRegular ?? fallbackLayers
    const SaveIcon = prims.IconSaveOutlineRegular ?? fallbackSave
    let editSvgMarkup = null
    function editSvg() {
      if (editSvgMarkup !== null) return editSvgMarkup
      try {
        const box = document.createElement('div')
        const r = (require('react-dom/client').createRoot ?? ReactDOM.createRoot)(box)
        ReactDOM.flushSync(() => r.render(h(EditIcon, { size: 14 })))
        editSvgMarkup = box.innerHTML
        r.unmount()
      } catch { editSvgMarkup = '' }
      if (!editSvgMarkup) editSvgMarkup = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.8 2.7a1.4 1.4 0 0 1 2 2L5.6 11.9 3 12.6l.7-2.6z"/><path d="M9.6 3.9l2 2"/></svg>'
      return editSvgMarkup
    }

    const API = 'api/dsh-context-editor'
    const HEADER = 'x-dsh-context-editor'
    const NS = 'dshContextEditor'
    const PANEL_ID = 'dsh-context-templates'

    const en = {
      edit: 'Edit context',
      editMessage: 'Edit message',
      saveTemplate: 'Save as template',
      editTitle: 'Context editor',
      editMessageTitle: 'Edit message',
      editTemplateTitle: 'Edit template',
      loading: 'Loading context…',
      busy: 'This chat is running. Wait until it is idle before saving.',
      systemHead: 'System prompt',
      systemNote: 'System note',
      user: 'User',
      context: 'Context',
      assistant: 'Assistant',
      reasoning: 'Reasoning',
      text: 'Text',
      toolCall: 'Tool call',
      toolName: 'Tool name',
      args: 'Arguments (JSON)',
      result: 'Result',
      isError: 'Error result',
      noResult: 'No result (sent as an error)',
      attachment: 'Attachment kept',
      addAfter: 'Insert below',
      addUser: 'User message',
      addAssistant: 'Assistant message',
      addSystem: 'System note',
      addText: '+ Text',
      addReasoning: '+ Reasoning',
      addTool: '+ Tool call',
      addResult: 'Add result',
      remove: 'Delete',
      up: 'Move up',
      down: 'Move down',
      modeKeep: 'Mode prompt (follows the chat mode)',
      modeCustom: 'Custom prompt (pinned)',
      modeHint: 'Editing the text pins it as a custom system prompt.',
      showReasoning: 'Reasoning',
      showTools: 'Tool results',
      showContext: 'Context messages',
      filter: 'Show',
      search: 'Filter text…',
      rawJson: 'Raw JSON',
      rawInvalid: 'Invalid JSON: {message}',
      showAll: 'Open full editor',
      titleLabel: 'Title',
      replace: 'Replace this chat (original is archived)',
      resend: 'Send the last user message to get a new reply',
      regenerate: 'Regenerate from here (drops later messages)',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Close',
      count: '{n} messages',
      dropped: '{n} orphan tool results were skipped.',
      error: 'Error: {message}',
      edited: 'edited',
      confirmClose: 'Discard your edits?',
      confirmCloseHint: 'Your changes to this context will be lost.',
      discard: 'Discard',
      keep: 'Cancel',
      confirmDeleteHint: 'This cannot be undone.',
      notFound: 'This message is not in the model context (it may have been compacted).',
      template: 'Template',
      templates: 'Templates',
      templateTitle: 'Start from a template',
      templateHint: 'Creates a new chat with the template history and the mode selected here.',
      keepSystem: "Use the template's system prompt",
      templateSearch: 'Search templates…',
      templateEmpty: 'No templates yet. Use "Save as template" in a chat\'s ⋯ menu.',
      templateWorking: 'Creating chat…',
      templateName: 'Template name',
      templateSaved: 'Saved as template "{name}"',
      templatesHint: 'Saved chat contexts. Start a new chat from one, edit its messages, or delete it.',
      start: 'Start chat',
      mode: 'Mode',
      modeDefault: 'Default mode',
      rename: 'Rename',
      editItems: 'Edit messages',
      del: 'Delete',
      confirmDelete: 'Delete template "{name}"?',
      created: 'Updated {time}',
      ok: 'OK',
      untitled: 'Untitled',
      autoCorrected: 'Auto-corrected "{from}" → "{to}"',
      jsonRepaired: 'Arguments JSON repaired',
      unknownTool: 'Tool "{name}" is not available in this chat',
      useTool: 'Use {name}',
      badJson: 'Arguments are not valid JSON: {message}',
      notObject: 'Arguments must be a JSON object',
      missingArgs: 'Missing required: {names}',
      wrongType: '"{name}" should be {type}',
      unknownArg: 'Unknown argument "{name}"',
      unknownArgSuggest: 'Unknown argument "{name}" (did you mean "{suggestion}"?)',
      fixArgs: 'Fix arguments',
      fillArgs: 'Fill from schema',
    }
    const th = {
      edit: 'แก้ไขบริบท',
      editMessage: 'แก้ไขข้อความ',
      saveTemplate: 'บันทึกเป็นเทมเพลต',
      editTitle: 'ตัวแก้ไขบริบท',
      editMessageTitle: 'แก้ไขข้อความ',
      editTemplateTitle: 'แก้ไขเทมเพลต',
      loading: 'กำลังโหลดบริบท…',
      busy: 'แชทนี้กำลังทำงานอยู่ รอให้ว่างก่อนบันทึก',
      systemHead: 'System prompt',
      systemNote: 'ข้อความระบบ',
      user: 'ผู้ใช้',
      context: 'บริบท',
      assistant: 'ผู้ช่วย',
      reasoning: 'การคิด',
      text: 'ข้อความ',
      toolCall: 'เรียกเครื่องมือ',
      toolName: 'ชื่อเครื่องมือ',
      args: 'อาร์กิวเมนต์ (JSON)',
      result: 'ผลลัพธ์',
      isError: 'ผลลัพธ์แบบ error',
      noResult: 'ไม่มีผลลัพธ์ (ส่งเป็น error)',
      attachment: 'คงไฟล์แนบไว้',
      addAfter: 'แทรกด้านล่าง',
      addUser: 'ข้อความผู้ใช้',
      addAssistant: 'ข้อความผู้ช่วย',
      addSystem: 'ข้อความระบบ',
      addText: '+ ข้อความ',
      addReasoning: '+ การคิด',
      addTool: '+ เรียกเครื่องมือ',
      addResult: 'เพิ่มผลลัพธ์',
      remove: 'ลบ',
      up: 'เลื่อนขึ้น',
      down: 'เลื่อนลง',
      modeKeep: 'Prompt ของโหมด (ตามโหมดของแชท)',
      modeCustom: 'Prompt กำหนดเอง (ตรึงไว้)',
      modeHint: 'ถ้าแก้ข้อความ จะตรึงเป็น system prompt กำหนดเอง',
      showReasoning: 'การคิด',
      showTools: 'ผลลัพธ์เครื่องมือ',
      showContext: 'ข้อความบริบท',
      filter: 'แสดง',
      search: 'กรองข้อความ…',
      rawJson: 'Raw JSON',
      rawInvalid: 'JSON ไม่ถูกต้อง: {message}',
      showAll: 'เปิดตัวแก้ไขทั้งหมด',
      titleLabel: 'ชื่อ',
      replace: 'แทนที่แชทนี้ (เก็บถาวรต้นฉบับ)',
      resend: 'ส่งข้อความผู้ใช้ล่าสุดเพื่อรับคำตอบใหม่',
      regenerate: 'สร้างคำตอบใหม่จากตรงนี้ (ตัดข้อความหลังจากนี้)',
      save: 'บันทึก',
      saving: 'กำลังบันทึก…',
      cancel: 'ปิด',
      count: '{n} ข้อความ',
      dropped: 'ข้ามผลลัพธ์เครื่องมือที่ไม่มีคู่ {n} รายการ',
      error: 'ผิดพลาด: {message}',
      edited: 'แก้ไขแล้ว',
      confirmClose: 'ทิ้งการแก้ไขหรือไม่?',
      confirmCloseHint: 'การเปลี่ยนแปลงในบริบทนี้จะหายไป',
      discard: 'ทิ้ง',
      keep: 'ยกเลิก',
      confirmDeleteHint: 'ย้อนกลับไม่ได้',
      notFound: 'ข้อความนี้ไม่อยู่ในบริบทของโมเดล (อาจถูกย่อไปแล้ว)',
      template: 'เทมเพลต',
      templates: 'เทมเพลต',
      templateTitle: 'เริ่มจากเทมเพลต',
      templateHint: 'สร้างแชทใหม่จากประวัติในเทมเพลต โดยใช้โหมดที่เลือกไว้ตรงนี้',
      keepSystem: 'ใช้ system prompt ของเทมเพลต',
      templateSearch: 'ค้นหาเทมเพลต…',
      templateEmpty: 'ยังไม่มีเทมเพลต ใช้ "บันทึกเป็นเทมเพลต" ในเมนู ⋯ ของแชท',
      templateWorking: 'กำลังสร้างแชท…',
      templateName: 'ชื่อเทมเพลต',
      templateSaved: 'บันทึกเทมเพลต "{name}" แล้ว',
      templatesHint: 'บริบทแชทที่บันทึกไว้ เริ่มแชทใหม่ แก้ไขข้อความ หรือลบได้',
      start: 'เริ่มแชท',
      mode: 'โหมด',
      modeDefault: 'โหมดเริ่มต้น',
      rename: 'เปลี่ยนชื่อ',
      editItems: 'แก้ไขข้อความ',
      del: 'ลบ',
      confirmDelete: 'ลบเทมเพลต "{name}" หรือไม่?',
      created: 'อัปเดต {time}',
      ok: 'ตกลง',
      untitled: 'ไม่มีชื่อ',
      autoCorrected: 'แก้ไขอัตโนมัติ "{from}" → "{to}"',
      jsonRepaired: 'ซ่อม JSON ของอาร์กิวเมนต์แล้ว',
      unknownTool: 'ไม่มีเครื่องมือ "{name}" ในแชทนี้',
      useTool: 'ใช้ {name}',
      badJson: 'อาร์กิวเมนต์ไม่ใช่ JSON ที่ถูกต้อง: {message}',
      notObject: 'อาร์กิวเมนต์ต้องเป็น JSON object',
      missingArgs: 'ขาดค่าที่จำเป็น: {names}',
      wrongType: '"{name}" ควรเป็น {type}',
      unknownArg: 'ไม่รู้จักอาร์กิวเมนต์ "{name}"',
      unknownArgSuggest: 'ไม่รู้จักอาร์กิวเมนต์ "{name}" (หมายถึง "{suggestion}" หรือเปล่า?)',
      fixArgs: 'แก้อาร์กิวเมนต์',
      fillArgs: 'เติมจาก schema',
    }

    async function call(route, payload) {
      const transport = globalThis.__DSH_TRANSPORT__
      const send = transport?.fetch?.bind(transport) ?? globalThis.fetch.bind(globalThis)
      let response
      try {
        response = await send(`${API}/${route}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', [HEADER]: '1' },
          body: JSON.stringify(payload ?? {}),
        })
      } catch (error) {
        throw new Error(error?.message ?? String(error))
      }
      const body = await response.json().catch(() => null)
      if (!response.ok || body?.ok !== true) throw new Error(body?.error?.message ?? `HTTP ${response.status}`)
      return body.value
    }

    const border = '1px solid var(--dsw-alias-border-l3, rgba(127,127,127,.25))'
    const css = {
      overlay: { position: 'fixed', inset: 0, zIndex: 2147483000, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'stretch', justifyContent: 'center', padding: '3vh 2vw', boxSizing: 'border-box' },
      overlayTop: { alignItems: 'flex-start', paddingTop: '10vh' },
      panel: { display: 'flex', flexDirection: 'column', width: 'min(1100px, 100%)', background: 'var(--dsw-alias-bg-layer-1, #1f1f22)', color: 'var(--dsw-alias-label-primary, #eee)', borderRadius: 'var(--dsw-radius-panel, 14px)', boxShadow: 'var(--dsw-elevation-prominent, 0 10px 40px rgba(0,0,0,.5))', border, overflow: 'hidden', fontSize: 13, fontFamily: 'inherit', maxHeight: '94vh' },
      head: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: border, flexWrap: 'wrap' },
      body: { flex: 1, overflow: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 },
      foot: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderTop: border, flexWrap: 'wrap' },
      card: { border, borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.04))' },
      row: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      badge: (color) => ({ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: color, color: '#fff' }),
      label: { fontSize: 11, opacity: 0.7 },
      textarea: { width: '100%', boxSizing: 'border-box', minHeight: 44, maxHeight: 460, resize: 'vertical', padding: 8, borderRadius: 8, border: '1px solid var(--dsw-alias-border-l4, rgba(127,127,127,.35))', background: 'var(--dsw-alias-bg-layer-1, transparent)', color: 'inherit', font: '12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
      input: { padding: '5px 8px', borderRadius: 8, border: '1px solid var(--dsw-alias-border-l4, rgba(127,127,127,.35))', background: 'var(--dsw-alias-bg-layer-1, transparent)', color: 'inherit', font: 'inherit', boxSizing: 'border-box' },
      btn: { padding: '5px 10px', borderRadius: 8, border: '1px solid var(--dsw-alias-border-l4, rgba(127,127,127,.35))', background: 'transparent', color: 'inherit', cursor: 'pointer', font: 'inherit', fontSize: 12 },
      primary: { padding: '7px 14px', borderRadius: 8, border: 0, background: 'var(--dsw-alias-button-primary-fill, #4d6bfe)', color: 'var(--dsw-alias-label-primary-foreground, #fff)', cursor: 'pointer', font: 'inherit', fontWeight: 600 },
      icon: { width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer' },
      nested: { display: 'flex', flexDirection: 'column', gap: 6 },
      warn: { color: 'var(--dsw-alias-state-warn-primary, #f5a623)', fontSize: 12 },
      chip: { display: 'inline-flex', alignItems: 'center', gap: 6, height: 28, padding: '0 10px', borderRadius: 999, border: '1px solid var(--dsw-alias-border-l4, rgba(127,127,127,.35))', background: 'transparent', color: 'inherit', cursor: 'pointer', font: 'inherit', fontSize: 13 },
      pop: { position: 'fixed', zIndex: 2147483000, display: 'flex', flexDirection: 'column', gap: 8, padding: 10, background: 'var(--dsw-alias-bg-layer-1, #1f1f22)', color: 'var(--dsw-alias-label-primary, #eee)', border, borderRadius: 12, boxShadow: 'var(--dsw-elevation-prominent, 0 10px 30px rgba(0,0,0,.45))', fontSize: 13, boxSizing: 'border-box' },
    }
    const ROLE_COLORS = { system: '#7c5cff', user: '#2f8f5b', context: '#8a6d1d', assistant: '#3a6df0' }

    function fill(text, vars) {
      return String(text).replace(/\{(\w+)\}/g, (_, k) => (vars?.[k] ?? ''))
    }

    function AutoText({ value, onChange, placeholder, rows, autoFocus }) {
      const ref = useRef(null)
      useEffect(() => {
        const el = ref.current
        if (el === null) return
        el.style.height = 'auto'
        el.style.height = `${Math.min(460, el.scrollHeight + 2)}px`
      }, [value])
      return h('textarea', {
        ref, value: value ?? '', placeholder, rows: rows ?? 2, spellCheck: false, style: css.textarea, autoFocus,
        onChange: (event) => onChange(event.target.value),
        onKeyDown: (event) => event.stopPropagation(),
      })
    }

    let uid = 0
    const key = () => `k${++uid}`

    function hydrate(items) {
      return items.map((item) => {
        const copy = JSON.parse(JSON.stringify(item))
        copy._key = key()
        if (copy.kind === 'system') copy._origText = copy.text
        if (Array.isArray(copy.blocks)) copy.blocks = copy.blocks.map((block) => ({ ...block, _key: key() }))
        return copy
      })
    }

    function stripOne(item) {
      const { _key, _origText, ...rest } = item
      if (rest.kind === 'system' && rest.head && rest.mode === 'preset' && _origText !== undefined && rest.text !== _origText) rest.mode = 'custom-new'
      if (Array.isArray(rest.blocks)) rest.blocks = rest.blocks.map(({ _key: _k, ...block }) => block)
      return rest
    }
    const strip = (items) => items.map(stripOne)

    function itemText(item) {
      if (item.kind === 'system') return item.text ?? ''
      return (item.blocks ?? []).map((block) => [block.text, block.name, block.arguments, (block.result?.blocks ?? []).map((b) => b.text).join(' ')].filter(Boolean).join(' ')).join(' ')
    }

    function locate(items, locator) {
      if (!locator) return -1
      if (locator.messageId) {
        const i = items.findIndex((item) => item.messageId === locator.messageId)
        if (i >= 0) return i
      }
      if (Number.isSafeInteger(locator.seq)) {
        const i = items.findIndex((item) => item.ref === locator.seq)
        if (i >= 0) return i
      }
      if (Number.isSafeInteger(locator.turn) && Number.isSafeInteger(locator.step)) {
        const i = items.findIndex((item) => item.kind === 'assistant' && item.turn === locator.turn && item.step === locator.step)
        if (i >= 0) return i
      }
      if (locator.callId) {
        const i = items.findIndex((item) => (item.blocks ?? []).some((b) => b.type === 'tool-call' && b.id === locator.callId))
        if (i >= 0) return i
      }
      if (locator.head) return items.findIndex((item) => item.kind === 'system' && item.head)
      return -1
    }

    function IconButton({ title, onClick, children, disabled }) {
      return h('button', { type: 'button', title, 'aria-label': title, onClick, disabled, style: { ...css.icon, opacity: disabled ? 0.3 : 0.8 } }, children)
    }

    function InsertMenu({ t, onInsert }) {
      const [open, setOpen] = useState(false)
      return h('span', { style: { position: 'relative' } },
        h(IconButton, { title: t('addAfter'), onClick: () => setOpen((v) => !v) }, '＋'),
        open ? h('span', { style: { position: 'absolute', right: 0, top: 28, zIndex: 5, display: 'flex', flexDirection: 'column', gap: 4, padding: 6, borderRadius: 8, background: 'var(--dsw-alias-bg-layer-1, #222)', border, boxShadow: '0 6px 20px rgba(0,0,0,.35)', minWidth: 160 } },
          ['user', 'assistant', 'system'].map((kind) => h('button', {
            key: kind, type: 'button', style: { ...css.btn, textAlign: 'left' },
            onClick: () => { setOpen(false); onInsert(kind) },
          }, t(kind === 'user' ? 'addUser' : kind === 'assistant' ? 'addAssistant' : 'addSystem')))) : null)
    }


    function distance(a, b) {
      const m = a.length
      const n = b.length
      const row = Array.from({ length: n + 1 }, (_, j) => j)
      for (let i = 1; i <= m; i += 1) {
        let prev = row[0]
        row[0] = i
        for (let j = 1; j <= n; j += 1) {
          const tmp = row[j]
          row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
          prev = tmp
        }
      }
      return row[n]
    }
    const norm = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

    function suggestTool(name, tools) {
      if (!Array.isArray(tools) || tools.length === 0 || typeof name !== 'string' || name === '') return null
      if (tools.some((tool) => tool.name === name)) return null
      const byCase = tools.filter((tool) => tool.name.toLowerCase() === name.toLowerCase())
      if (byCase.length === 1) return byCase[0].name
      const byNorm = tools.filter((tool) => norm(tool.name) === norm(name))
      if (byNorm.length === 1) return byNorm[0].name
      const scored = tools.map((tool) => ({ name: tool.name, d: distance(norm(name), norm(tool.name)) })).sort((x, y) => x.d - y.d)
      const limit = Math.max(2, Math.floor(norm(name).length / 4))
      if (scored[0].d <= limit && (scored.length === 1 || scored[1].d > scored[0].d)) return scored[0].name
      const prefix = tools.filter((tool) => norm(tool.name).startsWith(norm(name)) || norm(name).startsWith(norm(tool.name)))
      return prefix.length === 1 ? prefix[0].name : null
    }

    function repairJson(text) {
      const attempts = [
        text,
        text.replace(/,\s*([}\]])/g, '$1'),
        text.replace(/'/g, '"').replace(/,\s*([}\]])/g, '$1'),
        text.replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*([}\]])/g, '$1'),
      ]
      for (const attempt of attempts) {
        try { return JSON.stringify(JSON.parse(attempt), null, 2) } catch {}
      }
      return null
    }

    function typeOk(value, type) {
      if (type === undefined) return true
      const types = Array.isArray(type) ? type : [type]
      return types.some((one) => {
        if (one === 'integer') return Number.isInteger(value)
        if (one === 'number') return typeof value === 'number'
        if (one === 'array') return Array.isArray(value)
        if (one === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value)
        if (one === 'null') return value === null
        return typeof value === one
      })
    }

    function defaultFor(schema) {
      if (schema?.default !== undefined) return schema.default
      if (Array.isArray(schema?.enum) && schema.enum.length > 0) return schema.enum[0]
      const type = Array.isArray(schema?.type) ? schema.type[0] : schema?.type
      if (type === 'string') return ''
      if (type === 'number' || type === 'integer') return 0
      if (type === 'boolean') return false
      if (type === 'array') return []
      if (type === 'object') return {}
      return null
    }

    function checkArgs(text, schema) {
      let value
      try { value = JSON.parse(text === '' ? '{}' : text) } catch (error) {
        return { problems: [{ kind: 'json', message: error.message }], value: undefined }
      }
      const problems = []
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        problems.push({ kind: 'shape' })
        return { problems, value }
      }
      const properties = schema?.properties ?? {}
      const required = Array.isArray(schema?.required) ? schema.required : []
      const missing = required.filter((name) => !(name in value))
      if (missing.length > 0) problems.push({ kind: 'missing', names: missing })
      const known = Object.keys(properties)
      if (known.length > 0) {
        for (const name of Object.keys(value)) {
          if (name in properties) {
            if (!typeOk(value[name], properties[name]?.type)) problems.push({ kind: 'type', name, expected: [].concat(properties[name].type).join('|') })
            continue
          }
          const near = known.filter((k) => !(k in value)).map((k) => ({ k, d: distance(norm(k), norm(name)) })).sort((x, y) => x.d - y.d)[0]
          problems.push({ kind: 'unknown', name, suggestion: near && near.d <= Math.max(2, Math.floor(name.length / 3)) ? near.k : null })
        }
      }
      return { problems, value }
    }

    function fixArgs(value, schema, problems) {
      const next = { ...value }
      for (const problem of problems) {
        if (problem.kind === 'unknown' && problem.suggestion) {
          next[problem.suggestion] = next[problem.name]
          delete next[problem.name]
        }
      }
      const properties = schema?.properties ?? {}
      for (const name of Array.isArray(schema?.required) ? schema.required : []) {
        if (!(name in next)) next[name] = defaultFor(properties[name])
      }
      return JSON.stringify(next, null, 2)
    }

    function ToolCallEditor({ t, block, onChange, tools, head }) {
      const [note, setNote] = useState(null)
      const listId = useMemo(() => `dsh-ctx-tools-${key()}`, [])
      const tool = (tools ?? []).find((one) => one.name === block.name)
      const suggestion = suggestTool(block.name, tools)
      const schema = tool?.parameters
      const check = useMemo(() => checkArgs(block.arguments ?? '', schema), [block.arguments, schema])
      const applyName = (name, from) => { onChange({ ...block, name }); setNote(fill(t('autoCorrected'), { from, to: name })) }
      const onNameBlur = () => { if (suggestion) applyName(suggestion, block.name) }
      const onArgsBlur = () => {
        if (check.problems.some((p) => p.kind === 'json')) {
          const repaired = repairJson(block.arguments ?? '')
          if (repaired !== null) { onChange({ ...block, arguments: repaired }); setNote(t('jsonRepaired')) }
        }
      }
      const fixable = schema && check.value && typeof check.value === 'object' && check.problems.some((p) => p.kind === 'missing' || (p.kind === 'unknown' && p.suggestion))
      const problemText = (p) => {
        if (p.kind === 'json') return fill(t('badJson'), { message: p.message })
        if (p.kind === 'shape') return t('notObject')
        if (p.kind === 'missing') return fill(t('missingArgs'), { names: p.names.join(', ') })
        if (p.kind === 'type') return fill(t('wrongType'), { name: p.name, type: p.expected })
        if (p.kind === 'unknown') return p.suggestion ? fill(t('unknownArgSuggest'), { name: p.name, suggestion: p.suggestion }) : fill(t('unknownArg'), { name: p.name })
        return ''
      }
      const warnings = []
      if ((tools ?? []).length > 0 && block.name && !tool) {
        warnings.push(h('div', { key: 'name', style: { ...css.row, gap: 6 } },
          h('span', { style: css.warn }, fill(t('unknownTool'), { name: block.name })),
          suggestion ? h('button', { type: 'button', style: css.btn, onClick: () => applyName(suggestion, block.name), 'data-ctx-fix-name': '' }, fill(t('useTool'), { name: suggestion })) : null))
      }
      for (const [i, p] of check.problems.entries()) warnings.push(h('span', { key: `p${i}`, style: css.warn }, problemText(p)))
      return h('div', { style: css.nested },
        h('div', { style: css.row },
          h('span', { style: css.label }, t('toolCall')),
          h('input', {
            style: { ...css.input, minWidth: 200 }, value: block.name ?? '', placeholder: t('toolName'), list: listId,
            onChange: (e) => { setNote(null); onChange({ ...block, name: e.target.value }) }, onBlur: onNameBlur,
            onKeyDown: (e) => { e.stopPropagation(); if (e.key === 'Enter' && suggestion) applyName(suggestion, block.name) },
            title: tool?.description ?? '', 'data-ctx-tool-name': '',
          }),
          h('datalist', { id: listId }, (tools ?? []).map((one) => h('option', { key: one.name, value: one.name }, (one.description ?? '').slice(0, 80)))),
          h('span', { style: { ...css.label, opacity: 0.45 } }, block.id ?? ''),
          h('span', { style: { flex: 1 } }),
          ...head),
        tool?.description ? h('span', { style: { ...css.label, opacity: 0.55, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, tool.description.split('\n')[0]) : null,
        h('div', { style: css.row },
          h('span', { style: css.label }, t('args')),
          h('span', { style: { flex: 1 } }),
          schema ? h('button', { type: 'button', style: css.btn, onClick: () => { onChange({ ...block, arguments: fixArgs(check.value && typeof check.value === 'object' && !Array.isArray(check.value) ? check.value : {}, schema, check.problems) }); setNote(null) }, 'data-ctx-fill-args': '' }, fixable ? t('fixArgs') : t('fillArgs')) : null),
        h('div', { onBlur: onArgsBlur }, h(AutoText, { value: block.arguments, onChange: (text) => { setNote(null); onChange({ ...block, arguments: text }) } })),
        warnings,
        note ? h('span', { style: { ...css.label, opacity: 0.85 }, 'data-ctx-note': '' }, `✓ ${note}`) : null)
    }

    function BlockEditor({ t, block, onChange, onRemove, onMove, index, total, show, tools }) {
      const moves = () => [
        h(IconButton, { key: 'up', title: t('up'), onClick: () => onMove(-1), disabled: index === 0 }, '↑'),
        h(IconButton, { key: 'down', title: t('down'), onClick: () => onMove(1), disabled: index === total - 1 }, '↓'),
      ]
      const headRow = (label) => h('div', { style: css.row }, h('span', { style: css.label }, label), h('span', { style: { flex: 1 } }), ...moves(), h(IconButton, { title: t('remove'), onClick: onRemove }, '✕'))
      if (block.type === 'reasoning') {
        if (!show.reasoning) return null
        return h('div', { style: css.nested }, headRow(t('reasoning')), h(AutoText, { value: block.text, onChange: (text) => onChange({ ...block, text }) }))
      }
      if (block.type === 'text') {
        return h('div', { style: css.nested }, headRow(t('text')), h(AutoText, { value: block.text, onChange: (text) => onChange({ ...block, text }) }))
      }
      if (block.type === 'tool-call') {
        const result = block.result
        const resultText = (result?.blocks ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('\n\n')
        const setResultText = (text) => {
          const others = (result?.blocks ?? []).filter((b) => b.type !== 'text')
          onChange({ ...block, result: { ...(result ?? { isError: false }), blocks: [{ type: 'text', text }, ...others] } })
        }
        return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          h(ToolCallEditor, { t, block, onChange, tools, head: [...moves(), h(IconButton, { key: 'rm', title: t('remove'), onClick: onRemove }, '✕')] }),
          show.tools
            ? (result === null || result === undefined
              ? h('div', { style: css.row }, h('span', { style: css.warn }, t('noResult')), h('button', { type: 'button', style: css.btn, onClick: () => onChange({ ...block, result: { isError: false, blocks: [{ type: 'text', text: '' }] } }) }, t('addResult')))
              : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                h('div', { style: css.row },
                  h('span', { style: css.label }, t('result')),
                  h('label', { style: { ...css.row, gap: 4, fontSize: 11 } }, h('input', { type: 'checkbox', checked: result.isError === true, onChange: (e) => onChange({ ...block, result: { ...result, isError: e.target.checked } }) }), t('isError')),
                  (result.blocks ?? []).some((b) => b.type !== 'text') ? h('span', { style: css.label }, `📎 ${t('attachment')}`) : null),
                h(AutoText, { value: resultText, onChange: setResultText })))
            : null)
      }
      return h('div', { style: css.nested }, h('div', { style: css.row }, h('span', { style: css.label }, `📎 ${t('attachment')} (${block.type})`), h('span', { style: { flex: 1 } }), ...moves(), h(IconButton, { title: t('remove'), onClick: onRemove }, '✕')))
    }

    function RawItem({ t, item, onChange }) {
      const [text, setText] = useState(() => JSON.stringify(stripOne(item), null, 2))
      const [error, setError] = useState(null)
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
        h(AutoText, {
          value: text, rows: 8,
          onChange: (value) => {
            setText(value)
            try {
              const parsed = JSON.parse(value)
              if (parsed === null || typeof parsed !== 'object' || !['system', 'user', 'assistant'].includes(parsed.kind)) throw new Error('kind must be system, user or assistant')
              setError(null)
              onChange({ ...hydrate([parsed])[0], _key: item._key, _origText: item._origText })
            } catch (err) { setError(err.message) }
          },
        }),
        error ? h('span', { style: css.warn }, fill(t('rawInvalid'), { message: error })) : null)
    }

    function ItemCard({ t, item, index, total, onChange, onRemove, onMove, onInsert, show, raw, tools }) {
      const isContext = item.kind === 'user' && (item.sourceKind ?? 'user') !== 'user'
      if (isContext && !show.context) return null
      const role = item.kind === 'system' ? 'system' : isContext ? 'context' : item.kind
      const roleLabel = item.kind === 'system'
        ? (item.head ? t('systemHead') : t('systemNote'))
        : isContext ? `${t('context')} · ${item.label ?? item.sourceKind}` : t(item.kind)
      const setBlock = (i, next) => onChange({ ...item, blocks: item.blocks.map((b, j) => (j === i ? next : b)) })
      const removeBlock = (i) => onChange({ ...item, blocks: item.blocks.filter((_, j) => j !== i) })
      const moveBlock = (i, delta) => {
        const j = i + delta
        if (j < 0 || j >= item.blocks.length) return
        const next = [...item.blocks]
        const [moved] = next.splice(i, 1)
        next.splice(j, 0, moved)
        onChange({ ...item, blocks: next })
      }
      const addBlock = (block) => onChange({ ...item, blocks: [...(item.blocks ?? []), { ...block, _key: key() }] })
      const customHead = item.kind === 'system' && item.head && (item.mode === 'custom' || (item._origText !== undefined && item.text !== item._origText))
      let content
      if (raw) content = h(RawItem, { key: `raw-${item._key}`, t, item, onChange })
      else if (item.kind === 'system') {
        content = h(React.Fragment, null,
          item.head ? h('div', { style: css.label }, `${customHead ? t('modeCustom') : t('modeKeep')} — ${t('modeHint')}`) : null,
          h(AutoText, { value: item.text, onChange: (text) => onChange({ ...item, text }), rows: 4 }))
      } else {
        content = h(React.Fragment, null,
          (item.blocks ?? []).map((block, i) => h(BlockEditor, { key: block._key, t, block, show, tools, index: i, total: item.blocks.length, onMove: (delta) => moveBlock(i, delta), onChange: (next) => setBlock(i, next), onRemove: () => removeBlock(i) })),
          item.kind === 'assistant'
            ? h('div', { style: css.row },
              h('button', { type: 'button', style: css.btn, onClick: () => addBlock({ type: 'text', text: '' }) }, t('addText')),
              h('button', { type: 'button', style: css.btn, onClick: () => onChange({ ...item, blocks: [{ type: 'reasoning', text: '', _key: key() }, ...(item.blocks ?? [])] }) }, t('addReasoning')),
              h('button', { type: 'button', style: css.btn, onClick: () => addBlock({ type: 'tool-call', id: '', name: '', arguments: '{}', result: { isError: false, blocks: [{ type: 'text', text: '' }] } }) }, t('addTool')))
            : (item.blocks ?? []).some((b) => b.type === 'text') ? null
              : h('div', { style: css.row }, h('button', { type: 'button', style: css.btn, onClick: () => addBlock({ type: 'text', text: '' }) }, t('addText'))))
      }
      return h('div', { style: css.card, 'data-ctx-item': item.kind },
        h('div', { style: css.row },
          h('span', { style: css.badge(ROLE_COLORS[role]) }, roleLabel),
          item.ref === undefined && item.messageId === undefined ? h('span', { style: css.label }, `• ${t('edited')}`) : null,
          h('span', { style: { flex: 1 } }),
          onMove ? h(IconButton, { title: t('up'), onClick: () => onMove(-1), disabled: index === 0 }, '↑') : null,
          onMove ? h(IconButton, { title: t('down'), onClick: () => onMove(1), disabled: index === total - 1 }, '↓') : null,
          onInsert ? h(InsertMenu, { t, onInsert }) : null,
          onRemove ? h(IconButton, { title: t('remove'), onClick: onRemove }, '🗑') : null),
        content)
    }

    function newItem(kind) {
      if (kind === 'system') return { kind: 'system', head: false, mode: 'note', text: '', _key: key() }
      if (kind === 'assistant') return { kind: 'assistant', blocks: [{ type: 'text', text: '', _key: key() }], _key: key() }
      return { kind: 'user', sourceKind: 'user', blocks: [{ type: 'text', text: '', _key: key() }], _key: key() }
    }

    function sessionRow(ctx, sessionId) {
      try { return ctx.sessions.list.getSnapshot().byId[sessionId] } catch { return undefined }
    }

    function openSessionFn(ctx) {
      const nav = typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : undefined
      if (nav && typeof nav.openSession === 'function') return (id) => nav.openSession(id)
      const sessions = ctx.sessions
      if (typeof sessions?.open === 'function') return (id) => sessions.open(id)
      return () => { location.reload() }
    }

    async function navigateTo(ctx, sessionId) {
      const open = openSessionFn(ctx)
      const list = ctx.sessions?.list
      const present = () => sessionRow(ctx, sessionId) !== undefined
      if (!present() && list?.subscribe) {
        await new Promise((resolve) => {
          let done = false
          let unsubscribe
          let timer
          const finish = () => { if (done) return; done = true; unsubscribe?.(); clearTimeout(timer); resolve() }
          unsubscribe = list.subscribe(() => { if (present()) finish() })
          timer = setTimeout(finish, 1500)
          if (present()) finish()
        })
        if (!present() && typeof ctx.sessions.refresh === 'function') {
          try { await ctx.sessions.refresh() } catch {}
        }
      }
      open(sessionId)
    }

    function useEscape(handler) {
      const ref = useRef(handler)
      ref.current = handler
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') { event.stopPropagation(); ref.current() } }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [])
    }

    function Editor({ ctx, t, source, focus, startRaw, onClose, ask }) {
      const isTemplate = source.kind === 'template'
      const [state, setState] = useState({ phase: 'loading' })
      const [items, setItems] = useState([])
      const [dirty, setDirty] = useState(false)
      const [show, setShow] = useState({ reasoning: true, tools: true, context: true })
      const [query, setQuery] = useState('')
      const [single, setSingle] = useState(focus !== undefined)
      const [raw, setRaw] = useState(startRaw === true)
      const [focusKey, setFocusKey] = useState(null)
      const [replace, setReplace] = useState(true)
      const [resend, setResend] = useState(false)
      const [regenerate, setRegenerate] = useState(false)
      const [title, setTitle] = useState('')
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)
      const [tools, setTools] = useState([])

      useEffect(() => {
        call('tools', isTemplate ? { templateId: source.id } : { sessionId: source.sessionId }).then((value) => setTools(value.tools ?? []), () => {})
      }, [])

      useEffect(() => {
        let alive = true
        const load = isTemplate ? call('templates/get', { id: source.id }) : call('snapshot', { sessionId: source.sessionId })
        load.then((value) => {
          if (!alive) return
          const hydrated = hydrate(value.items)
          setItems(hydrated)
          let missing = false
          if (focus !== undefined) {
            const i = locate(hydrated, focus)
            if (i >= 0) setFocusKey(hydrated[i]._key)
            else { setSingle(false); missing = true }
          }
          const row = isTemplate ? undefined : sessionRow(ctx, source.sessionId)
          setTitle((isTemplate ? value.name : (row?.title ?? row?.displayTitle)) ?? '')
          setState({ phase: 'ready', snapshot: value, missing })
        }, (err) => { if (alive) setState({ phase: 'error', message: err.message }) })
        return () => { alive = false }
      }, [])

      const update = useCallback((fn) => { setItems((prev) => fn(prev)); setDirty(true) }, [])
      const close = async () => {
        if (!dirty || saving) { onClose(); return }
        if (await ask({ title: t('confirmClose'), message: t('confirmCloseHint'), confirmLabel: t('discard'), danger: true })) onClose()
      }
      useEscape(close)

      const focusIndex = focusKey === null ? -1 : items.findIndex((it) => it._key === focusKey)
      const focusItem = focusIndex >= 0 ? items[focusIndex] : undefined
      const canRegenerate = !isTemplate && single && focusItem?.kind === 'user' && (focusItem.sourceKind ?? 'user') === 'user'
      const lastIsUser = items.length > 0 && items[items.length - 1].kind === 'user' && (items[items.length - 1].sourceKind ?? 'user') === 'user'

      const save = async () => {
        setSaving(true)
        setError(null)
        try {
          if (isTemplate) {
            await call('templates/update', { id: source.id, name: title.trim() || undefined, items: strip(items) })
            setDirty(false)
            source.onSaved?.()
            onClose()
            return
          }
          let payloadItems = items
          let resendLast = resend && lastIsUser
          if (canRegenerate && regenerate) {
            payloadItems = items.slice(0, focusIndex + 1)
            resendLast = true
          }
          const value = await call('commit', {
            sessionId: source.sessionId, items: strip(payloadItems), title: title.trim() || undefined,
            archiveSource: replace, resendLast,
          })
          setDirty(false)
          onClose()
          await navigateTo(ctx, value.sessionId)
        } catch (err) {
          setError(err.message)
        } finally {
          setSaving(false)
        }
      }

      const q = query.trim().toLowerCase()
      const cardFor = (item, index) => h(ItemCard, {
        key: item._key, t, item, index, total: items.length, show, raw, tools,
        onChange: (next) => update((prev) => prev.map((it) => (it._key === item._key ? { ...next, _key: item._key } : it))),
        onRemove: single ? undefined : () => update((prev) => prev.filter((it) => it._key !== item._key)),
        onMove: single ? undefined : (delta) => update((prev) => {
          const i = prev.findIndex((it) => it._key === item._key)
          const j = i + delta
          if (i < 0 || j < 0 || j >= prev.length) return prev
          const next = [...prev]
          const [moved] = next.splice(i, 1)
          next.splice(j, 0, moved)
          return next
        }),
        onInsert: single ? undefined : (kind) => update((prev) => {
          const i = prev.findIndex((it) => it._key === item._key)
          const next = [...prev]
          next.splice(i + 1, 0, newItem(kind))
          return next
        }),
      })

      let body
      if (state.phase === 'loading') body = h('div', { style: { padding: 24, opacity: 0.7 } }, t('loading'))
      else if (state.phase === 'error') body = h('div', { style: { padding: 24, ...css.warn } }, fill(t('error'), { message: state.message }))
      else if (single && focusItem) {
        body = h(React.Fragment, null,
          state.snapshot.running ? h('div', { style: css.warn }, t('busy')) : null,
          cardFor(focusItem, focusIndex))
      } else {
        body = h(React.Fragment, null,
          state.missing ? h('div', { style: css.warn }, t('notFound')) : null,
          state.snapshot.running ? h('div', { style: css.warn }, t('busy')) : null,
          state.snapshot.droppedToolResults?.length ? h('div', { style: css.warn }, fill(t('dropped'), { n: state.snapshot.droppedToolResults.length })) : null,
          items.map((item, index) => (q === '' || itemText(item).toLowerCase().includes(q)) ? cardFor(item, index) : null),
          h('div', { style: css.row },
            ['user', 'assistant', 'system'].map((kind) => h('button', { key: kind, type: 'button', style: css.btn, onClick: () => update((prev) => [...prev, newItem(kind)]) },
              `＋ ${t(kind === 'user' ? 'addUser' : kind === 'assistant' ? 'addAssistant' : 'addSystem')}`))))
      }

      const heading = isTemplate ? t('editTemplateTitle') : single ? t('editMessageTitle') : t('editTitle')
      return h('div', { style: { ...css.overlay, ...(single ? css.overlayTop : {}) }, onMouseDown: (e) => { if (e.target === e.currentTarget) close() }, 'data-dsh-context-editor': '' },
        h('div', { style: { ...css.panel, ...(single ? { width: 'min(860px, 100%)' } : {}) }, role: 'dialog', 'aria-label': heading },
          h('div', { style: css.head },
            h('strong', { style: { fontSize: 15 } }, heading),
            state.phase === 'ready' && !single ? h('span', { style: css.label }, fill(t('count'), { n: items.length })) : null,
            h('span', { style: { flex: 1 } }),
            h('label', { style: { ...css.row, gap: 4, fontSize: 12 } }, h('input', { type: 'checkbox', checked: raw, onChange: (e) => setRaw(e.target.checked) }), t('rawJson')),
            single
              ? h('button', { type: 'button', style: css.btn, onClick: () => setSingle(false) }, t('showAll'))
              : h(React.Fragment, null,
                h('span', { style: css.label }, t('filter')),
                ['reasoning', 'tools', 'context'].map((name) => h('label', { key: name, style: { ...css.row, gap: 4, fontSize: 12 } },
                  h('input', { type: 'checkbox', checked: show[name], onChange: (e) => setShow((s) => ({ ...s, [name]: e.target.checked })) }),
                  t(name === 'reasoning' ? 'showReasoning' : name === 'tools' ? 'showTools' : 'showContext'))),
                h('input', { style: { ...css.input, width: 170 }, placeholder: t('search'), value: query, onChange: (e) => setQuery(e.target.value), onKeyDown: (e) => e.stopPropagation() })),
            h(IconButton, { title: t('cancel'), onClick: close }, '✕')),
          h('div', { style: css.body }, body),
          h('div', { style: css.foot },
            isTemplate || !replace
              ? h('label', { style: { ...css.row, gap: 6 } }, h('span', { style: css.label }, isTemplate ? t('templateName') : t('titleLabel')),
                h('input', { style: { ...css.input, width: 240 }, value: title, onChange: (e) => setTitle(e.target.value), onKeyDown: (e) => e.stopPropagation() }))
              : null,
            isTemplate ? null : h('label', { style: { ...css.row, gap: 4 } }, h('input', { type: 'checkbox', checked: replace, onChange: (e) => setReplace(e.target.checked) }), t('replace')),
            canRegenerate ? h('label', { style: { ...css.row, gap: 4 } }, h('input', { type: 'checkbox', checked: regenerate, onChange: (e) => setRegenerate(e.target.checked) }), t('regenerate')) : null,
            !isTemplate && !single && lastIsUser ? h('label', { style: { ...css.row, gap: 4 } }, h('input', { type: 'checkbox', checked: resend, onChange: (e) => setResend(e.target.checked) }), t('resend')) : null,
            h('span', { style: { flex: 1 } }),
            error ? h('span', { style: css.warn }, fill(t('error'), { message: error })) : null,
            h('button', { type: 'button', style: css.btn, onClick: close }, t('cancel')),
            h('button', { type: 'button', style: { ...css.primary, opacity: saving || state.phase !== 'ready' ? 0.6 : 1 }, disabled: saving || state.phase !== 'ready', onClick: save, 'data-ctx-save': '' }, saving ? t('saving') : t('save')))))
    }

    function NameDialog({ t, title, initial, onSubmit, onClose }) {
      const [value, setValue] = useState(initial ?? '')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      useEscape(onClose)
      const submit = async () => {
        setBusy(true)
        try { await onSubmit(value.trim()); onClose() } catch (err) { setError(err.message); setBusy(false) }
      }
      return h('div', { style: { ...css.overlay, ...css.overlayTop }, onMouseDown: (e) => { if (e.target === e.currentTarget) onClose() } },
        h('div', { style: { ...css.panel, width: 'min(460px, 100%)' }, role: 'dialog', 'aria-label': title },
          h('div', { style: css.head }, h('strong', null, title)),
          h('div', { style: css.body },
            h('input', { autoFocus: true, style: { ...css.input, width: '100%' }, value, onChange: (e) => setValue(e.target.value), onKeyDown: (e) => { e.stopPropagation(); if (e.key === 'Enter') submit() }, 'data-ctx-name': '' }),
            error ? h('span', { style: css.warn }, fill(t('error'), { message: error })) : null),
          h('div', { style: css.foot }, h('span', { style: { flex: 1 } }),
            h('button', { type: 'button', style: css.btn, onClick: onClose }, t('cancel')),
            h('button', { type: 'button', style: css.primary, disabled: busy, onClick: submit, 'data-ctx-name-ok': '' }, t('ok')))))
    }

    function ConfirmDialog({ t, title, message, confirmLabel, danger, onAnswer }) {
      useEscape(() => onAnswer(false))
      return h('div', { style: { ...css.overlay, ...css.overlayTop, zIndex: 2147483002 }, onMouseDown: (e) => { if (e.target === e.currentTarget) onAnswer(false) } },
        h('div', { style: { ...css.panel, width: 'min(420px, 100%)' }, role: 'alertdialog', 'aria-label': title, 'data-ctx-confirm': '' },
          h('div', { style: { padding: '18px 20px 6px', display: 'flex', flexDirection: 'column', gap: 8 } },
            h('strong', { style: { fontSize: 15 } }, title),
            message ? h('span', { style: { opacity: 0.75, lineHeight: 1.5 } }, message) : null),
          h('div', { style: { ...css.foot, borderTop: 0, justifyContent: 'flex-end' } },
            h('button', { type: 'button', style: css.btn, onClick: () => onAnswer(false) }, t('keep')),
            h('button', { type: 'button', autoFocus: true, style: { ...css.primary, ...(danger ? { background: 'var(--dsw-alias-state-danger-primary, #e5484d)' } : {}) }, onClick: () => onAnswer(true), 'data-ctx-confirm-ok': '' }, confirmLabel ?? t('ok')))))
    }

    function Toast({ text, onClose }) {
      useEffect(() => { const timer = setTimeout(onClose, 2600); return () => clearTimeout(timer) }, [])
      return h('div', { style: { position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 2147483001, padding: '10px 16px', borderRadius: 10, background: 'var(--dsw-alias-bg-layer-1, #222)', color: 'var(--dsw-alias-label-primary, #eee)', border, boxShadow: '0 6px 20px rgba(0,0,0,.35)', fontSize: 13 }, 'data-ctx-toast': '' }, text)
    }

    function usePresets() {
      const [presets, setPresets] = useState({ presets: [], defaultId: null })
      useEffect(() => { call('presets').then(setPresets, () => {}) }, [])
      return presets
    }

    function useTemplates() {
      const [state, setState] = useState({ phase: 'loading', templates: [] })
      const reload = useCallback(() => {
        call('templates/list').then((value) => setState({ phase: 'ready', templates: value.templates }), (err) => setState({ phase: 'error', templates: [], message: err.message }))
      }, [])
      useEffect(() => {
        reload()
        const onChange = () => reload()
        window.addEventListener('dsh-context-editor:templates', onChange)
        return () => window.removeEventListener('dsh-context-editor:templates', onChange)
      }, [])
      return [state, reload]
    }
    const templatesChanged = () => window.dispatchEvent(new Event('dsh-context-editor:templates'))

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh: en, th, ja: en, es: en, fr: en, de: en, ru: en, pt: en }))
        const t = (k, vars) => {
          try {
            const value = ctx.locale.bind(NS)(k, vars)
            if (typeof value === 'string' && value !== '' && value !== k && !value.endsWith(`.${k}`)) return value
          } catch {}
          return fill(en[k] ?? k, vars)
        }

        let host = null
        let root = null
        let layers = []
        const renderLayers = () => {
          if (root === null) return
          root.render(h(React.Fragment, null, layers.map((layer) => h(React.Fragment, { key: layer.id }, layer.element))))
        }
        const pushLayer = (make) => {
          if (host === null) {
            host = document.createElement('div')
            host.setAttribute('data-dsh-context-editor-host', '')
            document.body.appendChild(host)
            root = createRoot(host)
          }
          const id = key()
          const close = () => { layers = layers.filter((layer) => layer.id !== id); renderLayers() }
          layers = [...layers, { id, element: make(close) }]
          renderLayers()
          return close
        }
        ctx.effect(() => () => {
          try { root?.unmount() } catch {}
          host?.remove()
          host = null
          root = null
          layers = []
        })

        const toast = (text) => pushLayer((close) => h(Toast, { text, onClose: close }))
        const ask = (options) => new Promise((resolve) => {
          pushLayer((close) => h(ConfirmDialog, { t, ...options, onAnswer: (answer) => { close(); resolve(answer) } }))
        })
        const openEditor = (sessionId, focus, startRaw) => pushLayer((close) => h(Editor, { ctx, t, ask, source: { kind: 'session', sessionId }, focus, startRaw, onClose: close }))
        const openTemplateEditor = (id) => pushLayer((close) => h(Editor, { ctx, t, ask, source: { kind: 'template', id, onSaved: templatesChanged }, onClose: close }))
        const saveAsTemplate = (sessionId) => {
          const row = sessionRow(ctx, sessionId)
          pushLayer((close) => h(NameDialog, {
            t, title: t('saveTemplate'), initial: row?.title ?? row?.displayTitle ?? '', onClose: close,
            onSubmit: async (name) => {
              const saved = await call('templates/save', { sessionId, name })
              templatesChanged()
              toast(fill(t('templateSaved'), { name: saved.name }))
            },
          }))
        }

        const menus = typeof ctx.get === 'function' ? ctx.get('contextMenus') : undefined
        try {
          ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: 'dsh-context-editor.edit' }, () => h(EditIcon, { size: 16 })))
          ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: 'dsh-context-editor.template' }, () => h(SaveIcon, { size: 16 })))
        } catch {}
        if (menus && typeof menus.register === 'function') {
          for (const target of ['sessionHeader', 'session']) {
            ctx.effect(() => menus.register({
              id: 'dsh-context-editor', target, order: 50,
              resolve: (value) => {
                const sessionId = value?.sessionId
                if (!sessionId) return []
                return [
                  { id: 'edit-context', label: t('edit'), icon: { key: 'dsh-context-editor.edit' }, run: () => { openEditor(sessionId) } },
                  { id: 'save-template', label: t('saveTemplate'), icon: { key: 'dsh-context-editor.template' }, run: () => { saveAsTemplate(sessionId) } },
                ]
              },
            }))
          }
        } else {
          ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
            name: 'conversation.session.header.utilities', id: 'dsh-context-editor', order: 50,
          }, (props) => props.sessionId === undefined ? null : h('button', {
            type: 'button', title: t('edit'), style: { ...css.icon, width: 28, height: 28 }, onClick: () => openEditor(props.sessionId),
          }, h(EditIcon, { size: 15 }))))
        }

        function AssistantEdit(props) {
          const sessionId = props.sessionId
          const ref = useRef(null)
          const [look, setLook] = useState({ className: undefined, size: 16 })
          React.useLayoutEffect(() => {
            const el = ref.current
            if (!el) return
            let scope = el.parentElement
            let sibling
            for (let depth = 0; scope && depth < 5 && !sibling; depth += 1, scope = scope.parentElement) {
              sibling = [...scope.querySelectorAll('button')].find((b) => b !== el && !b.hasAttribute('data-dsh-ctx-inline') && b.querySelector('svg'))
            }
            if (!sibling) return
            const svg = sibling.querySelector('svg')
            const size = Number(svg?.getAttribute('width')) || Math.round(svg?.getBoundingClientRect().width || 16)
            setLook({ className: sibling.className, size })
          }, [])
          if (!sessionId || !props.messageId) return null
          return h('button', {
            ref, type: 'button', title: t('editMessage'), 'aria-label': t('editMessage'), 'data-dsh-ctx-inline': 'assistant',
            className: look.className,
            onClick: () => openEditor(sessionId, { messageId: props.messageId }),
            style: look.className ? undefined : { ...css.icon, width: 28, height: 28, opacity: 0.7 },
          }, h(EditIcon, { size: look.size }))
        }
        try {
          ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
            name: 'conversation.chat.assistant-actions', id: 'dsh-context-editor', order: 5,
          }, AssistantEdit))
        } catch {}

        function decodeRowKey(raw) {
          let text
          try { text = decodeURIComponent(raw) } catch { return null }
          const parts = text.split('\u0000')
          if (parts[1] === 'seq' && /^\d+$/.test(parts[2] ?? '')) return { seq: Number(parts[2]), head: parts[0] === 'system' }
          if (parts[0] === 'assistant' && /^\d+$/.test(parts[1] ?? '') && /^\d+$/.test(parts[2] ?? '')) return { turn: Number(parts[1]), step: Number(parts[2]) }
          const callPart = parts.find((part) => /^call[_-]/.test(part) || part.startsWith('toolu_'))
          if (callPart) return { callId: callPart }
          if (parts[0] === 'system') return { head: true }
          return null
        }

        function inlineButton(kind, onClick, extraStyle) {
          const button = document.createElement('button')
          button.type = 'button'
          button.innerHTML = editSvg()
          button.title = t('editMessage')
          button.setAttribute('aria-label', t('editMessage'))
          button.setAttribute('data-dsh-ctx-inline', kind)
          Object.assign(button.style, {
            width: '24px', height: '24px', border: '0', borderRadius: '6px', background: 'transparent', color: 'inherit',
            cursor: 'pointer', opacity: '0.65', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }, extraStyle ?? {})
          button.addEventListener('click', (event) => { event.stopPropagation(); event.preventDefault(); onClick() })
          button.addEventListener('mousedown', (event) => event.stopPropagation())
          return button
        }

        let lastTrajectoryRow = null
        const sessionOf = (el) => el.closest('[data-conversation-session]')?.getAttribute('data-conversation-session') || document.querySelector('[data-conversation-session]')?.getAttribute('data-conversation-session')

        const decorate = () => {
          for (const row of document.querySelectorAll('[data-chat-flow-kind="user"][data-chat-node-key], [data-chat-flow-kind="context"][data-chat-node-key]')) {
            if (row.querySelector('[data-dsh-ctx-inline]')) continue
            const match = /input-message(.+)$/.exec(row.getAttribute('data-chat-node-key') ?? '')
            const sessionId = sessionOf(row)
            if (!match || !sessionId) continue
            const messageId = match[1]
            const kind = row.getAttribute('data-chat-flow-kind')
            const button = inlineButton(kind, () => openEditor(sessionId, { messageId }))
            if (kind === 'user') {
              const clock = row.querySelector('[data-clock]')
              const actions = clock?.parentElement
              if (!actions) continue
              const copy = [...actions.querySelectorAll('button')].find((el) => !el.hasAttribute('data-dsh-ctx-inline'))
              if (copy) {
                button.className = copy.className
                button.removeAttribute('style')
                const ref = copy.querySelector('svg')
                const mine = button.querySelector('svg')
                if (ref && mine) {
                  const size = ref.getAttribute('width') || String(Math.round(ref.getBoundingClientRect().width || 16))
                  mine.setAttribute('width', size)
                  mine.setAttribute('height', ref.getAttribute('height') || size)
                }
                Object.assign(button.style, { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' })
                const anchor = copy.closest('[data-slot-item]') ?? copy
                anchor.parentElement === actions ? actions.insertBefore(button, anchor) : copy.parentElement.insertBefore(button, copy)
              } else actions.appendChild(button)
              continue
            }
            const header = row.querySelector('[data-disclosure-header]') ?? row.firstElementChild
            if (!header) continue
            button.style.marginLeft = '6px'
            header.appendChild(button)
          }
          for (const row of document.querySelectorAll('[data-trajectory-row-key]')) {
            if (row.querySelector(':scope > [data-dsh-ctx-inline]')) continue
            const locator = decodeRowKey(row.getAttribute('data-trajectory-row-key') ?? '')
            const sessionId = sessionOf(row)
            if (!locator || !sessionId) continue
            const button = inlineButton('trajectory', () => openEditor(sessionId, locator), { position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', opacity: '0', zIndex: '2', background: 'var(--dsw-alias-bg-layer-1, #222)' })
            if (getComputedStyle(row).position === 'static') row.style.position = 'relative'
            row.addEventListener('mouseenter', () => { button.style.opacity = '0.85' })
            row.addEventListener('mouseleave', () => { button.style.opacity = '0' })
            row.appendChild(button)
          }
          const panel = document.querySelector('#trajectory-detail-panel[aria-labelledby="trajectory-detail-raw"]')
          if (panel && !panel.querySelector(':scope > [data-dsh-ctx-raw]')) {
            const sessionId = sessionOf(panel)
            const locator = lastTrajectoryRow ? decodeRowKey(lastTrajectoryRow) : null
            if (sessionId && locator) {
              const bar = document.createElement('div')
              bar.setAttribute('data-dsh-ctx-raw', '')
              Object.assign(bar.style, { display: 'flex', gap: '8px', padding: '6px 0 10px' })
              const editBlocks = document.createElement('button')
              const editJson = document.createElement('button')
              for (const [button, label, raw] of [[editBlocks, t('editMessage'), false], [editJson, t('rawJson'), true]]) {
                button.type = 'button'
                if (!raw) { button.innerHTML = editSvg(); const span = document.createElement('span'); span.textContent = label; button.append(span) } else button.textContent = `{ }  ${label}`
                Object.assign(button.style, { display: 'inline-flex', alignItems: 'center', gap: '6px' })
                Object.assign(button.style, { padding: '4px 10px', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l4, rgba(127,127,127,.35))', background: 'transparent', color: 'inherit', cursor: 'pointer', font: 'inherit', fontSize: '12px' })
                button.addEventListener('click', () => openEditor(sessionId, locator, raw))
              }
              bar.append(editBlocks, editJson)
              panel.prepend(bar)
            }
          }
          for (const pre of document.querySelectorAll('#trajectory-detail-panel[aria-labelledby="trajectory-detail-raw"] pre:not([data-dsh-ctx-pre])')) {
            pre.setAttribute('data-dsh-ctx-pre', '')
            pre.style.cursor = 'text'
            pre.title = t('editMessage')
            pre.addEventListener('dblclick', () => {
              const sessionId = sessionOf(pre)
              const locator = lastTrajectoryRow ? decodeRowKey(lastTrajectoryRow) : null
              if (sessionId && locator) openEditor(sessionId, locator, false)
            })
          }
        }

        ctx.effect(() => {
          let scheduled = false
          const schedule = () => {
            if (scheduled) return
            scheduled = true
            requestAnimationFrame(() => { scheduled = false; try { decorate() } catch {} })
          }
          const onClick = (event) => {
            const row = event.target?.closest?.('[data-trajectory-row-key]')
            if (row) {
              const next = row.getAttribute('data-trajectory-row-key')
              if (next !== lastTrajectoryRow) {
                lastTrajectoryRow = next
                document.querySelector('[data-dsh-ctx-raw]')?.remove()
              }
              schedule()
            }
          }
          const observer = new MutationObserver(schedule)
          observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-labelledby'] })
          document.addEventListener('click', onClick, true)
          schedule()
          return () => {
            observer.disconnect()
            document.removeEventListener('click', onClick, true)
            for (const el of document.querySelectorAll('[data-dsh-ctx-inline], [data-dsh-ctx-raw]')) el.remove()
          }
        })

        function TemplatePicker({ sessionId, onClose, anchor }) {
          const [query, setQuery] = useState('')
          const [keepSystem, setKeepSystem] = useState(false)
          const [working, setWorking] = useState(false)
          const [error, setError] = useState(null)
          const [state] = useTemplates()
          useEscape(onClose)
          const rows = useMemo(() => {
            const q = query.trim().toLowerCase()
            return state.templates.filter((row) => q === '' || `${row.name} ${row.preview}`.toLowerCase().includes(q))
          }, [state, query])
          const rect = anchor?.getBoundingClientRect?.()
          const style = {
            ...css.pop, width: 380, maxHeight: 460,
            top: rect ? Math.min(rect.bottom + 6, window.innerHeight - 470) : 80,
            left: rect ? Math.max(8, Math.min(rect.right - 380, window.innerWidth - 388)) : 80,
          }
          const start = async (row) => {
            setWorking(true)
            setError(null)
            try {
              const preset = sessionRow(ctx, sessionId)?.projectionValues?.agentPreset
              const value = await call('templates/start', { id: row.id, targetSessionId: sessionId, keepSystem, preset: typeof preset === 'string' ? preset : undefined })
              onClose()
              await navigateTo(ctx, value.sessionId)
            } catch (err) {
              setError(err.message)
              setWorking(false)
            }
          }
          return h(React.Fragment, null,
            h('div', { style: { position: 'fixed', inset: 0, zIndex: 2147482999 }, onMouseDown: onClose }),
            h('div', { style, role: 'dialog', 'aria-label': t('templateTitle'), 'data-dsh-template-picker': '' },
              h('strong', null, t('templateTitle')),
              h('span', { style: css.label }, t('templateHint')),
              h('input', { autoFocus: true, style: css.input, placeholder: t('templateSearch'), value: query, onChange: (e) => setQuery(e.target.value), onKeyDown: (e) => e.stopPropagation() }),
              h('label', { style: { ...css.row, gap: 6, fontSize: 12 } }, h('input', { type: 'checkbox', checked: keepSystem, onChange: (e) => setKeepSystem(e.target.checked) }), t('keepSystem')),
              error ? h('span', { style: css.warn }, fill(t('error'), { message: error })) : null,
              working ? h('span', { style: css.label }, t('templateWorking')) : null,
              h('div', { style: { overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 2, minHeight: 60 } },
                state.phase === 'ready' && rows.length === 0 ? h('span', { style: { opacity: 0.6, padding: 8 } }, t('templateEmpty')) : null,
                rows.map((row) => h('button', {
                  key: row.id, type: 'button', disabled: working, 'data-template-row': row.id,
                  style: { ...css.btn, border: 0, textAlign: 'left', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 2 },
                  onMouseEnter: (e) => { e.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12))' },
                  onMouseLeave: (e) => { e.currentTarget.style.background = 'transparent' },
                  onClick: () => start(row),
                },
                h('span', { style: { fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, row.name || t('untitled')),
                h('span', { style: { ...css.label, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, `${fill(t('count'), { n: row.count })} · ${row.preview}`))))))
        }

        function TemplateChip(props) {
          const sessionId = props.sessionId
          const ref = useRef(null)
          const [open, setOpen] = useState(false)
          if (sessionId === undefined) return null
          return h(React.Fragment, null,
            h('button', { ref, type: 'button', style: css.chip, 'data-dsh-template-chip': '', onClick: () => setOpen((v) => !v) },
              h(LayersIcon, { size: 14 }), t('template'), h('span', { 'aria-hidden': true, style: { opacity: 0.6, fontSize: 10 } }, '▾')),
            open ? ReactDOM.createPortal(h(TemplatePicker, { sessionId, anchor: ref.current, onClose: () => setOpen(false) }), document.body) : null)
        }
        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
          name: 'conversation.hero.options', id: 'dsh-context-editor-template', order: 10,
        }, TemplateChip))

        function TemplateRow({ row, presets, onChanged }) {
          const [preset, setPreset] = useState('')
          const [keepSystem, setKeepSystem] = useState(false)
          const [busy, setBusy] = useState(false)
          const [error, setError] = useState(null)
          const start = async () => {
            setBusy(true)
            setError(null)
            try {
              const value = await call('templates/start', { id: row.id, keepSystem, preset: preset || undefined })
              await navigateTo(ctx, value.sessionId)
            } catch (err) { setError(err.message) } finally { setBusy(false) }
          }
          const rename = () => pushLayer((close) => h(NameDialog, {
            t, title: t('rename'), initial: row.name, onClose: close,
            onSubmit: async (name) => { await call('templates/update', { id: row.id, name }); onChanged() },
          }))
          const remove = async () => {
            if (!(await ask({ title: fill(t('confirmDelete'), { name: row.name }), message: t('confirmDeleteHint'), confirmLabel: t('del'), danger: true }))) return
            await call('templates/delete', { id: row.id })
            onChanged()
          }
          return h('div', { style: css.card, 'data-template-card': row.id },
            h('div', { style: css.row },
              h('strong', { style: { fontSize: 14 } }, row.name || t('untitled')),
              h('span', { style: css.label }, fill(t('count'), { n: row.count })),
              h('span', { style: css.label }, fill(t('created'), { time: new Date(row.updatedAt).toLocaleString() })),
              h('span', { style: { flex: 1 } }),
              h('button', { type: 'button', style: css.btn, onClick: rename }, t('rename')),
              h('button', { type: 'button', style: css.btn, onClick: () => openTemplateEditor(row.id), 'data-template-edit': '' }, t('editItems')),
              h('button', { type: 'button', style: { ...css.btn, color: 'var(--dsw-alias-state-warn-primary, #e5484d)' }, onClick: remove }, t('del'))),
            row.preview ? h('div', { style: { opacity: 0.75, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, row.preview) : null,
            h('div', { style: css.row },
              h('span', { style: css.label }, t('mode')),
              h('select', { style: { ...css.input, fontSize: 12, height: 28, padding: '0 6px' }, value: preset, onChange: (e) => setPreset(e.target.value) },
                h('option', { value: '' }, t('modeDefault')),
                presets.presets.map((p) => h('option', { key: p.id, value: p.id }, p.name))),
              h('label', { style: { ...css.row, gap: 4, fontSize: 12 } }, h('input', { type: 'checkbox', checked: keepSystem, onChange: (e) => setKeepSystem(e.target.checked) }), t('keepSystem')),
              h('span', { style: { flex: 1 } }),
              error ? h('span', { style: css.warn }, fill(t('error'), { message: error })) : null,
              h('button', { type: 'button', style: css.primary, disabled: busy, onClick: start, 'data-template-start': '' }, busy ? t('templateWorking') : t('start'))))
        }

        function TemplatesPage() {
          const [state, reload] = useTemplates()
          const presets = usePresets()
          return h('div', { style: { height: '100%', overflow: 'auto', boxSizing: 'border-box', padding: '28px 32px', color: 'var(--dsw-alias-label-primary, inherit)' }, 'data-dsh-templates-page': '' },
            h('div', { style: { maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 } },
              h('div', { style: css.row },
                h('h2', { style: { margin: 0, fontSize: 20, fontWeight: 600 } }, t('templates')),
                h('span', { style: { flex: 1 } }),
                h('button', { type: 'button', style: css.btn, onClick: reload }, '↻')),
              h('span', { style: css.label }, t('templatesHint')),
              state.phase === 'loading' ? h('span', { style: { opacity: 0.6 } }, t('loading')) : null,
              state.phase === 'error' ? h('span', { style: css.warn }, fill(t('error'), { message: state.message })) : null,
              state.phase === 'ready' && state.templates.length === 0 ? h('span', { style: { opacity: 0.6 } }, t('templateEmpty')) : null,
              state.templates.map((row) => h(TemplateRow, { key: row.id, row, presets, onChanged: reload }))))
        }

        function TemplatesIcon({ size }) {
          return h(LayersIcon, { size: size ?? 16 })
        }

        try {
          ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, TemplatesPage))
          ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: () => t('templates'),
          }, TemplatesIcon))
        } catch {}
      },
    }
  },
})
