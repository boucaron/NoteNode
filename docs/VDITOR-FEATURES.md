# Vditor -- features, shortcuts, issues

Written 15 Nov 2026 at the owner's word, verbatim: "now I want you to iterate on the veditor code and isolate all various features with associated short cuts and any issues you can find, and you document it." Rewritten minimal 22 Nov 2026 22:5x at his word, verbatim: "rewrite docs/VDITOR-FEATURES.md minimalist -- concise, precise, simple, remove the noise and the stuff that is done". The 208-line / 27,655 B version this replaces reads whole at `git show 871f966:docs/VDITOR-FEATURES.md` and returns with `git checkout 871f966 -- docs/VDITOR-FEATURES.md`. 0 line of code, 0 test, 0 config, 0 option was changed by either pass.

**Source.** `frontend/notenode-app/node_modules/vditor`, **vditor 4.0.1** (`package.json:3`), read out of the TypeScript the package ships in `src/` -- 0 minified bundle read. A bare `file.ts:line` points inside that package; an app path is spelled in full. The package still stands as it did on 15 Nov: `dist LICENSE package.json README.md src`, one 699-line README (Chinese), 0 `docs/`, 0 CHANGELOG, 0 mention of any table shortcut in it -- that is why these two files exist. `node_modules` is untracked: re-take every line number at the next vditor bump (G40), inherit 0.

**Labels.** **(S)** read off the shipped source. **(M)** measured 15 Nov 2026 with a Node probe against the shipped parser `dist/js/lute/lute.min.js` -- the probes sat outside the repository at `/c/msys64/tmp/vd_table_probe.mjs` and `vd_table_probe2.mjs` and are **gone from disk** (taken 22 Nov 2026 22:5x: "No such file or directory"), so an (M) row is the record of 15 Nov, not of this stop. **(R)** reachable in principle, 0 live observation: 0 window opened, 0 keystroke typed, 0 BiDi connection.

**0 table content here.** Tables live in `docs/VDITOR-TABLES.md` -- its section 2 for the shortcuts, section 5 for findings T1-T9.

---

## 1. HOW A KEY REACHES VDITOR

One `keydown` listener per mode: `hotkeyEvent`, `src/ts/util/editorCommonEvent.ts:124-243` (attached by `ir/index.ts:70`, `sv/index.ts:20`, `wysiwyg/index.ts:67`). It runs these branches in order and **stops at the first that returns true**. What it swallows is named per branch.

1. `:126-127` `options.keydown(event)` -- this app sets none.
2. `:129-133` the hint / emoji panel -- eats **ArrowUp, ArrowDown, Enter** while its panel is open (`hint/index.ts:212-249`), a table cell included.
3. `:135-139` comment reset -- needs `comment.enable`, default off.
4. `:141-153` the mode handler: `sv/processKeydown`, `wysiwyg/processKeydown`, `ir/processKeydown` -- everything map A below claims.
5. `:155-159` `options.ctrlEnter` -- this app sets none.
6. `:162-173` **Ctrl+Z / Ctrl+Y, only when the bar carries no undo / redo item.** Both are on this app's bars (`editorToolbar.ts:51-52`), so this branch never runs and Ctrl+Z falls through to step 10.
7. `:176-184` **Escape** -- hides the hint panel, else calls `options.esc` (this app sets none); `preventDefault()` either way. See F7.
8. `:187-203` **Ctrl+Alt+1..6** -> heading 1..6; in wysiwyg the same key on the same heading removes it. See F2.
9. `:206-215` **Ctrl+Alt+7 / 8 / 9** -> switch mode to wysiwyg / ir / sv. See F9.
10. `:217-241` walk `options.toolbar` (plus one level of sub-toolbar) and dispatch the matching item's click event (`preventDefault` at `:238`) -- every hotkey named by an item on this app's bars.

