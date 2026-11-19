# Vditor -- tables: features, shortcuts, issues

Written 15 Nov 2026 23:2x at the owner's word, verbatim: **"Ok do it"** (the ask being: put the table reading into a vditor document).

Source read: `frontend/notenode-app/node_modules/vditor`, **vditor 4.0.1** (the package's own `package.json:3`), using the TypeScript the package ships in `src/` -- nothing here comes from a minified bundle. Every `file:line` below points inside that package.

Nothing in this file comes from vditor's own documentation, because vditor ships almost none: `node_modules/vditor` carries 1 `README.md` (699 lines, Chinese) and 0 `docs/` and 0 CHANGELOG, and `grep` answers **0** mentions of any table shortcut in it. The only in-app route to them is 1 external link inside vditor's Help dialog (`src/ts/toolbar/Help.ts:13-16`: the cheat-sheet row at `:13` points at `ld246.com/article/1583308420519`, the same URL the package's own `README.md:668` carries, and the keyboard-shortcuts row is `:16 -> ld246.com/article/1582778815353`), and this app does carry that `help` button on both bars (`src/features/editor/vditorConfig.ts:124`, `:172`).

---

## 0. HOW THIS WAS MEASURED, AND WHAT IT IS NOT

Three labels are used on purpose. Do not read them as one thing:

- **(S)** static reading of the shipped source, line by line.
- **(M)** measured -- a probe run in Node against the shipped markdown parser `dist/js/lute/lute.min.js`. The two probe files live OUTSIDE this repository, at `/c/msys64/tmp/vd_table_probe.mjs` and `/c/msys64/tmp/vd_table_probe2.mjs`.
- **(R)** reading-only, reachable in principle, **not** observed in a live editor.

**0 browser act** was run: no window opened, no note opened, 0 keystroke typed in the live editor, 0 BiDi connection. **0 line of code, 0 test, 0 config, 0 committed document** was changed to write this file. A `file:line` here is a pointer to vditor 4.0.1 as it sits in `node_modules` today, and `node_modules` is not tracked -- so at the next version bump these lines must be re-taken (G40), not inherited.

---

## 1. THE SHAPE OF TABLES IN THIS APP

Measured from the shipped source, re-taken at this stop:

1. **Mode.** `frontend/notenode-app/src/features/editor/useMarkdownEditor.ts:149-194` never spells `mode`, so vditor's default applies: **`ir`** (`src/ts/util/Options.ts:47`). Both bars offer `edit-mode` (`vditorConfig.ts:116`, `:164`), so `wysiwyg` and `sv` are one click away, and `Ctrl+Alt+7/8/9` switches modes (`src/ts/util/editorCommonEvent.ts:206`).
2. **Editing surface.** A table is a real HTML `<table>` in the editor in **both** `ir` and `wysiwyg`: the parser hands back `<table data-block="0" data-type="table">` with `<th>` / `<td>` cells (measured (M)). The pipes are **not** visible while editing -- they are written back only at save time by `lute`.
3. **The button exists in both bars** (`vditorConfig.ts:110` desktop, `:155` mobile) and inherits vditor's defaults by name (`Options.ts:189` `mergeToolbar`, whose merge loop runs at `:430-452`): hotkey `Ctrl+M`, insert text `col1 / col2 / col3` header, one delimiter line, two empty data rows (`Options.ts:339-346`).
4. **Style** (`src/assets/less/_reset.less:207-236`): `table { display:block; overflow:auto; width:100% }` and `td, th { white-space:nowrap; word-break:normal }`. A table wider than the column scrolls **horizontally inside** `pre.vditor-reset` -- the same chain `docs/P8-PLAN.md` sections 32-34 measured for the vertical scroller.

---

## 2. TABLE SHORTCUTS, IN FULL

Windows spelling first (this machine). "Source" is vditor's own Mac notation; `isCtrl` (`src/ts/util/compatibility.ts:24-37`) maps it to `Ctrl` off a Mac. All of these run through `fixTable()` (`src/ts/util/fixBrowserBehavior.ts:835-1067`), which is called from `src/ts/ir/processKeydown.ts:146` and `src/ts/wysiwyg/processKeydown.ts:119-120` -- so they work in **ir and wysiwyg, not sv** (sv is a plain textarea).

| # | Action | Keys (Windows) | Mac spelling in source | Modes | Source |
|---|---|---|---|---|---|
| 1 | Insert a 3x3 table | `Ctrl+M` | `Cmd+M` | ir, wysiwyg, sv | `Options.ts:339-346`; `ir/process.ts:198-232`; `wysiwyg/toolbarEvent.ts:238-244`; `sv/process.ts:88` |
| 2 | Turn selected text into a table: first line becomes the header, split on comma or tab | select lines, then `Ctrl+M` | `Cmd+M` | **wysiwyg only** | `wysiwyg/toolbarEvent.ts:250-277` (S) |
| 3 | Table auto-complete: type one pipe-delimited header line, press Enter, vditor writes the delimiter line plus one empty data row and drops the caret into it | `Enter` | `Enter` | ir, wysiwyg | `fixBrowserBehavior.ts:666-676` (S) |
| 4 | New line **inside** a cell (becomes `<br />` in the saved markdown) | `Enter`, also `Shift+Enter` | `Enter` | ir, wysiwyg | `fixBrowserBehavior.ts:841-855` (S) |
| 5 | Caret to the next cell, wrapping to the next row and header-into-body | `Tab` | `Tab` | ir, wysiwyg | `:857-885` (S) |
| 6 | Caret to the previous cell | `Shift+Tab` | `Shift+Tab` | ir, wysiwyg | `:857-863` -> `goPreviousCell` `:124-141` (S) |
| 7 | Caret to the cell above, same column | `ArrowUp` | `ArrowUp` | ir, wysiwyg | `:886-915` (S) |
| 8 | Caret to the cell below, same column | `ArrowDown` | `ArrowDown` | ir, wysiwyg | `:917-947` (S) |
| 9 | Jump out **above** the table (from a header cell) or create an empty block if there is nothing above | `ArrowUp` on a `th` | `ArrowUp` | ir, wysiwyg | `:887-895` (S) |
| 10 | Jump out **below** the table (from the last row) or create an empty block if there is nothing after | `ArrowDown` on the last `td` | `ArrowDown` | ir, wysiwyg | `:918-926` (S) |
| 11 | Insert an empty paragraph **before** the table, caret at the very start of the first cell | `ArrowLeft` or `Backspace` | same | **ir only** | `ir/processKeydown.ts:132-145` -> `insertBeforeBlock` `:169-191` (S) |
| 12 | Caret to the previous cell (caret at position 0, nothing selected) | `Backspace` | `Backspace` | ir, wysiwyg | `:959-974` (S) |
| 13 | Delete the whole table (Backspace on the first cell of an all-empty table) | `Backspace` | `Backspace` | ir, wysiwyg | `:962-967` (S) |
| 14 | Insert 1 row **above** the current row | `Ctrl+Shift+F` | `Shift+Cmd+F` | ir, wysiwyg | `:976-980` -> `insertRowAbove` `:748-768` (S) |
| 15 | Insert 1 row **below** the current row | `Ctrl+=` | `Cmd+=` | ir, wysiwyg | `:983-987` -> `insertRow` `:734-746` (S) |
| 16 | Insert 1 column **left** of the current column | `Ctrl+Shift+G` | `Shift+Cmd+G` | ir, wysiwyg | `:990-994` -> `insertColumn` `:772-786` (S) |
| 17 | Insert 1 column **right** of the current column | `Ctrl+Shift+=` (the plus key) | `Shift+Cmd+=` | ir, wysiwyg | `:997-1001` (S); the plus spelling comes from `util/hotKey.ts:38-41`, which remaps `=` to `+` and `-` to `_` for shifted keys on Windows and Firefox |
| 18 | Delete the current **row** | `Ctrl+-` | `Cmd+-` | ir, wysiwyg | `:1004-1008` -> `deleteRow` `:789-808` (S) |
| 19 | Delete the current **column** | `Ctrl+Shift+-` (the underscore key) | `Shift+Cmd+-` | ir, wysiwyg | `:1011-1015` -> `deleteColumn` `:810-828` (S) |
| 20 | Align the whole column left / center / right | `Ctrl+Shift+L`, `Ctrl+Shift+C`, `Ctrl+Shift+R` | `Shift+Cmd+L/C/R` | ir, wysiwyg | `:1018-1063` -> `setTableAlign` `:439-456` (S) |
| 21 | Move the whole table block up / down among the blocks | `Ctrl+Shift+U`, `Ctrl+Shift+D` | `Shift+Cmd+U/D` | **wysiwyg only** | `wysiwyg/processKeydown.ts:265-283` -> `genUp` `:932-957`, `genDown` `:958-985` (S) |
| 22 | Delete the whole table block | `Ctrl+Shift+X` | `Shift+Cmd+X` | **wysiwyg only** | `wysiwyg/processKeydown.ts:400-410` (`removeBlockElement`) -> `genClose` `:986-1010` (S) |
| 23 | Resize the table by typing a row count and a column count | click the two number fields; `Tab` jumps between them | same | **wysiwyg only** | `wysiwyg/highlightToolbarWYSIWYG.ts:486-541`, `updateTable` `:232-289` (S) |
| 24 | Focus the "rows" number field from the keyboard | `Alt+Enter` | `Option+Enter` | **wysiwyg only** | `fixBrowserBehavior.ts:949-953` (S) |
| 25 | Merge a paragraph sitting directly **below** a table into that table's last cell instead of deleting the table | `Backspace` at position 0 of the paragraph | `Backspace` | ir, wysiwyg | `:1343-1355` (S, vditor issue 243) |
| 26 | Step into a table from the paragraph above (to the last row) or below (to the first cell) | `ArrowUp` / `ArrowDown` | same | **Firefox only** | `fixFirefoxArrowUpTable` `:1371-1384` (S) |

Same row count and column count is also reachable by mouse: the hover toolbar over a table carries align left/center/right, insert row above/below, insert column left/right, delete row, delete column, block up/down/trashcan, and the rows x columns fields -- `wysiwyg/highlightToolbarWYSIWYG.ts:227-557`. **It is built in wysiwyg only**; `ir` builds no table popover at all (`ir/highlightToolbarIR.ts:90-95` only greys out toolbar items).

---

## 3. TABLE-ONLY BEHAVIOURS THAT ARE NOT SHORTCUTS

1. **Auto-complete.** A line that starts and ends with a pipe and holds more than 2 pipes becomes a table on `Enter` (`fixBrowserBehavior.ts:666-676`). The `Enter` branch needs BOTH pipes -- the test at `fixBrowserBehavior.ts:669` reads `startsWith("|") && endsWith("|") && length > 3` -- and the pipe-free form is accepted only later and only by `lute` at save: `lute` takes `a | b` + `--- | ---` (measured (M)).
2. **The insert-text template** is markdown in `ir` and `sv` (`Options.ts:342-346`) and HTML in `wysiwyg` (`wysiwyg/toolbarEvent.ts:239`).
3. **New rows keep the alignment** of the row they follow: `insertRow` reads each cell's `align` (`fixBrowserBehavior.ts:734-746`), `insertRowAbove` does the same (`:748-756`). **New columns do not** -- they arrive as an empty `th` / `td` with no `align` (`:772-786`).
4. **The `table` button and its hotkey are refused while the caret is already inside a table or a code block**: the items are greyed (`ir/highlightToolbarIR.ts:91-94`, `wysiwyg/highlightToolbarWYSIWYG.ts:191-192`) and the click handler returns before acting (`toolbar/MenuItem.ts:40-42` checks the disabled class). So inserting a nested table is impossible in both directions.
5. **Tab and Shift+Tab are swallowed inside a cell even when there is no neighbour cell** (`:857` returns `true` in both branches), so Tab can never escape a table and never inserts a tab character there.
6. **`Enter` never creates a row.** Inside a cell `Enter` is always a `<br>` (`:841`). The row keys are the `Ctrl` ones only.
7. **Saving rewrites the table.** `lute` pads every column to its widest cell and rewrites the delimiter line, so the saved markdown does not look like what was typed (measured (M)): 2 columns wide from a 1-character header become padded columns.

---

## 4. WHAT THE SAVED MARKDOWN LOOKS LIKE (measured (M))

Run through `dist/js/lute/lute.min.js` in Node, `VditorIRDOM2Md` / `Md2VditorIRDOM`:

| Input | Output | Reading |
|---|---|---|
| `:---` / `:-:` / `---:` alignment in the delimiter row | `align="left\|center\|right"` on **every** cell of that column in the editor DOM | alignment round-trips |
| cells carrying `align="left\|center\|right"` | delimiter row written as `:-` / `:-:` / `-:` | shape changes on save, meaning is kept |
| a cell holding `<br>` | written back as `<br />` inside the row | HTML stays inside the markdown |
| a cell holding a literal typed `\|` (backslash pipe) | written back as `\|` and read back as one cell | correct |
| a cell holding a **bare** typed `\|` (no backslash) | written back **unescaped**, and reading it back splits the row into extra cells | **data shift**, see issue T3 |
| a markdown row containing a **raw newline** | read back as **two table rows** | **data shift**, see issue T4 |
| a body row with **more** cells than the header row | the extra cells are **dropped** on read | **data loss**, see issue T1 |
| a body row with **fewer** cells than the header | padded with an empty cell | harmless |
| a header-only table (no body rows) | `<thead>` and **no** `<tbody>` in the editor DOM | feeds issue T2 |
| a table with two `<tbody>` sections | merged back into one body on save | harmless |
| all-blank cells | `col / --- / blank` skeleton kept | harmless |

---

## 5. TABLE ISSUES FOUND

Numbered `T1..T9`. Each names how to reach it and what it costs. None of them is fixed by this document -- 0 line of vditor is touched, and patching a vendor file is a separate ruling.

**T1. A ragged body row loses cells on open. (M, high)**
A markdown body row with more cells than the header row is truncated to the header width by the parser: 3 cells against a 2-column header came back as 2 cells, and saving wrote 2 out. Reach: any hand-written or imported note whose rows disagree with its header. Consequence: text disappears from a note the moment it is opened in `ir`/`wysiwyg` and re-saved.

**T2. `Ctrl+Shift+F` on a header cell of a body-less table throws. (S + M for the shape, medium)**
`insertRowAbove` (`fixBrowserBehavior.ts:748-768`) does `cellElement.parentElement.parentElement.nextElementSibling.insertAdjacentHTML(...)` when the caret cell is a `th`. A table with no `<tbody>` has no next sibling, so the call lands on `null`. The measured parser output for a header-only table (`| a | b |` + delimiter, no data row) carries **no** `<tbody>` (see section 4), so this is reachable from ordinary markdown and from the popover row field set to 1, which removes the tbody (`wysiwyg/highlightToolbarWYSIWYG.ts:281-284`). Expected effect: a console TypeError, the key is swallowed, no row is added. (R) -- 0 keystroke typed.

**T3. A bare pipe typed into a cell is written back unescaped. (M, medium)**
Reading escapes `\|` correctly and writing does not escape a bare `|`. So typing `a|b` straight into a cell survives the save and shifts the columns on the next open. The safe form is `\|`. Nothing in the editor warns about it, and 0 code path escapes it.

**T4. A raw newline inside a row becomes two rows on open. (M, medium)**
A row continued onto the next line is re-read as two table rows. Reach: pasting a wrapped table from a mail client or a text editor into `sv`, or a note written elsewhere. Data is not lost but the table shape changes silently.

**T5. The header row cannot be deleted by any key or button. (S, medium)**
`deleteRow` runs **only** when the caret cell is a `td` (`fixBrowserBehavior.ts:790`). The hotkey branch at `:1004` matches, preventDefaults and returns `true` regardless. Result: `Ctrl+-` on a header cell is swallowed and does nothing; the popover's delete-row button (which calls the same function) does nothing either. Removing a header means removing the whole table.

**T6. Alignment can silently pick the wrong column, or throw, on a ragged table. (S, medium)**
`setTableAlign` (`:439-456`) counts columns from **row 0 only** (`columnCnt = tableElement.rows[0].cells.length`), searches the caret cell inside that bound, and if it never matches leaves `currentColumn = 0` -- so aligning a cell in a wide body row silently realigns column 0. Then it writes `rows[k].cells[currentColumn]` for every row: a row shorter than that index gives `undefined` and the call throws. Ragged tables are produced by the CSV/TSV-to-table path in `wysiwyg/toolbarEvent.ts:250-277`, which builds each row from its own split. (R).

**T7. `Ctrl+Shift+F` on a header cell demotes the old header row to a data row. (S, low -- by design, but invisible)**
`insertRowAbove` on a `th` inserts a fresh empty `<thead>` row and rewrites the old header cells into `td`s moved into the body (`:759-766`). Nothing warns the user that their header text has become a body row. (Also note `setRangeByWbr` at `:766` is bound to `vditor.ir.element` in a shared helper used by wysiwyg too -- (R), worth a look if a wysiwyg cursor bug is ever chased.)

**T8. `Ctrl+Shift+X` is swallowed everywhere in wysiwyg, even when nothing is removable. (S, low)**
`removeBlockElement` (`wysiwyg/processKeydown.ts:400-410`) preventDefaults and returns `true` on the key match whether or not a `[data-type="remove"]` button exists -- unlike its up/down neighbours at `:265-283`, which act only when the button exists. It is also wired into the popover input handlers (`wysiwyg/highlightToolbarWYSIWYG.ts:500,533,594,667,735,895,916,1067,1088`), so typing it inside the rows/columns fields is eaten too.

**T9. None of the table keys has a visible affordance in this app's default mode. (S, medium -- discoverability, matches the owner's complaint)**
The row/column/align keys exist only in code plus hover tooltips; the hover toolbar itself is wysiwyg-only, and vditor's shipped `README.md` names the `table` toolbar item (line 233) but 0 of these keys. In `ir` -- this app's mode -- the only trace of them is a tooltip that is never drawn. This is the reason this file exists.

---

## 6. WHAT IS NOT HERE, ON PURPOSE

- 0 fix applied. 0 patch file (the repo's `vditor+3.11.3.patch` history belongs to `docs/P7-PLAN.md`, not here). No ruling on whether T1-T9 should be patched, worked around in the app, or left alone.
- 0 live measurement: no window opened, no keystroke typed, so every (R) row still owes a live reading if the owner wants one.
- 0 row added to `docs/README.md` for this file -- an index line for a new document is a separate ruling, and earlier passes named a missing index row as a finding and explicitly refused to slip it in.
- 0 line of any committed file edited, moved or removed. This file is new text only.
- Not covered here: every non-table feature and shortcut of vditor, and the non-table issues. Those are in `docs/VDITOR-FEATURES.md`.
- Scratch probe files stay OUTSIDE the repository at `/c/msys64/tmp/vd_table_probe.mjs` and `/c/msys64/tmp/vd_table_probe2.mjs`, untracked and uncommitted.
