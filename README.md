# dsh-context-editor

DeepSeek Harness plugin: edit any message in a chat's model context, and manage saved chat templates.

## Edit context

- **⋯ menu → Edit context** (chat header or sidebar chat row): full editor for the whole context — system prompt, system notes, user and context messages, assistant text, reasoning, tool calls and tool results. Delete, reorder, insert messages and blocks.
- **✎ on each message in Chat**: hover a user or context message (✎ left of the bubble) or use ✎ in an assistant reply's action row to edit just that message.
- **Trajectory**: hover a row for ✎, or open a row's **Raw** tab and use **✎ Edit message** / **{ } Raw JSON** (double-click a raw block also opens the editor).
- **Raw JSON** checkbox in the editor edits the message as JSON.

Saving with **Replace this chat** (default) creates the edited chat with the same title and archives the original, so it behaves as an in-place edit. DSH session logs are append-only, so the original is archived rather than rewritten.

For a user message, **Regenerate from here** drops every later message and sends the edited message again.

Editing the system prompt pins it as a custom prompt for that chat; it survives restarts.

## Templates

- **⋯ menu → Save as template** stores the chat's context as a template.
- **Templates** in the sidebar: rename, edit messages, delete, and **Start chat** with a chosen mode.
- **⧉ Template** chip on the New Session screen: start from a template using the mode selected there.
- **Use the template's system prompt** keeps the template's prompt; otherwise the mode's prompt is used.

Templates are stored in `~/.dsh/dsh-context-editor/templates` (or `$DSH_HOME`).

## Install

```sh
dsh plugin --profile desktop add D:\Project\DeepseekHarness\dsh-context-editor
```

Use `--profile web` for `dsh web`. Restart DSH after installing or updating.

## Notes

- Tested on DSH 0.2.2-rc.5.
- Saving is refused while the chat is running.
- Developer messages (dynamic tool additions/removals) are not copied.
- A system note inserted mid-history must follow a user or tool message for models that read in-history system prompts.
