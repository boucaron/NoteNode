import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

import { folderRowIsDeleted } from '../trash/deletedSelection';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P8 row `R8.2` (2026-11-06, `docs/P8-PLAN.md`): the browser half of the folder export. Half 1
 * (`./markdownExport.ts`) builds ONE note in the browser; half 2 (commit `5072c00`) builds the ZIP in the backend
 * and streams it — no temp file, no stored object. This file is the browser tail of that split: point the browser
 * at half 2's address and ask it to save what arrives — no composed request, no copy of any tree.
 *
 * WHY A LINK AND NOT A `fetch`: a `fetch` would hold the whole ZIP in the tab, and NO size ceiling was ever
 * ruled, so its cost is bounded only by the size of someone's tree — the shape the row's huge-tree warning is
 * about. A download link is what a browser holds on disk instead of in memory (`../attachments/useAttachments.ts`'s
 * shape for its links).
 *
 * THE ADDRESS is half 2's: `/api/notenodes/{id}/export` (`NoteExportController`), through the dev proxy
 * (`vite.config.ts`, the prefix the attachment links use). Half 2 answers 200 with `application/zip` and NO
 * `Content-Length` — a compressed stream's size is not known before it is written, so no progress bar is possible
 * or pretended — and 400 / 404 as the application's one ProblemDetail shape. THE FILE NAME IS THE SERVER'S
 * (`Content-Disposition`, `zipFileNameFor`): a client-side name would be a SECOND owner of one fact (D-26) that
 * could only disagree with the owner that read the folder row, so the `download` attribute below is EMPTY, not
 * absent — an empty `download` still asks for a download, not a navigation.
 *
 * TWO NAMED REFUSALS, neither a grey-out (D-26). NOTHING PICKED: no folder to name in a path; same shape as half
 * 1's `NO_NOTE_EXPORT_COPY` — an entry that answers a silence is what the ask exists to remove. A FOLDER THE
 * DELETE MARKED: half 2's walk covers the ACTIVE tree only, so a marked folder answers 404, and a link asked to
 * save that answer writes a ProblemDetail under a `.zip` name; the refusal is written HERE because a link cannot
 * be told the difference by the server's status. THE ASYMMETRY IS THE FACT, pinned by `./treeZipExport.test.ts`:
 * half 1 exports a marked NOTE, half 2 cannot reach a marked FOLDER; the show-deleted tick gives this entry a
 * marked folder's live children, which are in the walk and export.
 *
 * WHO OWNS WHAT: the menu entry is the last of the `Node` group of `../ui/menuGroups.ts`, gated by ONE flag read
 * in that file (`src/flags.ts` owns the mechanism; `src/flags.test.ts` pins that this file holds no read of it);
 * the folder handle is read in `../ui/useMenu.ts` at press time. This file holds no store and no flag — a function
 * of the node it is handed, so a test can hand it any folder. The handle is `node.key` (`nodeMapper.toTreeNode`
 * THROWS on a null id, defect D-7); the marked check is `folderRowIsDeleted` from `../trash/deletedSelection.ts`,
 * reading the row's own flag out of `data`, and this file writes NO SECOND comparison of that flag (D26 rule 2),
 * pinned as an absence in this file's own text.
 *
 * WHAT IS NOT HERE: half 3 (attachments, same day) changed NOTHING in this file — the backend writes attachment
 * bytes into the archive, rewrites each note's links, and writes `notenode-export-manifest.txt` (every attachment
 * written, every reference it could not write, the total planned byte sum) as DATA for the reader, NOT a ceiling:
 * none was ruled; the open item stays open in `docs/P8-PLAN.md`.
 */

/** The address half 2 committed (`5072c00`), spelled with the `/api` prefix the dev proxy rewrites (`vite.config.ts`)
 *  — the same prefix `../attachments/useAttachments.ts` puts into its download links. It IS an `/api` literal and
 *  is NAMED as one in `src/api/client.test.ts`'s exception list: naming it is the point of that guard; renaming
 *  the line so its `urlLiterals()` sweep cannot see it would be dodging it. */
export function treeZipExportUrl(nodeKey: string): string {
  const url = `/api/notenodes/${nodeKey}/export`;

  return url;
}

/** THE BROWSER HALF: nothing to build — no Blob, no object URL, nothing to revoke. The anchor is mounted before
 *  the click (a detached anchor is the case a browser may ignore), the click is asked for, and the anchor is
 *  removed whichever half throws — a mounted-and-never-removed anchor is a leak this DOM can see. `download` is
 *  present (download, not navigate) and EMPTY (the name stays the server's — see the header). */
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

/** THE TWO REFUSALS below, each a different state of the tree; they first lived as exported consts until `R8.3`
 *  GROUP E (2026-11-07) moved the sentences to the rows `export.folder.none.copy` and `export.folder.marked.copy`
 *  of `src/i18n/messages.ts`, asked at CALL time — a const read at import time is a word no language press can
 *  move. Nothing picked: no folder to name in a path, therefore nothing downloaded. Marked: half 2's ACTIVE walk
 *  does not see it, its answer is 404, and a link saves that as a ProblemDetail under a `.zip` name. Named apart
 *  because the user is owed the difference (D-26). */
/** The one action the menu entry calls, a function of the NODE it is handed - the same shape `exportNoteToMarkdown`
 *  takes, for the same reason: the store read belongs to `../ui/useMenu.ts`, which already reads `treeStore` for
 *  its grey-outs, and a file that reads no store can be tested with any folder. */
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
