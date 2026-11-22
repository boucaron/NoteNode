# Vditor -- tables: features, shortcuts, issues

Written 15 Nov 2026 23:2x at the owner's word, verbatim: "Ok do it". Rewritten minimal 22 Nov 2026 23:2x at his word, verbatim: "ok continue" -- the next item named in `docs/STATE.md` section 5, same treatment as `docs/VDITOR-FEATURES.md` at `765d0e3` and `docs/SECRETS.md` at `611a421`. The 143-line / 17,735 B version this replaces reads whole at `git show 611a421:docs/VDITOR-TABLES.md` and returns with `git checkout 611a421 -- docs/VDITOR-TABLES.md`.

**Source.** `frontend/notenode-app/node_modules/vditor`, **vditor 4.0.1** (`package.json:3`), read out of the TypeScript in `src/` and measured against the shipped parser `dist/js/lute/lute.min.js` -- 0 minified-bundle reading of behaviour. A bare `file.ts:line` points inside that package. `node_modules` is untracked, so every line number belongs to 4.0.1 as it stands today: re-take them at the next bump (G40), inherit 0.

**Nothing here comes from vditor's own documentation**, because it ships almost none: 1 `README.md` (699 lines, Chinese, re-counted), 0 `docs/`, 0 CHANGELOG, and its two `table` mentions are the toolbar name list at `README.md:233` and GFM syntax at `:101` -- 0 shortcut. The only in-app route to any of these keys is the Help dialog's external link (`toolbar/Help.ts:13`, `:16`, the same URL as `README.md:668`), and this app carries `help` on both bars (`src/features/editor/vditorConfig.ts:124`, `:172`).

**Labels.** **(S)** read off the shipped source. **(M)** measured with a Node probe against `lute.min.js` -- re-run at this stop (22 Nov 2026 23:2x) with `/c/msys64/tmp/vd_table_probe_recheck.mjs` + `recheck2` + `recheck3` + `recheck4`, outside the repository, untracked. The two 15 Nov probes, `/c/msys64/tmp/vd_table_probe.mjs` and `vd_table_probe2.mjs`, are **gone from disk** ("No such file or directory", measured). **(R)** reachable in principle, not observed in a live editor: 0 window opened, 0 keystroke typed, 0 BiDi connection in either pass.

**Non-table keys, features and issues are not here** -- they are in `docs/VDITOR-FEATURES.md`.

---

## 1. THE SHAPE OF TABLES IN THIS APP

1. **Mode.** `src/features/editor/useMarkdownEditor.ts:150-194` spells 0 `mode`, so vditor's default answers: **`ir`** (`util/Options.ts:47`). Both bars carry `edit-mode` (`vditorConfig.ts:116`, `:164`) and `Ctrl+Alt+7/8/9` switches modes (`util/editorCommonEvent.ts:206-215`), so `wysiwyg` and `sv` are one click or one keystroke away.
2. **The surface.** A table is a real HTML `<table data-block="0" data-type="table">` with `<th>` / `<td>` cells in **both** `ir` and `wysiwyg` (measured (M) today). The pipes are invisible while editing; `lute` writes them back on save.
3. **The button is on both bars** (`vditorConfig.ts:110` desktop, `:155` mobile) and inherits vditor's default item (`util/Options.ts:339-346`, merged by `mergeToolbar` at `:189` with its merge loop at `:430-452`): hotkey `Cmd+M`, prefix `| col1` + suffix ` | col2 | col3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |` (`:342-344`) -- a 3x3.
4. **Style** (`src/assets/less/_reset.less:207-236`): `table { overflow:auto; display:block; width:100% }` at `:211`, `:213`, `:215`, and `td, th { word-break:normal; white-space:nowrap }` at `:226-227`. A table wider than its column scrolls **horizontally inside** `pre.vditor-reset`.
5. **Where the keys live:** all of rows 3-20 below run through `fixTable()` (`util/fixBrowserBehavior.ts:835-1067`), called from `ir/processKeydown.ts:146` and `wysiwyg/processKeydown.ts:119-120` -- so they work in **ir and wysiwyg, not `sv`** (a plain `<textarea>`).

---

## 2. TABLE SHORTCUTS, IN FULL

Windows spelling throughout. vditor's source spells every hotkey with the Mac glyphs (Cmd, and Shift+Cmd) and `isCtrl` (`util/compatibility.ts:27-33`) maps them onto `Ctrl` off a Mac; the shifted `=` and `-` are remapped to `+` / `_` off a Mac (`util/hotKey.ts:42-47`) -- that is why the row 17 and row 19 keys read as the plus key and the underscore key here.

