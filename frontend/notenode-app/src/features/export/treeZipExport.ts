import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

import { folderRowIsDeleted } from '../trash/deletedSelection';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P8 ROW `R8.2`, THE BROWSER HALF OF THE FOLDER EXPORT (2026-11-06, `docs/P8-PLAN.md` section 2's `R8.2` row, opened by
 * the owner's words "you can export a note as md, you can export a tree/note as a zip containing the hierarchy and the
 * notes"). Half 1 is `./markdownExport.ts`: ONE NOTE, written in the browser. Half 2 is the commit `5072c00`: the ZIP
 * itself, built in the BACKEND on the owner's ruling "A." (the backend builds it) and "stream it" (no temp file, no
 * stored object, no whole copy anywhere). THIS file is the third piece, and it is one line of browser: it points the
 * browser at half 2's address and asks it to save what arrives. It composes no request, builds no archive and holds no
 * copy of any tree.
 *
 * WHY A LINK AND NOT A `fetch`. The alternative was measured before this line was written: a `fetch` hands the whole
 * body to the tab, because there is no stream to read it from in a browser call that wants the bytes - the ZIP lives in
 * the page until the page writes it out. Half 2's own probe (scratch, `C:/msys64/tmp/p8_r784_zipcheck`, 2026-11-06) read
 * 11 folders and 12 notes as 2,030,105 raw bytes compressed to 8,427, and 130 folders and 121 notes as 251 entries - and
 * NO CEILING EXISTS: `NoteExportService` was written with no cap because none was ruled, and section 5 of the plan is
 * still open on it. A shape whose cost is bounded only by the size of someone's tree is the shape this row's word
 * "those can be huge" warns about, so this file asks the browser to download the stream (which is what a browser is
 * built to hold on disk instead of in memory) rather than pulling it through the tab. The precedent is already in this
 * application: `../attachments/useAttachments.ts` :246 and :250 hand the browser `/api/attachments/download/...` links,
 * and the only download helper `src` held before half 1 was `./markdownExport.ts`'s Blob - a NOTE, which is one row of
 * text. A ZIP is not that.
 *
 * THE ADDRESS, and whose it is. `/api/notenodes/{id}/export` is `backend/.../controller/NoteExportController.java`
 * :92's `@GetMapping("/notenodes/{nodeId}/export")`, reached through the dev proxy (`vite.config.ts` rewrites `/api`
 * onto `VITE_BACKEND_URL`, which is the same prefix the two attachment links above use). Half 2 answers 200 with
 * `application/zip` and NO `Content-Length` - the size of a compressed stream is not known before it is written - so
 * nothing here can show a progress bar, and nothing here pretends to. Half 2 answers 400 for a path that is not an
 * identifier and 404 for a folder the caller cannot reach, both as this application's one ProblemDetail shape.
 *
 * THE FILE NAME IS THE SERVER'S, which is why the `download` attribute below is set to an EMPTY string. Half 2 names the
 * archive in `Content-Disposition` (`contentDispositionFor`, :139, the ASCII name plus the percent-encoded `filename*`),
 * from `NoteExportService.zipFileNameFor` - half 1's naming rules plus `.zip`, copied so the two halves agree about one
 * name. A client-side name would be a SECOND owner of the same fact (D-26), and the one thing it could do is disagree
 * with the owner that read the folder row. An empty `download` still asks for a download rather than a navigation.
 *
 * TWO REFUSALS, both named, neither a grey-out (the owner's word of this stop: "Refuse with a named copy when nothing is
 * picked and when the picked folder is one the delete marked").
 *  - NOTHING PICKED. `treeStore.selectedNode` answers `null` and there is no folder to name in a path. Same shape as
 *    half 1's `NO_NOTE_EXPORT_COPY` and for the same reason the `Restore` entries carry: an entry that looks live and
 *    answers a silence is what ask 29 exists to remove.
 *  - A FOLDER THE DELETE MARKED. `NoteExportService` walks the caller's ACTIVE tree only (`everyPageOfCallersTree` :360,
 *    `getAllActiveNodesSortedByCreateDate`), so a marked folder answers 404 - and a download link asked to save that
 *    answer saves a ProblemDetail JSON body under a `.zip` name, which is a broken file handed to the user with a
 *    smile. The refusal is written HERE because a link cannot be told the difference by the server's status.
 *  - THE ASYMMETRY IS THE FACT, not an oversight, and `./treeZipExport.test.ts` pins both sides: half 1 exports a marked
 *    NOTE (reading a saved row is what the show-deleted tick is for, your answer (a) of 2026-10-30), while half 2 cannot
 *    reach a marked FOLDER at all - not because this file chose to be stricter, but because the backend walk does not
 *    see it. What the tick DOES give this entry is a marked folder's LIVE children: they are in the tree, they are in
 *    the walk, and they export.
 *
 * WHO OWNS WHAT. The menu entry that reaches this file is the LAST entry of the `Node` group of
 * `../ui/menuGroups.ts`, and it is gated by ONE read of the key `VITE_FEATURE_TREE_ZIP_EXPORT` in that file - the flag
 * mechanism `ASK 112` ruled "(A)" and `src/flags.ts` owns; `src/flags.test.ts` pins that this file holds no read of it.
 * The folder handle is read in `../ui/useMenu.ts`, at the moment the entry is pressed, the way its grey-out thunks and
 * the `Export Note` command already read the stores. This file holds no store and no flag: it is a function of the node
 * it is handed, so a test can hand it any folder and no test needs a tree.
 *
 * HOW A FOLDER REACHES ITS ID, since the row is INSIDE the tree node and not on it. `src/mappers/nodeMapper.ts`'s
 * `toTreeNode` copies `NoteNode.id` into `AppTreeNode.key` and THROWS on a null id, and it carries the backend row as
 * `data`. So the handle this file needs is `node.key` - `src/models/TreeNode.ts`'s own words: "`key` is the backend node
 * id ... There is no second handle to confuse it with" (defect D-7). The marked check is `../trash/deletedSelection.ts`'s
 * `folderRowIsDeleted`, which reads the row's own flag out of `data`; this file writes NO SECOND COMPARISON of that flag
 * (D26 rule 2), and `./treeZipExport.test.ts` pins that as an ABSENCE in this file's own text rather than trusting it.
 *
 * WHAT IS NOT HERE. The attachments inside the ZIP - the row's "additional work ... those can be huge", half 3, still
 * unrulied between link-only and embedded. Any ceiling or pre-flight byte sum - none is ruled, none is written, and the
 * open item stays open in `docs/P8-PLAN.md` rather than being closed by a number this file invented. And the LIVE reading
 * of the address: no browser act, no cookie read and no login was taken for this row, so nothing here claims what the
 * running stack answers - that is the owner's tab. What this file does claim is only that it asks for the address half 2
 * committed, and refuses the two cases it was named to refuse.
 *
 * HALF 3 LANDED THE SAME DAY (2026-11-06), ON THE OWNER'S WORDS "I want both B and C. Do it now", AND THE PARAGRAPH
 * ABOVE THAT CALLED THE ATTACHMENTS "still unrulied" IS THE RECORD OF THE STOP THAT WROTE IT: superseded for the row,
 * kept as written, and this paragraph is the one that holds. Both halves of what was ruled live in the BACKEND and
 * nothing else moved - `NoteExportAttachments` writes the attachment bytes into the archive under
 * `<root>/notenode-attachments/`, rewrites each note's own attachment link to the entry that now holds them, and writes
 * `notenode-export-manifest.txt` naming every attachment it wrote and every reference it could not write, with the
 * total planned byte sum carried as DATA. WHAT THIS FILE IS UNCHANGED: one address, one anchor, one name the server
 * owns, two named refusals, no request of its own and no switch read anywhere in it. What changes for the person who
 * presses `Node` / `Export Folder` is what arrives: a bigger archive, and one whose Markdown pictures resolve instead
 * of naming an address only the running application can answer - which is the whole point of the ruling. The sum the
 * manifest carries is a number a reader can see and NOT a ceiling: no cap was ruled and none is written here or in the
 * backend, and the open item stays open in `docs/P8-PLAN.md`. And the LIVE reading of this address is still the owner's
 * tab - no browser act, no cookie read and no login has been taken for this row, so nothing here claims what the
 * running stack answers.
 */