**An item's hotkey fires even when its button is hidden** in a `more` group: step 10 dispatches the event on the element. It is **refused when the item is greyed out** -- the disabled check lives in the click listener (`toolbar/MenuItem.ts:40-42`). That listener exists only for items carrying a `prefix` (`MenuItem.ts:35-37`); the rest are wired by their own class (`toolbar/`: `Undo` `Redo` `Upload` `Record` `Headings` `Indent` `Outdent` `InsertBefore` `InsertAfter` `Fullscreen` `EditMode` `Both` `Preview` `Outline` `CodeTheme` `ContentTheme` `Export` `Devtools` `Info` `Help`).

**This app's own half is Alt-only on purpose** -- `src/features/navigation/useShortcuts.ts:65` `appHotkey = (altKey || metaKey) && !ctrlKey` (the G37 rule, its AltGr reason spelled at `:15`): `Alt+N` new, `Alt+D` delete, `Alt+R` and `F2` rename (`:89`, `:99`), `Alt+W` save, `Alt+C / Alt+V / Alt+X` the app clipboard, and plain `Ctrl+C / Ctrl+V / Ctrl+X` plus the Cmd forms left untouched for the editor (`:58-60`). 0 vditor default key uses Alt alone, so the two sets do not collide -- the one overlap is the AltGr route, F2.

---

## 2. MAP A -- keys vditor handles itself (not toolbar items)

`util/` means `src/ts/util/`. `Cmd+` is vditor's internal spelling; on Windows the tooltip prints `Ctrl+` (`util/compatibility.ts:39-58`).

| Keys | Action | Modes | Source |
|---|---|---|---|
| `Ctrl+Alt+1`..`6` | make the block H1..H6; the same key again on the same heading drops it (wysiwyg) | ir wysiwyg sv | `editorCommonEvent.ts:187-203` |
| `Ctrl+Alt+7` / `8` / `9` | switch the editor to wysiwyg / ir / sv | all | `editorCommonEvent.ts:206-215` |
| `Escape` | closes the hint / emoji panel, else nothing (`esc` unset here) -- always `preventDefault()` | all | `editorCommonEvent.ts:176-184` |
| `ArrowUp` `ArrowDown` `Enter` | while a hint panel is open: move the highlight / pick it | ir wysiwyg | `hint/index.ts:212-249` |
| `:` at a line start or after a space | opens the emoji panel: 8 default emoji (`Options.ts:32-39`), then the full lute set as typing continues; the match stops at 32 characters (`hint/index.ts:268`) | ir wysiwyg | `hint/index.ts:22`, `:25-70` |
| `Enter` inside a code block | new line inside the code | ir wysiwyg | `util/fixBrowserBehavior.ts:1104-1120` |
| `Ctrl+A` on a rendered code block | selects **that block** only | ir wysiwyg | `util/fixBrowserBehavior.ts:1072-1074` |
| `Backspace` at position 0 of a code block | removes the fence, keeps the text | ir wysiwyg | `util/fixBrowserBehavior.ts:1089-1102` |
| `Escape` in a wysiwyg code block | stops editing it, shows the render only | wysiwyg | `wysiwyg/processKeydown.ts:128-133` |
| `Alt+Enter` on a wysiwyg code block | jumps to its **language** field | wysiwyg | `wysiwyg/processKeydown.ts:137-146` |
| `Enter` / `Tab` on an IR code-block language line | into the code body, closes the hint panel | ir | `ir/processKeydown.ts:106-112` |
| `Backspace` on that IR language line | at position 2 it also clears the remembered language | ir | `ir/processKeydown.ts:114-121` |
| `Alt+Enter` on a link, link-ref, footnote-ref or H6 | focuses the matching field in the hover toolbar | wysiwyg | `wysiwyg/processKeydown.ts:246-260`, `wysiwyg/highlightToolbarWYSIWYG.ts:1008-1037` |
| `Tab` inside a hover-toolbar field | next field, wrapping (link text / href / title; table rows x columns) | wysiwyg | `wysiwyg/highlightToolbarWYSIWYG.ts:486-540` (`:494`) |
| `Alt+Enter` inside a link field | leaves the link, editing continues after it | wysiwyg | `wysiwyg/highlightToolbarWYSIWYG.ts:1008-1037` |
| `Ctrl+Shift+U` / `Ctrl+Shift+D` | move the block up / down -- only when the hover toolbar offers the button | wysiwyg | `wysiwyg/processKeydown.ts:265-283` |
| `Ctrl+Shift+X` | delete the hover-toolbar block -- **also when there is nothing to delete**, F5 | wysiwyg | `wysiwyg/processKeydown.ts:400-410` |
| `Ctrl+Shift+J` | toggle a task-list checkbox | ir wysiwyg | `util/fixBrowserBehavior.ts:1218-1227` |
| `Ctrl+Shift+;` | nest a blockquote -- **only when already inside one**, F4 | wysiwyg | `util/fixBrowserBehavior.ts:1187-1195` |
| `Ctrl+=` / `Ctrl+-` on a heading | level up / down. Inside a table the same keys insert / delete a row | ir wysiwyg | `ir/processKeydown.ts:163-181`, `wysiwyg/processKeydown.ts:212-231` |
| `Enter` on an empty blockquote line | leaves one level of quote | ir wysiwyg | `util/fixBrowserBehavior.ts:1162-1186` |
| `Backspace` at position 0 inside a blockquote | removes the quote, keeps the text | ir wysiwyg | `util/fixBrowserBehavior.ts:1148-1157` |
| `Enter` on an empty list or task item | leaves the list (with an outdent when nested) | ir wysiwyg | `util/fixBrowserBehavior.ts:554-640` (`fixList`), `:1258-1290` (`fixTask`) |
| `Backspace` on a task checkbox | drops the checkbox, the text stays a paragraph | ir wysiwyg | `util/fixBrowserBehavior.ts:1232-1256` |
| `Tab` / `Shift+Tab` in `sv` | `Shift+Tab` removes one indent; `Tab` writes `options.tab`, which has **0 default** -- F1 | sv | `sv/processKeydown.ts:15-33` |
| paste (`Ctrl+V`) / drop | html through lute, plain text as markdown, files to `options.upload` | ir wysiwyg sv | `util/fixBrowserBehavior.ts:1391` (the files branch at `:1574-1585`), `editorCommonEvent.ts:61-118` |
| single **click** on a link in `ir` | opens the link in a new window (`link.isOpen` default true) -- F3 | ir | `ir/index.ts:182-189` |