| # | Action | Keys (Windows) | Modes | Source |
|---|---|---|---|---|
| 1 | Insert a 3x3 table | `Ctrl+M` | ir, wysiwyg, sv | `Options.ts:339-346`; `ir/process.ts:198-232`; `wysiwyg/toolbarEvent.ts:238-244`; `sv/process.ts:88` |
| 2 | Turn selected text into a table -- first line becomes the header, split on comma or tab | select, then `Ctrl+M` | **wysiwyg only** | `wysiwyg/toolbarEvent.ts:250-277` (S) |
| 3 | Auto-complete: type one pipe-delimited header line, press Enter -- vditor writes the delimiter line plus one empty data row and drops the caret into it | `Enter` | ir, wysiwyg | `fixBrowserBehavior.ts:666-676` (S) |
| 4 | New line **inside** a cell (saved as `<br />`) | `Enter`, also `Shift+Enter` | ir, wysiwyg | `:841-855` (S) |
| 5 | Caret to the next cell, wrapping to the next row, header into body | `Tab` | ir, wysiwyg | `:857-885` (S) |
| 6 | Caret to the previous cell | `Shift+Tab` | ir, wysiwyg | `:858-862` -> `goPreviousCell` `:124-141` (S) |
| 7 | Caret to the cell above, same column | `ArrowUp` | ir, wysiwyg | `:886-915` (S) |
| 8 | Caret to the cell below, same column | `ArrowDown` | ir, wysiwyg | `:917-947` (S) |
| 9 | Jump out **above** the table from a header cell, or create an empty block if there is nothing above | `ArrowUp` on a `th` | ir, wysiwyg | `:887-895` (S) |
| 10 | Jump out **below** the table from the last row, or create an empty block if there is nothing after | `ArrowDown` on the last `td` | ir, wysiwyg | `:918-926` (S) |
| 11 | Insert an empty paragraph **before** the table, caret at the start of the first cell | `ArrowLeft` or `Backspace` | **ir only** | `ir/processKeydown.ts:132-145` -> `insertBeforeBlock` `:169-191` (S) |
| 12 | Caret to the previous cell (caret at position 0, nothing selected) | `Backspace` | ir, wysiwyg | `:959-974` (S) |
| 13 | Delete the whole table (Backspace on the first cell of an all-empty table) | `Backspace` | ir, wysiwyg | `:962-967` (S) |
| 14 | Insert 1 row **above** | `Ctrl+Shift+F` | ir, wysiwyg | `:976-980` -> `insertRowAbove` `:748-768` (S) |
| 15 | Insert 1 row **below** | `Ctrl+=` | ir, wysiwyg | `:983-987` -> `insertRow` `:734-746` (S) |
| 16 | Insert 1 column **left** | `Ctrl+Shift+G` | ir, wysiwyg | `:990-994` -> `insertColumn` `:772-786` (S) |
| 17 | Insert 1 column **right** | `Ctrl+Shift+=` (the plus key) | ir, wysiwyg | `:997-1001` (S) |
| 18 | Delete the current **row** | `Ctrl+-` | ir, wysiwyg | `:1004-1008` -> `deleteRow` `:789-808` (S) |
| 19 | Delete the current **column** | `Ctrl+Shift+-` (the underscore key) | ir, wysiwyg | `:1011-1015` -> `deleteColumn` `:810-828` (S) |
| 20 | Align the whole column left / center / right | `Ctrl+Shift+L` / `C` / `R` | ir, wysiwyg | `:1018-1063` -> `setTableAlign` `:439-456` (S) |
| 21 | Move the table block up / down among the blocks | `Ctrl+Shift+U` / `D` | **wysiwyg only** | `wysiwyg/processKeydown.ts:265-283` -> `genUp` `:932-957`, `genDown` `:958-985` (S) |
| 22 | Delete the table block | `Ctrl+Shift+X` | **wysiwyg only** | `wysiwyg/processKeydown.ts:400-410` (`removeBlockElement`) -> `genClose` `:986-1010` (S) |
| 23 | Resize by typing a row count and a column count (the two number fields; `Tab` jumps between them) | mouse + `Tab` | **wysiwyg only** | `wysiwyg/highlightToolbarWYSIWYG.ts:486-541`, `updateTable` `:232-289` (S) |
| 24 | Focus the "rows" number field from the keyboard | `Alt+Enter` | **wysiwyg only** | `fixBrowserBehavior.ts:949-953` (S) |
| 25 | Merge a paragraph sitting directly **below** a table into that table's last cell instead of deleting the table | `Backspace` at position 0 of the paragraph | ir, wysiwyg | `:1343-1355` (S, vditor issue 243) |
| 26 | Step into a table from the paragraph above (to the last row) or below (to the first cell) | `ArrowUp` / `ArrowDown` | **Firefox only** | `fixFirefoxArrowUpTable` `:1371-1384` (S) |