/** The refusal for the case `treeStore.selectedNode` answers: no folder picked, therefore no folder to name in a path,
 *  therefore nothing downloaded. One named constant rather than a string spelled at the call site (D-26). */
/** The refusal for a picked folder the delete marked: half 2's ACTIVE walk does not see it, its answer is 404, and a
 *  download link asked to save a 404 writes a ProblemDetail under a `.zip` name. Named separately from the copy above
 *  because they are two different states of the tree and the user is owed the difference. */
/* RE-POINTED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job):
 * the TWO exported CONSTS those two comments documented are GONE, both for the same reason: a const read at import time
 * is a word no language press can move. The two sentences are now the rows `export.folder.none.copy` and
 * `export.folder.marked.copy` of `src/i18n/messages.ts`, asked at CALL time by `exportFolderToZip` below. The comments
 * stand exactly as committed, because what they document is still true of the code -- two refusals, two DIFFERENT states
 * of the tree, one named sentence each -- and what moved is the spelling and not the rule. */

/** The address half 2 committed, spelled the way every request of this application spells its prefix: the `/api` the dev
 *  proxy rewrites (`vite.config.ts`), the same prefix `../attachments/useAttachments.ts` puts into its download links.
 *  It IS a `/api` literal and it is NAMED as one in `src/api/client.test.ts`'s exception list - the first entry of that
 *  list that is not the text of a network-error copy but the address a browser is asked to fetch. Naming it is the point
 *  of that guard; renaming the line so its `urlLiterals()` sweep cannot see it would be dodging it. */
