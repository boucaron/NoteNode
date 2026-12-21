import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

import { folderRowIsDeleted } from '../trash/deletedSelection';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P8 row `R8.2`, the browser half of the folder export. Half 1 (`./markdownExport.ts`) builds ONE note in the
 * browser; half 2 (commit `5072c00`) builds the ZIP in the BACKEND and streams it: no temp file, no stored object,
 * no whole copy anywhere. This file is the third piece and it is one line of browser: it points the browser at half
 * 2's address and asks it to save what arrives — no composed request, no built archive, no copy of any tree.
 *
 * WHY A LINK AND NOT A `fetch`: a `fetch` hands the whole body to the tab — the ZIP would live in the page until the
 * page writes it out — and NO size ceiling was ever ruled, so its cost is bounded only by the size of someone's
 * tree, the shape the row's huge-tree warning is about. A download link is what a browser is built to hold on disk
 * instead of in memory, the shape `../attachments/useAttachments.ts` already uses for its links; a ZIP is not one
 * row of text.
 *
 * THE ADDRESS is half 2's: `/api/notenodes/{id}/export` (`NoteExportController`), reached through the dev proxy
 * (`vite.config.ts`, the same prefix the attachment links use). Half 2 answers 200 with `application/zip` and NO
 * `Content-Length` — a compressed stream's size is not known before it is written, so nothing here can or pretends
 * to show a progress bar — and 400 / 404 as the application's one ProblemDetail shape. THE FILE NAME IS THE
 * SERVER'S: half 2 names the archive in `Content-Disposition` (`zipFileNameFor`), so the `download` attribute below
 * is EMPTY — a client-side name would be a SECOND owner of one fact (D-26) that could only disagree with the owner
 * that read the folder row; an empty `download` still asks for a download, not a navigation.
 *
 * TWO NAMED REFUSALS, neither a grey-out (D-26). NOTHING PICKED: no folder to name in a path; same shape as half
 * 1's `NO_NOTE_EXPORT_COPY` — an entry that looks live and answers a silence is what the ask exists to remove. A
 * FOLDER THE DELETE MARKED: half 2's walk covers the ACTIVE tree only, so a marked folder answers 404, and a link
 * asked to save that answer writes a ProblemDetail under a `.zip` name — a broken file handed to the user. The
 * refusal is written HERE because a link cannot be told the difference by the server's status. THE ASYMMETRY IS THE
 * FACT, pinned on both sides by `./treeZipExport.test.ts`: half 1 exports a marked NOTE (reading a saved row is
 * what the show-deleted tick is for), half 2 cannot reach a marked FOLDER because the backend walk does not see it;
 * what the tick DOES give this entry is a marked folder's live children, which are in the walk and export.
 *
 * WHO OWNS WHAT. The menu entry is the last of the `Node` group of `../ui/menuGroups.ts`, gated by ONE flag read in
 * that file (`src/flags.ts` owns the mechanism, `src/flags.test.ts` pins that this file holds no read of it). The
 * folder handle is read in `../ui/useMenu.ts` at press time, the way the grey-out thunks and the `Export Note`
 * command already read the stores. This file holds no store and no flag: a function of the node it is handed, so a
 * test can hand it any folder and no test needs a tree. The handle is `node.key` — `nodeMapper.toTreeNode` copies
 * the backend id into it and THROWS on a null id (defect D-7) — and the marked check is
 * `../trash/deletedSelection.ts`'s `folderRowIsDeleted`, which reads the row's own flag out of `data`; this file
 * writes NO SECOND comparison of that flag (D26 rule 2), pinned by `./treeZipExport.test.ts` as an absence in this
 * file's own text.
 *
 * WHAT IS NOT HERE. Half 3 (attachments) landed the same day and changed NOTHING in this file: the backend now
 * writes the attachment bytes into the archive, rewrites each note's links to the entries that hold them, and
 * writes `notenode-export-manifest.txt` naming every attachment written, every reference it could not write, and
 * the total planned byte sum carried as DATA — a number a reader can see, NOT a ceiling: none was ruled, none is
 * written here or in the backend, and the open item stays open in `docs/P8-PLAN.md`. No live browser reading was
 * taken for this row, so nothing here claims what the running stack answers — only that this file asks for the
 * address half 2 committed and refuses the two cases it was named to refuse.
 */

/** The address half 2 committed, spelled with the `/api` prefix the dev proxy rewrites (`vite.config.ts`) — the
 *  same prefix `../attachments/useAttachments.ts` puts into its download links. It IS a `/api` literal and is
 *  NAMED as one in `src/api/client.test.ts`'s exception list: naming it is the point of that guard, and renaming
 *  the line so its `urlLiterals()` sweep cannot see it would be dodging it. */
export function treeZipExportUrl(nodeKey: string): string {
  const url = `/api/notenodes/${nodeKey}/export`;

  return url;
}

/** THE BROWSER HALF, smaller than half 1's because there is nothing to build: no Blob, no object URL, nothing to
 *  revoke. The anchor is mounted before the click (a detached anchor is the case a browser may ignore), the click
 *  is asked for, and the anchor is removed whichever half throws — a mounted-and-never-removed anchor is a leak
 *  this application can see in its own DOM. `download` is present (download, not navigate) and EMPTY (the name
 *  stays the server's — see the header). */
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

/** THE TWO REFUSALS documented below, each a different state of the tree (they first lived as exported consts;
 *  `R8.3` GROUP E moved the sentences to the rows `export.folder.none.copy` and `export.folder.marked.copy` of
 *  `src/i18n/messages.ts`, asked at CALL time — a const read at import time is a word no language press can
 *  move). Nothing picked: no folder to name in a path, therefore nothing downloaded. The picked folder delete
 *  marked: half 2's ACTIVE walk does not see it, its answer is 404, and a download link asked to save a 404
 *  writes a ProblemDetail under a `.zip` name. Named apart because the user is owed the difference (D-26). */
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