---

## 3. MAP B -- toolbar items and their hotkeys

vditor's own item table (name + hotkey) is `util/Options.ts:190-429`. This app's bars: desktop `src/features/editor/editorToolbar.ts:21-66` (its own `save`, `sponsor` / "List Attachments" and `transfer-to-assistant` entries -- `editorToolbarEntries.ts:53-92`, all `hotkey: ''` -- plus `upload`, then the vditor set inline, then one `more` group `:56-64`; under a 460 px box a narrow variant at `:112-162` folds the rest into two `more` groups); mobile `:174-219` (the same four buttons, then the vditor set split over three `more` groups). `info` is on **neither** bar -- dropped 5 Nov 2026, reason at `editorToolbar.ts:58-62` (ASK 56).

| Keys | Item | What it inserts or does | Prefix / suffix |
|---|---|---|---|
| `Ctrl+E` | emoji | opens the emoji panel (8 default, `Options.ts:32-39`) -- F11 | -- |
| `Ctrl+H` | headings | H1..H6 sub-menu | -- |
| `Ctrl+B` | bold | `**` around the selection | `**` `**` |
| `Ctrl+I` | italic | `*` around the selection | `*` `*` |
| `Ctrl+D` | strike | `~~` around the selection | `~~` `~~` |
| `Ctrl+K` | link | `[text](https://)`, caret placed for the URL | `[` `](https://)` |
| `Ctrl+L` | list | bullet prefix on the line(s) | `* ` |
| `Ctrl+O` | ordered-list | ordered prefix on the line(s) | `1. ` |
| `Ctrl+J` | check | task item prefix | `* [ ] ` |
| `Ctrl+Shift+I` | outdent | lift a list item | -- |
| `Ctrl+Shift+O` | indent | nest a list item | -- |
| `Ctrl+;` | quote | blockquote prefix on the line(s) | `> ` |
| `Ctrl+Shift+H` | line | thematic break | `***` |
| `Ctrl+U` | code | fenced block (in wysiwyg, an editable block) | 3 backticks, newline + 3 backticks |
| `Ctrl+G` | inline-code | inline code span | 1 backtick, 1 backtick |
| `Ctrl+Shift+B` | insert-before | empty block before the current block | -- |
| `Ctrl+Shift+E` | insert-after | empty block after the current block | -- |
| `Ctrl+M` | table | see `docs/VDITOR-TABLES.md` section 2 | pipe template |
| `Ctrl+Z` | undo | 50-deep stack per mode (`undo/index.ts:19`), written on an 800 ms debounce (`Options.ts:129`) | -- |
| `Ctrl+Y` | redo | same stack, other side (`undo/index.ts:47`, `:209`) | -- |
| `Ctrl+'` | fullscreen | adds `vditor--fullscreen`; writes `document.body.style.overflow = "hidden"` (`toolbar/Fullscreen.ts:40`) and `""` back on exit (`:19`); z-index default 90 (`Options.ts:25-27`); **0 Escape binding** -- the same key toggles back. F8 | -- |
| `Ctrl+P` | both | editor + preview side by side (`toolbar/Both.ts`) | -- |