export function treeZipExportUrl(nodeKey: string): string {
  const url = `/api/notenodes/${nodeKey}/export`;

  return url;
}

/** THE BROWSER HALF, and it is smaller than half 1's because there is nothing to build: no Blob, no object URL and
 *  nothing to revoke. The anchor is mounted before the click (a detached anchor is the case a browser may ignore), the
 *  click is asked for, and the anchor is taken out whichever half of it throws - a mounted-and-never-removed anchor is a
 *  leak this application can see in its own DOM. `download` is set to the empty string on purpose: present, so the
 *  browser downloads instead of navigating; empty, so the name stays the server's (see the header). */
export function downloadTreeZip(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = '';

  document.body.appendChild(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();
  }
}

/** The one action the menu entry calls, a function of the NODE it is handed - the same shape `exportNoteToMarkdown`
 *  takes, for the same reason: the store read belongs to `../ui/useMenu.ts`, which already reads `treeStore` for its
 *  grey-outs, and a file that reads no store can be tested with any folder. */
export function exportFolderToZip(node: AppTreeNode | null | undefined): void {
  if (node === null || node === undefined) {
    console.warn('exportFolderToZip - no folder is picked in the tree, nothing was exported');
    Notify.create({ type: 'negative', message: msg('export.folder.none.copy'), timeout: 5000 });
    return;
  }

  if (folderRowIsDeleted(node)) {
    console.warn(`exportFolderToZip - the picked folder ${node.key} is one the delete marked, nothing was exported`);
    Notify.create({ type: 'negative', message: msg('export.folder.marked.copy'), timeout: 5000 });
    return;
  }

  downloadTreeZip(treeZipExportUrl(node.key));
}
