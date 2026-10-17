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
> history preview follows `@row-click` only, the selection **checkbox** does nothing → **code fix
> committed in `P4.fix-1`** (`src/components/HistoryDialog.vue`), step 13 has **not yet been re-walked
> in a browser** — see the step 13 row for the behaviour to check. **D-3** step 20: crossing the 768 px
> boundary shows an **empty editor** until a full reload → to be fixed by `P4.fix-2`.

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
| 12 | **Unsaved-changes guard** | edit, then click another note → "Unsaved Changes / Discard" dialog appears; Discard loads the other note |
| 13 | **History** button | dialog lists versions newest-first (INSERT/UPDATE/DELETE from the DB triggers); the newest entry is previewed when the dialog opens. **Intentional change (`P4.fix-1`, D-2):** **both** ticking the selection **checkbox** **and** clicking the **row** render that entry's content read-only in the dialog's own Vditor preview (before `P4.fix-1` only the row click did, which is what walk step 13 recorded as FAIL). **Unchecking** the selection leaves the preview on the entry last rendered — intended guard, not a regression |
| 14 | **Delete note** (Alt+D) | note removed from the table; history dialog still shows its last version (DELETE row) |
| 15 | **Upload** (editor toolbar) | pick an image → toast, Markdown `![name](/api/attachments/download/<sha>)` inserted, image renders |
| 16 | Upload the **same file** again | toast "File already exists, using existing entry", same SHA (dedup works) |
| 17 | **Attachments dialog** (heart icon) | lists active attachments; selecting one inserts a link at the cursor |
| 18 | **Search** | typing filters tree + current notes instantly; FTS hits (from `/api/notes/search`) load the owning node then open the note |
| 19 | **Dark / day mode**, **font +/-/reset** | Quasar theme and the Vditor theme both switch; font size applies to the editor |
| 20 | **Mobile** (< 768 px) | drawer opens with the menu groups; mode chip cycles Tree → Editor → (Assistant) |
| 21 | Rich blocks | ```math (KaTeX), ```mermaid, ```graphviz, ```java all render in preview mode |
| 22 | Keyboard menu tooltips | menu items show their shortcut tooltip (currently missing — fixed in P3) |

Anything that changes behaviour on purpose (P3 route fixes, P5 soft delete, …) must be recorded
here in the same PR so the next phase does not mistake it for a regression.
