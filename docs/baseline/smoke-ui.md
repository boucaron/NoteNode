# Manual UI smoke checklist

Run the full list after **P1**, **P2**, **P3** and after **every** P4 extraction step.
Tick by pasting the date next to the step, or keep the file as the reference and log results in
the PR description.

Prerequisites: `scripts/smoke.sh` passes (backend reachable), `npm run dev` in
`frontend/notenode-app`, browser on `http://localhost:5173`.

> **Known defects as of the 2026-10-17 P4 pre-split walk** (full record + root causes:
> [`ui-walk-20261017-p4-pre.txt`](ui-walk-20261017-p4-pre.txt)). All three are **pre-existing**, none
> was caused by P4. **D-1** step 11: the Move dialog's tree is a **second copy** that node
> create/rename/delete never patch → new nodes missing, old labels, deleted nodes still offered;
> **`Node → Refresh` is the workaround until P4.4's single `treeStore` lands**. **D-2** step 13: the
> history preview followed `@row-click` only and the selection **checkbox** did nothing → fixed by
> `P4.fix-1` (that file is `src/features/history/HistoryDialog.vue` since `P4.7`) and **re-checked OK by the user
> on 2026-10-17 with Vite up**. **D-3** step 20: crossing the 768 px boundary showed an **empty editor** until a full
> reload → **fixed by `P4.fix-2`** (`Browse.vue` rebuilds the editor for the active layout) and
> **re-checked OK by the user on 2026-10-17 23:1x with Vite up**: crossing 768 px **down and back up** with
> an unsaved edit left the editor non-empty in both directions, kept the text, kept the layout's own
> toolbar and the dark theme, and the "Unsaved Changes / Discard" guard still fired.
> **All three are now: D-1 still open (P4.4), D-2 closed, D-3 closed.**

