# Vditor -- features, shortcuts, issues

Written 15 Nov 2026 23:3x at the owner's word, verbatim: **"now I want you to iterate on the veditor code and isolate all various features with associated short cuts and any issues you can find, and you document it."**

Source read: `frontend/notenode-app/node_modules/vditor`, **vditor 4.0.1** (the package's own `package.json:3`), from the TypeScript the package ships in `src/` -- 0 reading done on a minified bundle. Every `file:line` points inside that package. Tables are NOT duplicated here: they live in `docs/VDITOR-TABLES.md` and are referenced by number.

Labels used, do not read them as one thing:

- **(S)** static reading of the shipped source.
- **(M)** measured with a probe in Node against the shipped parser `dist/js/lute/lute.min.js`; the probe files sit OUTSIDE this repository at `/c/msys64/tmp/vd_table_probe.mjs` and `/c/msys64/tmp/vd_table_probe2.mjs`.
- **(R)** reachable in principle, **not** observed live. **0 browser act** was run in this pass: no window opened, no note opened, 0 keystroke typed, 0 BiDi connection.

**0 line of code, 0 test, 0 config, 0 committed document** was changed. `node_modules` is not tracked, so every line number here belongs to vditor 4.0.1 as it stands today and must be re-taken (G40) at the next version bump, never inherited.

---

## 1. HOW A KEY REACHES VDITOR (this explains every precedence surprise)

One `keydown` listener per mode, `src/ts/util/editorCommonEvent.ts:125-245` (`hotkeyEvent`). It runs in this fixed order and **stops at the first branch that returns true**:

| Step | Line | What it does | What it swallows |
|---|---|---|---|
| 1 | `:126-127` | calls `options.keydown(event)` if set (this app sets none) | nothing |
| 2 | `:129-133` | the hint / emoji panel eats **ArrowUp, ArrowDown, Enter** while its panel is open (`hint/index.ts:211-249`) | arrows and Enter, including inside a table cell |
| 3 | `:135-140` | comment reset (needs `comment.enable`, default off) | nothing here |
| 4 | `:142-152` | mode handler: `sv/processKeydown`, `wysiwyg/processKeydown`, `ir/processKeydown` | everything the mode handler claims, tables included |
| 5 | `:155-159` | `options.ctrlEnter` (unset here) | nothing here |
| 6 | `:162-172` | **Ctrl+Z / Ctrl+Y only when the toolbar has NO undo / redo item**. Both items ARE on this app's bars (`vditorConfig.ts:112-113`), so this branch never runs and Ctrl+Z travels to step 8 | nothing |
| 7 | `:176-183` | **Escape**: hides the hint panel, else calls `options.esc` (unset here). `preventDefault()` runs either way | every Escape pressed while the editor has focus |
| 8 | `:187-204` | **Ctrl+Alt+1..6** -> heading level 1..6, and pressing it again on the same heading removes it (`wysiwyg`), inserts it (`ir`, `sv`) | -- |
| 9 | `:206-214` | **Ctrl+Alt+7 / 8 / 9** -> switch mode to wysiwyg / ir / sv | -- |
| 10 | `:217-241` | walks `options.toolbar` (and one level of sub-toolbars) and dispatches the matching item's click event | every hotkey named by an item on this app's bars |

Two consequences worth knowing:

- An item's hotkey fires **even when the button is hidden** in a `more` group, because step 10 dispatches the event on the element, not the visible button. It is **refused when the item is greyed out** -- the disabled check lives in the click listener (`toolbar/MenuItem.ts:40-42`), which runs before the action.
- A listener is only attached for items that carry a `prefix` (`toolbar/MenuItem.ts:35`). Items without a prefix are wired by their own class (`toolbar/Undo.ts`, `Redo.ts`, `Upload.ts`, `Record.ts`, `Emoji.ts`, `Headings.ts`, `Indent.ts`, `Outdent.ts`, `InsertBefore.ts`, `InsertAfter.ts`, `Fullscreen.ts`, `EditMode.ts`, `Both.ts`, `Preview.ts`, `Outline.ts`, `CodeTheme.ts`, `ContentTheme.ts`, `Export.ts`, `Devtools.ts`, `Info.ts`, `Help.ts`).

This app's own keyboard half is **Alt-only on purpose** (`src/features/navigation/useShortcuts.ts:85` `appHotkey = (altKey || metaKey) && !ctrlKey`, the G37 rule): `Alt+N` new, `Alt+D` delete, `Alt+R` rename, `F2` rename (`:119`), `Alt+W` save, `Alt+C / Alt+V / Alt+X` app clipboard, and plain `Ctrl+C / Ctrl+V / Ctrl+X / Cmd+C / Cmd+V / Cmd+X` left untouched for the editor (`:78-80`). Nothing in vditor's default set uses Alt alone, so the two sets do not collide -- see issue **F2** for the one overlap.

---

## 2. SHORTCUT MAP A -- keys vditor handles itself (not toolbar items)

| Keys (Windows) | Action | Modes | Source |
|---|---|---|---|
| `Ctrl+Alt+1` ... `Ctrl+Alt+6` | make the block a H1..H6; press the same key again on the same heading to drop it (wysiwyg) | ir, wysiwyg, sv | `editorCommonEvent.ts:187-204` |
| `Ctrl+Alt+7` / `8` / `9` | switch the editor to wysiwyg / ir / sv | -- | `editorCommonEvent.ts:206-214` |
| `Escape` | close the hint / emoji panel; otherwise call `options.esc` (unset in this app, so nothing) -- always `preventDefault()` | ir, wysiwyg | `editorCommonEvent.ts:176-183` |
| `ArrowUp`, `ArrowDown`, `Enter` | while a hint panel is open: move the highlight / pick it | ir, wysiwyg | `hint/index.ts:211-249` |
| `:` (typing it at the start of a line, or after a space) | open the emoji hint panel; 8 built-in emoji with an empty key, then the full lute emoji set as you keep typing (`hint/index.ts:22` pushes the `:` trigger, `:39-60` the match; line must be under 32 chars after the colon) | ir, wysiwyg | `hint/index.ts:25-70` |
| `Enter` (inside a code block) | new line inside the code | ir, wysiwyg | `fixBrowserBehavior.ts:1104-1120` |
| `Ctrl+A` (inside a rendered code block) | select **that block's** content only | ir, wysiwyg | `fixBrowserBehavior.ts:1072-1074` |
| `Backspace` at position 0 of a code block | remove the fence, keep the text | ir, wysiwyg | `fixBrowserBehavior.ts:1089-1102` |
| `Escape` while editing a wysiwyg code block | stop editing it, show the render only | wysiwyg | `wysiwyg/processKeydown.ts:128-133` |
| `Alt+Enter` while on a wysiwyg code block | jump to the **language** field of its hover toolbar | wysiwyg | `wysiwyg/processKeydown.ts:137-146` |
| `Enter` / `Tab` while on the language line of an IR code block | jump into the code body, close the hint panel | ir | `ir/processKeydown.ts:106-112` |
| `Backspace` on an IR code-block language line | at position 2 it also clears the remembered language | ir | `ir/processKeydown.ts:114-121` |
| `Alt+Enter` while on a link, link-ref or footnote-ref, or an H6 | focus the matching field in the wysiwyg hover toolbar | wysiwyg | `wysiwyg/processKeydown.ts:246-260`, `wysiwyg/highlightToolbarWYSIWYG.ts:1022-1036` |
| `Tab` inside a hover-toolbar field (link text / href / title, table rows x columns) | jump to the next field (wrapping) | wysiwyg | `wysiwyg/highlightToolbarWYSIWYG.ts:486-540`, `:1008-1037` |
| `Alt+Enter` inside a link field | leave the link and continue editing after it | wysiwyg | `wysiwyg/highlightToolbarWYSIWYG.ts:1022-1036` |
| `Ctrl+Shift+U` / `Ctrl+Shift+D` | move the current block up / down (acts only if the hover toolbar offers the button) | wysiwyg | `wysiwyg/processKeydown.ts:265-283` |
| `Ctrl+Shift+X` | delete the current hover-toolbar block -- **also when there is nothing to delete**, see issue F5 | wysiwyg | `wysiwyg/processKeydown.ts:401-410` |
| `Ctrl+Shift+J` | toggle a task-list checkbox | ir, wysiwyg | `fixBrowserBehavior.ts:1218-1227` |
| `Ctrl+Shift+;` | wrap the block in a blockquote -- **only when the caret is already inside a blockquote**, see issue F4 | wysiwyg | `fixBrowserBehavior.ts:1187-1195` |
| `Ctrl+=` on a heading | heading level UP (same key means "insert row below" inside a table) | ir, wysiwyg | `ir/processKeydown.ts:163-171`, `wysiwyg/processKeydown.ts:212-221` |
| `Ctrl+-` on a heading | heading level DOWN (same key means "delete row" inside a table) | ir, wysiwyg | `ir/processKeydown.ts:173-181`, `wysiwyg/processKeydown.ts:223-231` |
| `Enter` on an empty blockquote line | leave one level of quote | ir, wysiwyg | `fixBrowserBehavior.ts:1162-1186` |
| `Backspace` at position 0 inside a blockquote | remove the quote, keep the text | ir, wysiwyg | `fixBrowserBehavior.ts:1148-1157` |
| `Enter` on an empty list / task item | leave the list (with an outdent when nested) | ir, wysiwyg | `fixBrowserBehavior.ts:554-640` (`fixList`), `:1258-1290` (`fixTask`) |
| `Backspace` on a task checkbox | drop the checkbox, keep the text as a paragraph | ir, wysiwyg | `fixBrowserBehavior.ts:1232-1256` |
| `Tab` / `Shift+Tab` in `sv` | see issue **F1** -- `Shift+Tab` removes one indentation of the line, `Tab` writes `options.tab`, which has **no default** | sv | `sv/processKeydown.ts:15-33` |
| paste (`Ctrl+V`) / drop | html, plain text or files are routed: html through lute, plain text as markdown, files to `options.upload` | ir, wysiwyg, sv | `fixBrowserBehavior.ts:1391-1520`, `editorCommonEvent.ts:61-118` |
| single **click** on a link in `ir` | opens the link in a new window (`link.isOpen` default `true`) | ir | `ir/index.ts:182-189` |

---

## 3. SHORTCUT MAP B -- toolbar items and their hotkeys

Defaults live in `src/ts/util/Options.ts:189-428`. "On this app's bars" reads off `src/features/editor/vditorConfig.ts`: the desktop bar (`:83-129`) lists the items flat and puts 8 more in a `more` group (`:124`); the mobile bar (`:132-172`) nests the same vditor set in three `more` groups. `info` is on **neither** bar (dropped by ASK 56, commented at `vditorConfig.ts:120-123`), and this app adds two of its own buttons (`save`, `sponsor`, `:56-79`) which carry `hotkey: ''`.

| Keys (Windows) | Item | What it inserts / does | Prefix, suffix | On this app's bars |
|---|---|---|---|---|
| `Ctrl+E` | emoji | opens the emoji panel (8 default emoji, `Options.ts:31-40`) | -- | yes |
| `Ctrl+H` | headings | opens the H1..H6 sub-menu | -- | yes |
| `Ctrl+B` | bold | `**` around the selection | `**` / `**` | yes |
| `Ctrl+I` | italic | `*` around the selection | `*` / `*` | yes |
| `Ctrl+D` | strike | `~~` around the selection | `~~` / `~~` | yes |
| `Ctrl+K` | link | `[text](https://)` with the caret placed for the URL | `[` / `](https://)` | yes |
| `Ctrl+L` | list | bullet prefix on the line(s) | `* ` | yes |
| `Ctrl+O` | ordered-list | ordered prefix on the line(s) | `1. ` | yes |
| `Ctrl+J` | check | task item prefix | `* [ ] ` | yes |
| `Ctrl+Shift+I` | outdent | lift a list item | -- | yes |
| `Ctrl+Shift+O` | indent | nest a list item | -- | yes |
| `Ctrl+;` | quote | blockquote prefix on the line(s) | `> ` | yes |
| `Ctrl+Shift+H` | line | thematic break | `***` | yes |
| `Ctrl+U` | code | fenced code block (in wysiwyg, a real editable block) | 3 backticks / newline + 3 backticks | yes |
| `Ctrl+G` | inline-code | inline code span | 1 backtick / 1 backtick | yes |
| `Ctrl+Shift+B` | insert-before | empty block before the current block | -- | yes |
| `Ctrl+Shift+E` | insert-after | empty block after the current block | -- | yes |
| `Ctrl+M` | table | see `docs/VDITOR-TABLES.md` row 1 | pipe template | yes |
| `Ctrl+Z` | undo | 50-deep stack per mode (`undo/index.ts:19`), written on an 800 ms debounce (`Options.ts:129`) | -- | yes |
| `Ctrl+Y` | redo | same stack, other side (`undo/index.ts:47,209`) | -- | yes |
| `Ctrl+'` | fullscreen | adds `vditor--fullscreen`, sets `document.body.style.overflow = "hidden"` (`toolbar/Fullscreen.ts:40`), z-index from `fullscreen.index` default 90 (`Options.ts:25-27`); on exit writes `""` back (`:19`). **No Escape binding** -- the same key toggles it back | -- | yes |
| `Ctrl+P` | both | editor + preview side by side (`toolbar/Both.ts`) | -- | yes, in `more` |
| -- | preview | preview only | -- | yes, in `more` |
| -- | edit-mode | wysiwyg / ir / sv picker sub-menu (`toolbar/EditMode.ts:58,88,118`) | -- | yes |
| -- | outline | toggles the outline panel (`outline.enable` default **false**, `Options.ts:48-51`) | -- | yes, in `more` |
| -- | export | sub-menu Markdown / PDF / HTML download (`toolbar/Export.ts:14-16`) | -- | yes, in `more` |
| -- | code-theme / content-theme | theme pickers; `preview.theme` list at `Options.ts:57,63` | -- | yes, in `more` |
| -- | devtools | renders a lute parse-timing chart (`devtools/index.ts:33`) | -- | yes, in `more` |
| -- | help | 4 links out, including vditor's own keyboard-shortcut page (`toolbar/Help.ts:13-16`) | -- | yes, in `more` |
| -- | upload | file picker; the app owns the endpoint (`useMarkdownEditor.ts:177-185`) | -- | yes |
| -- | record | **audio** recorder (`toolbar/Record.ts:22` `getUserMedia({audio: true})`), and it sets the editor `contenteditable="false"` while recording (`:40,61`) | -- | yes |
| -- | info | vditor's own info dialog | -- | **no** (dropped) |

**What the browser would otherwise have done** (Chrome's well-known bindings, **not re-measured here** (R)): `Ctrl+D` bookmark, `Ctrl+H` history, `Ctrl+I` inspect, `Ctrl+J` downloads, `Ctrl+K` search-engine, `Ctrl+L` address bar, `Ctrl+O` open file, `Ctrl+P` print, `Ctrl+U` view source, `Ctrl+Shift+I` devtools, `Ctrl+Shift+B` bookmark bar. vditor takes all of them inside the editor (`event.preventDefault()` at `editorCommonEvent.ts:238`). If the owner ever wants print-from-the-editor, `Ctrl+P` is already spoken for by `both`.

---

## 4. FEATURES, ONE BLOCK EACH

**Modes.** `ir` is this app's mode (never spelled at `useMarkdownEditor.ts:149-194`, default at `Options.ts:47`). `wysiwyg` and `sv` are reachable by `edit-mode` or `Ctrl+Alt+7/8/9`. `sv` is a plain `<textarea>` -- no hover toolbars, no hint panel (`hint/index.ts:25-27` hides it), no rendered blocks.

**Headings.** Ctrl+Alt+1..6 (section 2), the `headings` sub-menu (Ctrl+H), `Ctrl+=` / `Ctrl+-` to change the level of the heading you are on. The outline block (`vditor-toc`) has its own hover toolbar with up / down / remove (`wysiwyg/highlightToolbarWYSIWYG.ts:196-201`).

**Emphasis, code spans, code blocks.** `Ctrl+B/I/D/G/U`. In wysiwyg a fenced block is an editable block plus a rendered preview (`wysiwyg/index.ts` block markup; the rendered-preview flag is `codeBlockPreview`, and the hljs / markdown / math option lists sit at `Options.ts:56-58` with their contents in `src/ts/constants.ts`), with its own hover toolbar carrying the language field and up/down/remove; `Escape` leaves it. In `ir` a code block keeps its fences visible as markers.

**Links.** `Ctrl+K` inserts. In wysiwyg the caret in a link opens a 3-field hover toolbar (text / href / title, `wysiwyg/highlightToolbarWYSIWYG.ts:1039-1100`); `Tab` walks the fields, `Alt+Enter` leaves the link. In `ir` a link is shown with its markdown markers hidden until the caret enters it, and **a plain click on a collapsed link opens it in a new window** (`ir/index.ts:182-189`, `link.isOpen` default true, `Options.ts:68-70`) -- see issue F3.

**Lists and tasks.** `Ctrl+L`, `Ctrl+O`, `Ctrl+J`, `Ctrl+Shift+I/O`, `Ctrl+Shift+J` to tick a box. Each list item gets a hover toolbar with up / down / remove in wysiwyg (`wysiwyg/highlightToolbarWYSIWYG.ts:218-224`).

**Blockquotes, rules.** `Ctrl+;` for the prefix, `Ctrl+Shift+H` for a thematic break. Enter / Backspace behaviours in section 2.

**Tables.** Everything about them is in `docs/VDITOR-TABLES.md` (26 keys, 9 issues).

**Images, files, attachments.** Upload runs from the `upload` button, from **drag-and-drop** onto the editor (`editorCommonEvent.ts:61-118`), and from **paste** of image files (`fixBrowserBehavior.ts:1391-1420`). The app spells `url`, `fieldName`, `multiple`, `max` (1 GB), `accept`, `success`, `error` (`useMarkdownEditor.ts:177-185`) and drops the returned markdown through `insertValue` (`src/features/attachments/useAttachments.ts:254,257`). vditor's own default `max` is 10 MB (`Options.ts:135`) and its default `fieldName` is `file[]` (`:132`).

**Emoji and the hint panel.** `:` trigger plus the `emoji` button (Ctrl+E). Picking inserts the emoji; the picked text is re-parsed as markdown when inserting (`hint/index.ts:181-187`, `hint.parse` default true, `Options.ts:43`). `options.hint.extend` (default empty, `Options.ts:42`) is the hook for custom triggers -- this app spells none.

**Rendered blocks.** Code highlight (`preview.hljs`), math (KaTeX / MathJax options in `preview.math`), mermaid / flowchart / mindmap / graphviz / plantuml / abcjs / wavedrom / smiles-drawer via `dist/js/*` (`Options.ts:53-67`) -- this app mirrors those assets locally under `public/vditor` and points `cdn` at it (`useMarkdownEditor.ts:157`). `preview.delay` 1000 ms, `preview.maxWidth` 800, `preview.actions` desktop / tablet / mobile / mp-wechat / zhihu (`Options.ts:53-67`).

**Undo / redo.** 50 entries per mode (`undo/index.ts:19`), debounced by `undoDelay` 800 ms (`Options.ts:129`), `clearStack()` public API (`src/index.ts:394`). Because both items are on the bars, vditor's own fallback branch (`editorCommonEvent.ts:162,169`) never runs (section 1, step 6).

**Fullscreen, outline, preview, export, devtools, counter, comment, resize.** Fullscreen: `Ctrl+'`. Outline: default off, button in `more`. Preview / both: `preview.mode` default `both` (`Options.ts:60`), `setPreviewMode` API (`src/index.ts:271`). Export: 3 download formats. Counter: default off (`Options.ts:19-22`). Comment (wysiwyg side-notes, `getCommentIds` / `hlCommentIds` / `removeCommentIds` APIs at `src/index.ts:417-478`): default off (`Options.ts:16-18`). Resize drag-handle: default off (`Options.ts:74-77`) -- this app owns the height with `height: 'auto'` (`useMarkdownEditor.ts:158`).

**i18n.** vditor accepts 12 languages or it throws (`src/index.ts:73-77`); the app maps its own locales to that list (`vditorLang()`, `useMarkdownEditor.ts:162`) and loads the language file from its local mirror. Tooltips print the Windows key spelling through `updateHotkeyTip` (`util/compatibility.ts:39-58`) -- that is where `Ctrl+Shift+_` style labels come from.

**Public API the app already uses or could use.** `getValue` `setValue` `updateValue` `insertValue` `insertMD` `clearStack` `getSelection` `getCursorPosition` `isUploading` `tip` `setPreviewMode` `disabled` `enable` `blur` `focus` `renderPreview` `getHTML` `html2md` `exportJSON` `clearCache` `disabledCache` `enableCache` `insertEmptyBlock` `updateToolbarConfig` `setTheme` `destroy` (`src/index.ts:107-478`).

---

## 5. ISSUES FOUND (outside tables)

**F1. In `sv` mode, `Tab` writes the word "undefined". (S, high -- but only in split view)**
`sv/processKeydown.ts:30` calls `element.setRangeText(vditor.options.tab, ...)`. `options.tab` has **no default anywhere**: not in `Options.ts` default block, not in `src/index.ts` (measured: `grep -n "\btab\b" src/index.ts src/ts/util/Options.ts` answers 0 hits; the only mention is the type at `dist/types/index.d.ts:797`). A textarea coerces the missing value to the string `"undefined"`. Note the guard asymmetry: `ir` and `wysiwyg` both check `if (vditor.options.tab && ...)` before using it (`fixBrowserBehavior.ts:642`, `:1080`), `sv` does not. Reachable the moment anyone presses `edit-mode` -> split view, or `Ctrl+Alt+9`. The cheap fix is one app-side option line (`tab: '\t'`), not a patch.

**F2. AltGr on a European layout can fire a vditor heading or mode switch. (S, medium)**
vditor's heading and mode keys match on `isCtrl(event) && event.altKey` (`editorCommonEvent.ts:187,206`). AltGr reports **both** Ctrl and Alt. This app deliberately guards its own hotkeys against exactly that (`useShortcuts.ts:23-25`: the `!event.ctrlKey` in `appHotkey`), so an AltGr compose press is left to vditor, where `Ctrl+Alt+Digit1..9` means "make this an H1..H6" or "change edit mode". A stray `AltGr+9` in `ir` would flip the editor to split view -- with **no visible warning**, since `edit-mode` has no hotkey printed anywhere. (R): 0 keystroke typed. This app's locale set (`vditorLang()` from `src/i18n/locale.ts`) includes French, Spanish and Portuguese layouts, which is where AltGr is ordinary.

**F3. A single click on a link in `ir` opens a new tab. (S, medium)**
`ir/index.ts:182-189`: unless the link node is already caret-expanded, a click runs `window.open(...)` on the link text. Default `link.isOpen: true` (`Options.ts:68-70`), and this app spells neither `link.isOpen` nor `link.click`. In a note editor whose caret usually lands where the user clicks, that means a click meant to place the caret can open a browser tab. (R).

**F4. `Ctrl+Shift+;` only works inside a blockquote. (S, medium)**
The wysiwyg "wrap this block in a quote" branch lives **inside** `fixBlockquote`, which runs only when the caret is already in a `blockquote` (`fixBrowserBehavior.ts:1185-1195`). Outside a quote the key falls through to the toolbar hotkey lookup, which needs the plain `Ctrl+;` form and does not match a shifted key (`util/hotKey.ts:36-45`). Net effect: the shifted key does nothing outside a quote, and inside one it nests a second quote. (R).

**F5. `Ctrl+Shift+X` is eaten in wysiwyg even when nothing is removable. (S, low)**
`wysiwyg/processKeydown.ts:401-410` preventDefaults and claims the key on the match alone, unlike its up/down neighbours at `:265-283` which act only when the button exists. It is also wired into every hover-toolbar input handler (`wysiwyg/highlightToolbarWYSIWYG.ts:500,533,594,667,735,895,916,1067,1088`).

**F6. vditor's localStorage cache is ON by default in this app, and it can outrank the note text at mount. (S, high -- worth a ruling)**
`cache.enable` default `true` (`Options.ts:9-11`); this app never spells `cache`, so it stays on. vditor auto-assigns the key from the container id: `vditor<containerId>` (`src/index.ts:52-64`) -- for this app that is **`vditor`** and **`vditorMobile`** (`vditorConfig.ts` `EDITOR_CONTAINER_IDS`, `useMarkdownEditor.ts` mounts both containers). The note text is written into `localStorage` on every render debounce (`ir/process.ts:63-67`, `wysiwyg/afterRenderEvent.ts:27-31`, `sv/process.ts:31`), and at mount `ui/initUI.ts:164-181` prefers the stored value over `options.value`. This app then overwrites it with `setValue` when a row loads (`useMarkdownEditor.ts:258`, `:275`), so the visible damage is limited to the window between mount and the row load -- but the baseline snapshotted in `after()` (`:190`) is taken from whatever the editor holds at that moment, and **nothing in this app ever calls `clearCache()`** (measured: `grep -rn "clearCache\|disabledCache\|enableCache" src/` answers 0 hits outside vditor). Consequences to weigh: the last edited note text survives logout, a browser hand-over, or a different account on the same profile; and a first paint can show the previous note's text. Three ways out exist and all are cheap: pass `cache: { enable: false }` at `useMarkdownEditor.ts:157`, call `clearCache()` on row switch, or call `disabledCache()` for a read-only row. Ruling is the owner's; none is applied here.

**F7. `Escape` is swallowed inside the editor with no effect. (S, medium)**
`editorCommonEvent.ts:176-183` preventDefaults every Escape while the editor has focus: it hides the hint panel if open, otherwise it calls `options.esc`, which this app does not set. So "Escape to close what is open" is not available **from inside the editor** -- it depends on whichever handler the app has bound higher up, since `stopPropagation` is not called here. (R) -- this app's own dialog/Escape handling was not read in this pass.

**F8. Fullscreen writes to `document.body` and writes it back empty. (S, low -- caution for any scroller work)**
`toolbar/Fullscreen.ts:40` sets `document.body.style.overflow = "hidden"` on entering and `:19` sets `""` on leaving. This repo's scroller reading (`docs/P8-PLAN.md` sections 32-34) is exactly about who owns overflow in this chain, so a fullscreen press in this app changes the inline `body` style the app never wrote and then clears it. Flagged for that reading only; no claim is made that it breaks the scroller today (R).

**F9. `Ctrl+Alt+7/8/9` mode switching is undiscoverable and unrecoverable by eye. (S, low)**
`edit-mode` carries **no hotkey** in vditor's defaults (`Options.ts:376-381`), so the only mode-switch keys are the Ctrl+Alt digits, and the only clue is that the mode picker exists in the bar. Combined with F2 this is the same accident seen from the other side.

**F10. `record` on both bars is an audio recorder that switches the editor off. (S, low)**
`toolbar/Record.ts:22` requests a microphone (`getUserMedia({audio: true})`) and `:40,61` set `contenteditable="false"` while it runs. Nothing in this app's `vditorConfig.ts` explains the button or handles the resulting media. If the microphone permission is refused, the failure lands in vditor's own error path, not in this app's messages.

**F11. `Ctrl+E` is emoji, not export. (S, low -- naming trap)**
`export` has **no hotkey** (`Options.ts:192-194`); `Ctrl+E` belongs to `emoji` (`Options.ts:197`). A reader who expects export from Ctrl+E finds the emoji panel instead, and the export sub-menu is one click deeper (inside `more`, `vditorConfig.ts:124`).

**F12. `info` was dropped from both bars, and `help` points only outside. (S, low)**
The app removed vditor's Info dialog (comment at `vditorConfig.ts:120-123`) and keeps `help` (`:124`, `:172`), whose content is 4 external links (`toolbar/Help.ts:13-16`). Combined with vditor's 0 shipped shortcut documentation, the app today has **no in-app page** listing any of the keys in this file. That is the gap `docs/VDITOR-TABLES.md` and this file are meant to fill.

---

## 6. WHAT THIS APP SPELLS, AND WHAT IT LEAVES AT THE DEFAULT

Spelled at `useMarkdownEditor.ts:157-186`: `cdn` (local mirror), `height: 'auto'`, `lang`, `theme`, `toolbarConfig { hide: false, pin: true }`, `toolbar`, `upload { url, fieldName, multiple, max, accept, success, error }`, `after()`, plus `value` at build time and `setValue` on row load (`:258`, `:275`).

Left at the default, therefore active: `mode: 'ir'` (`Options.ts:47`), `cache.enable: true` (F6), `lang` fallback `zh_CN` (`Options.ts:45-46`, overridden here), `icon: 'ant'` (`:45`), `outline.enable: false` (`:48-51`), `comment.enable: false` (`:16-18`), `counter.enable: false` (`:19-22`), `resize.enable: false` (`:74-77`), `typewriterMode: false` (`:128`), `undoDelay: 800` (`:129`), `preview { mode: 'both', delay: 1000, maxWidth: 800 }` (`:53-67`), `link.isOpen: true` (F3), `image.isPreview: true` (`:71-73`), `hint { delay: 200, extend: [], parse: true }` (`:29-43`), `tab` **unset** (F1), `esc` / `ctrlEnter` / `input` / `select` / `keydown` **unset** (section 1).

---

## 7. WHAT THIS FILE DOES NOT DO

- 0 fix, 0 patch, 0 config line, 0 option added. Every issue above is named with its reach and its cheapest exit, and none is applied. F1 and F6 each have a one-line app-side answer, and both are rulings for the owner, not for this hand.
- 0 live measurement: no browser, no keystroke, no note opened. Every (R) row still owes a live reading if the owner wants one; the BiDi door named in `docs/P7-PLAN.md` section 31 is the way to take it, and it was **not** opened in this pass.
- 0 row added to `docs/README.md` for either of these two files.
- 0 committed file edited, moved or removed; both files here are new text only.
- Not read in this pass, therefore not documented: `src/ts/preview/index.ts` internals beyond the options, `src/ts/export/index.ts` (what each export format actually carries), `src/ts/markdown/*` renderers one by one, `src/ts/outline/index.ts` click behaviour, the 3 `dist/index.min.js` / `method.js` bundles, `src/ts/ir/expandMarker.ts` marker rules, and the app's own Escape / dialog wiring.
- Scratch probes stay outside the repository: `/c/msys64/tmp/vd_table_probe.mjs`, `/c/msys64/tmp/vd_table_probe2.mjs`.