The same rows x columns are reachable by mouse: the table's hover toolbar carries align left/center/right, insert row above/below, insert column left/right, delete row, delete column, block up/down/trashcan and the two number fields -- `wysiwyg/highlightToolbarWYSIWYG.ts:227-557`. **It is built in wysiwyg only**; `ir` builds no table popover -- it only greys items out (`ir/highlightToolbarIR.ts:90-94`).

---

## 3. TABLE BEHAVIOURS THAT ARE NOT SHORTCUTS

1. **Auto-complete needs both pipes.** A line is turned into a table on `Enter` only when it starts AND ends with a pipe and splits into more than 3 parts (`fixBrowserBehavior.ts:669`, `startsWith("|") && endsWith("|") && pTextList.length > 3`) -- and the test strips the backslash-pipe pair out of the line first (`:667`). The pipe-free form (`a | b` + `--- | ---`) is accepted only later, by `lute`, at save (measured (M)).
2. **The insert template is markdown in `ir` and `sv`** (`Options.ts:342-344`) **and HTML in `wysiwyg`** (`wysiwyg/toolbarEvent.ts:239-244`).
3. **New rows keep the alignment of the row they follow** -- `insertRow` reads each cell's `align` (`:734-746`), `insertRowAbove` the same (`:748-756`). **New columns do not**: they arrive as an empty `th` / `td` with 0 `align` (`:772-786`).
4. **The `table` button and its hotkey are refused while the caret is already in a table or a code block**: greyed in both modes (`ir/highlightToolbarIR.ts:90-94`, `wysiwyg/highlightToolbarWYSIWYG.ts:191-192`) and the click listener returns before the action (`toolbar/MenuItem.ts:40-42`). A nested table is impossible in both directions.
5. **`Tab` and `Shift+Tab` are swallowed inside a cell even with no neighbour cell** -- both branches return `true` (`:862`, `:882`). `Tab` can never escape a table and never inserts a tab character there.
6. **`Enter` never creates a row** -- inside a cell it is always a `<br>` (`:841`). Row work needs the `Ctrl` keys.
7. **Saving rewrites the shape.** `lute` pads every column to its widest cell and rewrites the delimiter row, so the saved markdown is not what was typed (measured (M) today: `| a | b |` + `| --- | --- |` + `| x<br />y | z |` came back as `| a        | b |\n| -------- | - |\n| x<br />y | z |`).

---

## 4. WHAT THE SAVED MARKDOWN DOES (all rows measured (M) at this stop)

Through `lute.min.js` in Node: `Md2VditorIRDOM` (open) and `VditorIRDOM2Md` (save).

| Open a markdown row like | The editor DOM | Save it back as | Reading |
|---|---|---|---|
| `:---` / `:-:` / `---:` in the delimiter row | `align="left"` / `center` / `right` on **every** cell of that column | `:-` / `:-:` / `-:` | alignment round-trips, the delimiter shape changes |
| a cell holding `<br>` | `<td>x<br />y</td>` | `x<br />y`, and the column is padded to it | HTML stays inside the markdown |
| a cell whose text holds a pipe **escaped with a backslash** | one cell, the backslash wrapped in a `vditor-ir__marker` span | the same escape, written back | **correct**, re-opened as the same single cell (header cell or body cell) |
| a body cell holding a pipe typed with **0 backslash** (the text `x` pipe `y` in one cell) | two cells | written out **unescaped** | **data shift, and worse than the 15 Nov record**: on re-open the row reads as `x`, `y` and the row's last cell is **gone** -- see T3 |
| a header cell holding a pipe typed with **0 backslash** | -- | written out unescaped | **the block stops being a table at all**: re-open answers a `<p>`, 0 cells (measured today) |
| a body row with **more** cells than the header | truncated to the header width | the truncated row | **data loss**, see T1 |
| a body row with **fewer** cells than the header | padded with a cell holding a single space | `| 1 |   |` | harmless |
| a header-only table (0 body row) | `<thead>` and **0 `<tbody>`** | the same 2-column header, 0 body row | feeds T2 |
| a table with two `<tbody>` sections | merged | one body, both rows kept | harmless |
| a body row carrying a **raw newline** | **split into two rows** | two rows | **shape changes silently**, see T4 |
| all-blank cells | the skeleton kept, each cell holding a space | `|  |  |` | harmless |

---

## 5. ISSUES FOUND (T1-T9). 0 fixed here.