**Items with 0 hotkey** (`Options.ts:191-195` export, `:377-381` edit-mode, `:388-428` the rest) -- all on this app's bars, most inside `more`: `preview` (preview only), `edit-mode` (wysiwyg / ir / sv picker, `toolbar/EditMode.ts:58`, `:88`, `:118`), `outline` (the panel; `outline.enable` default false, `Options.ts:48-51`), `export` (Markdown / PDF / HTML download, `toolbar/Export.ts:14-16`), `content-theme` and `code-theme` pickers (`Options.ts:402`, `:408`), `devtools` (a lute parse-timing chart, `devtools/index.ts:33`), `help` (4 external links, `toolbar/Help.ts:13-16`), `upload` (the app owns the endpoint), `record` (an **audio** recorder, `toolbar/Record.ts:22`, which sets the editor `contenteditable="false"` while it runs, `:40` -- F10), and `info`, which this app dropped from both bars.

**What the browser would otherwise have done** (Chrome's well-known bindings, not re-measured, (R)): `Ctrl+D` bookmark, `Ctrl+H` history, `Ctrl+I` inspect, `Ctrl+J` downloads, `Ctrl+K` search engine, `Ctrl+L` address bar, `Ctrl+O` open file, `Ctrl+P` print, `Ctrl+U` view source, `Ctrl+Shift+I` devtools, `Ctrl+Shift+B` bookmark bar. vditor takes every one of them inside the editor (`preventDefault()` at `editorCommonEvent.ts:238`). Print from the editor is already spoken for: `Ctrl+P` is `both`.

---

## 4. THE FEATURES THE MAPS DO NOT COVER

- **Modes.** `ir` is this app's mode -- 0 `mode:` is spelled at the mount (`editorBuild.ts:98-136`), so vditor's default answers (`Options.ts:47`). `wysiwyg` and `sv` are reachable through `edit-mode` or `Ctrl+Alt+7/8/9`. `sv` is a plain `<textarea>`: no hover toolbars, no rendered blocks, no hint panel (`hint/index.ts:25-29`).
- **Headings, list items, hover toolbars.** The heading keys are in both maps (`Ctrl+Alt+1..6`, the `headings` menu, `Ctrl+=` / `Ctrl+-`). The outline block (`vditor-toc`) has its own hover toolbar -- up / down / remove (`wysiwyg/highlightToolbarWYSIWYG.ts:196-201`) -- and every list item carries one with the same three actions (`:218-224`).
- **Links.** In wysiwyg the caret in a link opens a 3-field hover toolbar (text / href / title, `wysiwyg/highlightToolbarWYSIWYG.ts:1039-1125`, `genAPopover`); `Tab` walks it, `Alt+Enter` leaves. In `ir` the markdown markers stay hidden until the caret enters -- and a click opens a tab (F3).
- **Upload, files, attachments.** Runs from the `upload` button, from drag-and-drop onto the editor (`editorCommonEvent.ts:61-118`) and from pasting image files (`util/fixBrowserBehavior.ts:1391`, files branch `:1574-1585`, `uploadFiles` called at `:1576`). This app spells `url` `fieldName` `multiple` `max` (1 GB, `UPLOAD_MAX_BYTES`) `accept` `success` `error` at `editorBuild.ts:117-125`, and the returned markdown goes in through `insertValue` (`src/features/attachments/useAttachments.ts:212`, `:214`). vditor's own defaults are `max` 10 MB (`Options.ts:135`) and `fieldName: "file[]"` (`:132`).
- **Hint and emoji.** The `:` trigger is pushed at `hint/index.ts:22`; a picked entry is re-parsed as markdown (`hint/index.ts:181-187`, `hint.parse` default true, `Options.ts:43`). `hint.extend` (default empty, `:42`) is the hook for custom triggers -- this app spells none.
- **Rendered blocks.** Code highlight and math through `preview.hljs` / `preview.math` (`Options.ts:56`, `:58`); the media code languages -- abc, plantuml, mermaid, flowchart, echarts, mindmap, graphviz, wavedrom, math, markmap, smiles -- are listed at `src/ts/constants.ts:45-50` and rendered from `dist/js/*` when `preview.render.media.enable` is true (`Options.ts:62-66`, default true): this app mirrors those assets under `public/vditor` and points `cdn: '/vditor'` at the mirror (`editorBuild.ts:105`). `preview { actions, delay 1000 ms, maxWidth 800, mode 'both', render.media.enable true }` -- defaults at `Options.ts:53-67`.
- **Undo / redo.** 50 entries per mode (`undo/index.ts:19`), `undoDelay` 800 ms (`Options.ts:129`), `clearStack()` public (`src/index.ts:394`). vditor's own fallback branch (section 1 step 6) never runs here.
- **i18n.** vditor accepts 12 languages or it throws (`src/index.ts:77`); `vditorLang()` maps this app's locale onto that list (`editorBuild.ts:108`) and the language file comes from the local mirror. Tooltips print the Windows spelling through `updateHotkeyTip` (`util/compatibility.ts:39-58`) -- that is where `Ctrl+Shift+_` style labels come from.
- **Public API.** 34 public methods, `src/index.ts:107-478` (`grep -cE "^    public " src/index.ts`). Measured this stop, this app calls **5** of them at 26 sites: `getValue` 8, `insertValue` 6, `destroy` 8, `setTheme` 2, `setValue` 2 (`grep -rhoE "vditorInstance(\.value)?\??\.[a-zA-Z]+\(" src/ | sort | uniq -c`).

---

## 5. ISSUES FOUND (outside tables). 0 applied.

- **F1. In `sv`, `Tab` writes the word "undefined". (S, high -- split view only)** `sv/processKeydown.ts:30` calls `setRangeText(vditor.options.tab, ...)`, and `options.tab` has **0 default anywhere**: `grep -n "\btab\b" src/index.ts src/ts/util/Options.ts` answers 0 hits; the only mention is the type at `dist/types/index.d.ts:797`. A textarea coerces the missing value to `"undefined"`. `ir` and `wysiwyg` both guard with `if (vditor.options.tab && ...)` (`util/fixBrowserBehavior.ts:642`, `:1080`); `sv` does not. Reachable the moment anyone presses `edit-mode` -> split view or `Ctrl+Alt+9`. Cheapest exit: one app-side line, `tab: '\t'`. Not a patch.
- **F2. AltGr on a European layout can fire a heading or a mode switch. (S, medium, (R))** vditor matches on `isCtrl(event) && event.altKey` (`editorCommonEvent.ts:187`, `:206`) and AltGr reports **both**. This app guards its own hotkeys against exactly that (`useShortcuts.ts:63-65`), which leaves an AltGr compose press to vditor: there `Ctrl+Alt+Digit1..9` means "make this H1..H6" or "change edit mode". A stray `AltGr+9` in `ir` flips the editor to split view with no visible warning -- `edit-mode` prints no hotkey (F9). The app's own locale set (`vditorLang()`) includes French, Spanish and Portuguese, where AltGr is ordinary.
- **F3. A single click on a link in `ir` opens a new tab. (S, medium, (R))** `ir/index.ts:182-189`: unless the link is already caret-expanded, the click runs `window.open(...)` (`:186`). `link.isOpen` default true (`Options.ts:68-70`); this app spells neither `link.isOpen` nor `link.click`. A click meant to place a caret can open a browser tab.
- **F4. `Ctrl+Shift+;` works only inside a blockquote, and only with nothing selected. (S, medium, (R))** The "wrap this block in a quote" branch sits inside `fixBlockquote` (`util/fixBrowserBehavior.ts:1126`), whose whole body is guarded by `if (blockquoteElement && range.toString() === "")` (`:1129`, closed at `:1210`); the branch itself is `:1187-1196` and it wraps the closest block in a **second** `blockquote` (`:1191`). `fixBlockquote` is called on every key in both modes (`wysiwyg/processKeydown.ts:164`, `ir/processKeydown.ts:83`), so outside a quote -- or with a selection -- the key reaches only the toolbar lookup, which needs the unshifted `Ctrl+;` form (`util/hotKey.ts:36-45`).
- **F5. `Ctrl+Shift+X` is eaten in wysiwyg even when nothing is removable. (S, low)** `wysiwyg/processKeydown.ts:400-410` preventDefaults and claims the key on the match alone, unlike its up / down neighbours at `:265-283` which act only when the button exists. It is also called from 13 hover-toolbar input handlers (`wysiwyg/highlightToolbarWYSIWYG.ts:500` through `:1183` -- measured: `grep -c "removeBlockElement(vditor"` answers 13).
- **F6. vditor's localStorage cache is ON here and can outrank the note text at mount. (S, high -- a ruling for the owner)** `cache.enable` default true (`Options.ts:9-11`); this app never spells `cache`. vditor assigns the key from the container id -- `vditor<containerId>` (`src/index.ts:53-64`), which for this app is **`vditor`** and **`vditorMobile`** (`vditorConfig.ts:11` `EDITOR_CONTAINER_IDS`, both containers mounted). The note text is written to `localStorage` on every render debounce (`ir/process.ts:64-65`, `wysiwyg/afterRenderEvent.ts:28-29`, `sv/process.ts:30-31`), and at mount the stored value wins over `options.value` (`ui/initUI.ts:173-182`). This app then overwrites it with `setValue` on a row load (`useMarkdownEditor.ts:131`, `:148`), so the visible damage is the window between mount and row load -- but the baseline snapshotted in `after()` (`editorBuild.ts:129-130`) is taken from whatever the editor holds at that moment, and **0 call of `clearCache` / `disabledCache` / `enableCache` exists in `src/`** (measured: `grep -rn` answers 0 hits). Consequences: the last edited note text survives a logout, a browser hand-over, or another account on the same profile; and a first paint can show the previous note's text. Three cheap exits: `cache: { enable: false }` at `editorBuild.ts:105`, `clearCache()` on row switch, or `disabledCache()` for a read-only row. 0 applied -- the ruling is the owner's.
- **F7. `Escape` is swallowed inside the editor with no effect. (S, medium, (R))** `editorCommonEvent.ts:176-184` preventDefaults every Escape while the editor has focus: it hides the hint panel if open, else calls `options.esc`, which this app does not set. "Escape closes what is open" is therefore unavailable **from inside the editor**; it depends on whatever the app bound higher up (`stopPropagation` is not called here). This app's own dialog / Escape wiring was not read.
- **F8. Fullscreen writes `document.body` overflow and writes it back empty. (S, low)** `toolbar/Fullscreen.ts:40` on entering, `:19` on leaving -- an inline `body` style this app never wrote, cleared to `""` on a key it did not write either. Caution for any overflow / scroller work in this chain; no claim is made that it breaks anything today (R). The scroller plan that read this closed with P8: `docs/P8-PLAN.md` left the tree at `44d3614` and reads whole at `git show 44d3614^:docs/P8-PLAN.md` (`docs/README.md` section 4).
- **F9. `Ctrl+Alt+7/8/9` is undiscoverable. (S, low)** `edit-mode` carries **no hotkey** in vditor's defaults (`Options.ts:377-381`), so the only mode-switch keys are the Ctrl+Alt digits and the only clue is that a mode picker exists on the bar. Same accident as F2, seen from the other side.
- **F10. `record` on both bars is an audio recorder that switches the editor off. (S, low)** `toolbar/Record.ts:22` asks for a microphone (`getUserMedia({audio: true})`) and `:40` sets `contenteditable="false"` while it runs. Nothing in `vditorConfig.ts` explains the button or handles the resulting media; a refused permission lands in vditor's own error path, not in this app's messages.
- **F11. `Ctrl+E` is emoji, not export. (S, low -- naming trap)** `export` has **no hotkey** (`Options.ts:191-195`); `Ctrl+E` belongs to `emoji` (`:197`). A reader expecting export finds the emoji panel, and export sits one click deeper inside `more`.
- **F12. `info` is gone from both bars and `help` points only outside. (S, low)** The app removed vditor's Info dialog (`editorToolbar.ts:58-62`) and kept `help` (`:63`, `:215`), whose whole content is 4 external links (`toolbar/Help.ts:13-16`). With vditor shipping 0 shortcut documentation, this app has **no in-app page** listing any of the keys in this file. That gap is what these two files fill.

---

## 6. WHAT THIS APP SPELLS, AND WHAT IT LEAVES AT THE DEFAULT

**Spelled** at `editorBuild.ts:98-136`: `cdn` (local mirror, `:105`), `height: 'auto'` (`:106`), `lang` (`:108`), `theme` (`:114`), `toolbarConfig { hide: false, pin: true }` (`:115`), `toolbar` (`:116`), `upload { url, fieldName, multiple, max, accept, success, error }` (`:117-125`), `after()` (`:126-135`), plus `value` at build time (`:99`) and `setValue` on a row load (`useMarkdownEditor.ts:131`, `:148`).

**Left at vditor's default, therefore active:** `mode: 'ir'` (`Options.ts:47`), `cache.enable: true` (F6), `lang` fallback `zh_CN` (`:46`, overridden here), `icon: 'ant'` (`:45`), `outline.enable: false` (`:48-51`), `comment.enable: false` (`:16-18`), `counter.enable: false` (`:19-22`), `resize.enable: false` (`:74-77`), `typewriterMode: false` (`:128`), `undoDelay: 800` (`:129`), `preview { mode: 'both', delay: 1000, maxWidth: 800, render.media.enable: true }` (`:53-67`), `link.isOpen: true` (F3), `image.isPreview: true` (`:71-73`), `hint { delay: 200, extend: [], parse: true }` (`:29-43`), `tab` **unset** (F1), and `esc` / `ctrlEnter` / `input` / `select` / `keydown` **unset** (section 1).

---

## 7. WHAT IS NOT HERE

- 0 fix, 0 patch, 0 option added, 0 config line. F1 and F6 each have a one-line app-side answer; both are the owner's rulings, not this hand's.
- 0 live measurement: 0 browser, 0 keystroke, 0 note opened. Every (R) row still owes a live reading if the owner wants one. 0 BiDi act was taken.
- Not read, therefore not documented: `src/ts/preview/index.ts` past the options, `src/ts/export/index.ts` (what each format actually carries), the `src/ts/markdown/*` renderers one by one, `src/ts/outline/index.ts` click behaviour, `src/ts/ir/expandMarker.ts` marker rules, the three `dist/js` bundles, and this app's own Escape / dialog wiring.

---

## 8. THE OWNER'S RULING ON F1. 22 Nov 2026 23:2x. 0 change.

**The owner's word, verbatim:** "We don't address any bug in vditor, it is a different outside project, write notes of your finding in the appropriate document and just close it."

**What it decides.** `F1` is **CLOSED**, by his pen alone, with **0** line of `src/` written, **0** option added, **0** gate run, **0** code commit. The note itself stands as committed in section 5 (`:121`), untouched; its proof was re-taken at this stop against the installed package: `sv/processKeydown.ts:30` is unguarded; `Options.ts` carries 0 `tab` default (`grep -n "\btab\b" src/index.ts src/ts/util/Options.ts` answers **0** hits); the only spelling in the package is the type, `dist/types/index.d.ts:797` -- `tab?: string;`; and this app spells 0 `tab` anywhere (`grep -n "tab" src/features/editor/vditorConfig.ts` answers **2** hits, both the word `table`, `:110` and `:155`; `grep -n "tab:" src/features/editor/useMarkdownEditor.ts` answers **0**).

**The frame this ruling puts on both vditor files.** `vditor` is an outside project, so 0 of its bugs is this app's to fix and 0 patch path is owed to any of them (`patches/` does not exist in the tree). Every `F` row of this file and every `T` row of `docs/VDITOR-TABLES.md` is a **note** with its `file:line` proof -- a record of what the installed editor does, never a work item for this hand. Section 5's heading "0 applied" and section 7's "0 fix, 0 patch, 0 option added, 0 config line" now carry his word behind them; F1's one-line candidacy, named in `:121` and in the `tab` **unset** entry of section 6 (`:140`), is withdrawn by this ruling and stands no more.

**0 closure is claimed here for any other row.** Only the owner closes a row. `F2`-`F12` and `T1`-`T9` stand open as notes unless his word closes them; `F6` is named beside them and its question -- what this app asks of its own options, not a fault to mend in vditor -- is still his ruling to give.

---

## 9. THE OWNER'S RULING ON F6. 22 Nov 2026 23:2x. 0 change.

**The exchange.** This hand put `F6` as a priced question -- turn vditor's hidden copy of the editor text off (2 lines: `cache: { enable: false }` in the options block at `src/features/editor/useMarkdownEditor.ts:150-193` and the same in `src/features/history/useHistoryPreview.ts:147-180`), or leave it, with `bash scripts/gate.sh` owed beside either half-edit. **The owner's word, verbatim: "Yes leave it."** `F6` is **CLOSED** by that word, its pen his alone: **0** line of `src/` written, **0** option added, **0** gate run owed and **0** taken, **0** Playwright run, **0** browser act. What his ruling keeps and what it accepts, in the plain terms the ask used: the browser keeps the copy, so the text last typed survives a logout for anyone on the same profile and a History dialog can paint the version last seen before its own load; in exchange vditor's free reload protection -- text typed mid-way comes back -- stands untouched.

**Two measurements that ruling re-took, recorded as findings, 0 chased.**
- **The key names, and a third key.** The cache key is `"vditor" + containerId` (`src/index.ts:53-64`), so the names are `vditorvditor` and `vditorvditorMobile` -- as `e2e/helpers/scratch.ts:63` spells them, not as `F6` (`:126`) reads them. And there is a **third** key neither file names: `vditorvditorHistory`, from the History dialog's own instance mounted at `src/features/history/useHistoryPreview.ts:147` into `HISTORY_CONTAINER_ID = 'vditorHistory'` (`:36`). **3** instances are mounted today; `useHistoryPreview.ts` carries **0** `destroy()` call (the 2 in `src/`, tests excluded, are `useMarkdownEditor.ts:215` and `:243`), so nothing clears that key except this harness's own init script (`e2e/helpers/scratch.ts:191`, `page.addInitScript`) -- and `scratch.ts:76` still counts **two** cache names.
- **"Read-only" is narrower than it reads.** `disabled()` (`src/index.ts:163-175`) closes typing, not the cache: `setValue` (`src/index.ts:346-373`) lands in the same render path that writes (`ir/process.ts:64-65`, `wysiwyg/afterRenderEvent.ts:27-28`, `sv/process.ts:30-31`), so every history pick (`useHistoryPreview.ts:133`) stores that version's markdown in `localStorage` even behind a locked preview. 0 claim is made here that this was observed live -- it is read off the shipped source, and the live reading is still the owner's to take or not.