| # | Step | Expected result |
|---|---|---|
| 1 | Open `/` (Home) | landing card renders, image loads, "Login" button visible |
| 2 | Click **Login** | browser ends at the backend OAuth2 flow → Keycloak login page (not a NotFound page) |
| 3 | Log in and land on `/browse` | tree loads (`GET /api/notenodes/active` = 200), breadcrumb empty, editor shows |
| 4 | Click a tree node | notes table fills (`GET /api/notes/parent/{id}` = 200); empty node → empty table, no error dialog |
| 5 | **New node** (menu Node → New) | node appears in the tree under the selected parent; reload page → node is still there |
| 6 | **Rename node** / **Delete node** | label updates without reload; delete removes the subtree (⚠️ P5.3 will turn this into soft delete) |
| 7 | **New note** (Alt+N) | dialog → note appears in the table, editor empty, selection set |
| 8 | Type markdown, **Save** (Alt+W or the toolbar 💾 icon) | toast "Note saved successfully!"; reload → content persisted |
| 9 | Save the **same** note twice | second save logs "still the same content - skipping" and creates no extra `note_history` row |
| 10 | **Rename note** (Alt+R or F2) | title updates in table and editor expansion header |
| 11 | **Move note** (menu Note → Move) | second tree opens; picking a node moves the note, selection follows (`findAndSelectNode`). **Known defect D-1: that tree is a second copy the node CRUD never patches — use `Node → Refresh` first (fixed for real by P4.4's `treeStore`)** |
| 12 | **Unsaved-changes guard — BOTH paths** (row click **and** checkbox tick) | Edit, then open another note two ways and walk **both**: **(a)** click the other note's **ROW** → "Unsaved Changes / Discard"; **Discard** loads it, **Cancel** loads nothing. **(b)** tick the other note's selection **CHECKBOX** → the same dialog; **Discard** → the tick APPEARS and the note loads; **Cancel** → the tick must **NOT** appear and nothing may load (the guard defers the write, and the table draws its ticks from the store's selection alone, so an unwritten tick simply never renders — `docs/P4-PLAN.md` §F.6 probe cases A and E). Un-ticking is not an action: it clears the selection with no dialog. **Intentional change (`P4.5a`, closes D-5):** a checkbox tick now **LOADS** the note. Before it a tick reached neither the guard nor the content loader, which is why this step used to carry the workaround "click the row, not the checkbox" — **that workaround is retired here**; the acceptance walk (decision **D19**) is what closes D-5, and it must be walked on both paths. **Reported 2026-10-19 (the 4th ask), named by path: "Row path already tested OK. Checkbox path tested OK" — D-5 is CLOSED on that report** (one pass, per-path but **not** per-button, no artifact beyond the capture pair `e5a4427`; record: `docs/P4-LOG.md` §4). The walk **wrote data**, as warned: a 5th note row `afdef08b-…` (`empty`) appeared, created in the **New-note dialog** — **DATA**, kept, not a fixture. **This step is walked again on both paths inside P4's Stage 6 acceptance walk**, which is the per-step rung the closure does not replace: Discard + Cancel on each path, one un-tick, with evidence per step |
| 13 | **History** button | dialog lists versions newest-first (INSERT/UPDATE/DELETE from the DB triggers); the newest entry is previewed when the dialog opens. **Intentional change (`P4.fix-1`, D-2):** **both** ticking the selection **checkbox** **and** clicking the **row** render that entry's content read-only in the dialog's own Vditor preview (before `P4.fix-1` only the row click did, which is what walk step 13 recorded as FAIL). **Intentional change (`P4.7a`, closes D-13 — user report 2026-10-19):** every click route in that table now also **SELECTS** the row it touched, one tick at a time (before it a history **row click** wrote the preview and left the row **un-ticked** — that was what the user read as "the selection checkbox should be always enabled", and the box was never disabled: `QTable.js:532` passes neither `disable` nor `readonly` to the box it renders and the §F.6 probe found no ` disabled` / `aria-disabled` in any state). **Consequence:** the sentence this row used to carry — "**unchecking** the selection leaves the preview on the entry last rendered" — is **no longer reachable in the history table**: clicking the already-ticked row re-asserts it, because the history selection is a **picker**. The **notes** table keeps the opposite rule (an empty payload **IS** an un-tick, `P4.5a` / D-5) and step 12 still walks it |
| 14 | **Delete note** (Alt+D) | note removed from the table; history dialog still shows its last version (DELETE row) |
| 15 | **Upload** (editor toolbar) | pick an image → toast, Markdown `![name](/api/attachments/download/<sha>)` inserted, image renders |
| 16 | Upload the **same file** again | toast "File already exists, using existing entry", same SHA (dedup works) |
| 17 | **Attachments dialog** (heart icon) | lists active attachments; selecting one inserts a link at the cursor |
| 18 | **Search** | typing filters tree + current notes instantly; FTS hits (from `/api/notes/search`) load the owning node then open the note |
| 19 | **Dark / day mode**, **font +/-/reset** | Quasar theme and the Vditor theme both switch; font size applies to the editor; Font Decrease stops at its 0.5 floor. **Intentional change (`P4.fix-3`, D-4 — found 2026-10-18 by the `P4.2` pass as "white on white"): the assistant placeholder now declares both sides of its contrast in both themes** — `.assistant-panel` in `App.vue`'s **non-scoped** block (light panel + dark text, and under `body.body--dark` dark panel + light text). Before it the panel's pinned near-white background met the mode's white text in dark mode, because its `<p>` tags carried no colour of their own. Check it **in both themes** with the lightbulb (desktop) and the mode chip (mobile AI panel) |
| 20 | **Mobile** (< 768 px) | drawer opens with the menu groups; mode chip cycles Tree → Editor → (Assistant) — and the Assistant panel is legible in **both** themes after `P4.fix-3` (D-4). **Intentional change (`P4.fix-2`, D-3):** crossing 768 px in **either** direction re-initialises Vditor into the container that just became visible, with that layout's toolbar, keeping the text already in the editor and the current dark/day theme — before it the visible editor was empty until a full page reload. The rebuilt editor starts from Vditor's defaults (edit mode, toolbar pin) exactly as a reload did, and an edit left unsaved is **still** reported by the "Unsaved Changes / Discard" guard. **`P4.2` note:** "which layout is active" is now owned by `src/features/navigation/useLayoutPanels.ts` (`isMobileLayout`) — the watcher stayed in `Browse.vue` until `P4.6` moves it with the editor |
| 21 | Rich blocks | ```math (KaTeX), ```mermaid, ```graphviz, ```java all render in preview mode |
| 22 | Keyboard menu tooltips | menu items show their shortcut tooltip (currently missing — fixed in P3) |

Anything that changes behaviour on purpose (P3 route fixes, P5 soft delete, …) must be recorded
here in the same PR so the next phase does not mistake it for a regression.
