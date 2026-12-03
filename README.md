# dsh-context-editor

DeepSeek Harness plugin for editing any message in a chat's model context.

## Features

- **⋯ menu → Edit context** (chat header or sidebar chat row): full editor for the whole context — system prompt, system notes, user and context messages, assistant text, reasoning, tool calls and tool results. Drag the ⋮⋮ handle to reorder messages and blocks (or focus it and press Alt+↑/↓); delete and insert controls appear on hover.
- **✎ in Chat**: user messages have ✎ next to the copy button; assistant replies have ✎ in their action row. Opens an editor for that message only.
- **Trajectory**: hover a row for ✎, or open a row's **Raw** tab and use **Edit message** / **Raw JSON** (double-click a raw block also opens the editor).
- **Raw JSON** mode edits a message as JSON.
- **Tool call assist**: tool names autocomplete from the tools the chat can use and are auto-corrected on blur; arguments JSON is repaired and checked against the tool schema, with one-click fixes.

Saving with **Replace this chat** (default) creates the edited chat with the same title and archives the original, so it behaves as an in-place edit. DSH session logs are append-only, so the original is archived rather than rewritten.

For a user message, **Regenerate from here** drops every later message and sends the edited message again.

Editing the system prompt pins it as a custom prompt for that chat; it survives restarts.

## Install

```sh
dsh plugin --profile desktop add github:keegang6705/dsh-context-editor
```

Use `--profile web` for `dsh web`. Restart DSH after installing or updating.

## Notes

- Tested on DSH 0.2.2-rc.5.
- Saving is refused while the chat is running.
- Changing reasoning text drops the provider's reasoning signature for that message.
- Developer messages (dynamic tool additions/removals) are not copied.
- A system note inserted mid-history must follow a user or tool message for models that read in-history system prompts.