- **T1. A ragged body row loses its cells on open. (M, high)** Measured today: `| a | b |` + `| 1 | 2 | 3 |` came back as a 2-column table and saving wrote 2 cells out. Reach: any hand-written or imported note whose rows disagree with its header. The extra text is gone the moment the note is opened in `ir`/`wysiwyg` and re-saved.
- **T2. `Ctrl+Shift+F` on a header cell of a body-less table throws. (S, medium; the DOM shape measured (M))** `insertRowAbove` takes the `th` branch (`fixBrowserBehavior.ts:757-765`) and its `cellElement.parentElement.parentElement.nextElementSibling.insertAdjacentHTML(...)` at `:762` lands on `null` when the table has no `<tbody>`. Measured today: a header-only table produces **0 `<tbody>`** (section 4), and the popover's rows field set to 1 removes it too (`wysiwyg/highlightToolbarWYSIWYG.ts:281-284`). Expected: a console TypeError, the key swallowed, 0 row added. (R) -- 0 keystroke typed.
- **T3. A pipe typed into a cell with 0 backslash is written back unescaped. (M, medium -- measured sharper than the 15 Nov record)** Escaping is honoured on read and ignored on write. A **body** cell: the saved line re-opens shifted, the cell splits, and the row's last cell is dropped. A **header** cell: the saved line no longer parses as a table at all -- it re-opens as a paragraph. The safe form is a backslash before the pipe, and 0 code path and 0 warning in the editor says so.
- **T4. A raw newline inside a row becomes two rows on open. (M, medium)** Measured today: `| x | y` continued onto the next line came back as two rows, the first padded. Reach: pasting a wrapped table from a mail client or another editor, or a note written elsewhere.
- **T5. The header row cannot be deleted by any key or button. (S, medium)** `deleteRow` acts only when the caret cell is a `td` (`:790`), while the hotkey branch at `:1004` matches, preventDefaults and returns `true` regardless. So `Ctrl+-` on a `th` is swallowed, and the popover's delete-row button (same function) does nothing. Removing a header means removing the table.
- **T6. Alignment can pick the wrong column, or throw, on a ragged table. (S, medium)** `setTableAlign` counts columns from **row 0 only** (`:442`), searches the caret cell inside that bound, and if it never matches leaves `currentColumn = 0` -- so aligning a cell in a wide body row silently realigns column 0. It then writes `rows[k].cells[currentColumn]` for every row (`:454-456`): a row shorter than that index gives `undefined` and the call throws. Ragged tables are what the CSV/TSV-to-table path builds, one row per its own split (`wysiwyg/toolbarEvent.ts:250-277`). (R).
- **T7. `Ctrl+Shift+F` on a header cell demotes the old header to a data row. (S, low -- by design, but invisible)** `:761-764` rewrites the old `<th>` cells into `<td>`s moved into the body under a fresh empty `<thead>`. 0 warning that the header text became a body row. Beside it: the shared helper calls `setRangeByWbr(vditor.ir.element, range)` at `:765` -- hard-wired to the `ir` element although `wysiwyg` calls the same helper (S, worth a look if a wysiwyg caret bug is ever chased). (R)
- **T8. `Ctrl+Shift+X` is swallowed in wysiwyg even when nothing is removable. (S, low)** `removeBlockElement` (`wysiwyg/processKeydown.ts:400-410`) preventDefaults and returns `true` on the key match whether or not a `[data-type="remove"]` button exists -- unlike its up/down neighbours at `:265-283`, which act only when the button exists. It is called from **13** hover-toolbar handlers (`wysiwyg/highlightToolbarWYSIWYG.ts:500` through `:1183`, counted at this stop), so typing it inside the rows / columns fields is eaten too.
- **T9. 0 visible affordance for any of these keys in this app's default mode. (S, medium -- discoverability, matching the owner's complaint)** The keys exist in code plus hover tooltips, the hover toolbar itself is wysiwyg-only, and vditor's shipped `README.md` names the `table` item (`:233`) but 0 of these keys. In `ir`, this app's mode, the only trace is a tooltip that is never drawn. That is why this file exists -- see also `docs/VDITOR-FEATURES.md` F12.

---

## 6. WHAT IS NOT HERE

- 0 fix, 0 patch, 0 ruling on whether T1-T9 should be patched, worked around in the app, or left alone. 0 patch path exists in the tree today: `ls patches` answers "No such file or directory".
- 0 live measurement: 0 window opened, 0 keystroke typed, so every (R) row still owes a live reading if the owner wants one. 0 BiDi act was taken.
- Both probes of 15 Nov are gone from `/c/msys64/tmp`, so this file's (M) rows rest on the four probes named above -- re-run them before trusting a row across a vditor bump.
