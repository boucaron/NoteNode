import { computed, ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { AttachmentService } from '../../api/endpoints/attachmentService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import { useServerPage } from '../table/useServerPage';
import type { NoteAttachment } from '../../models/NoteAttachment';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row: `attachmentDialogVisible`, `showAttachmentDialog`,
 * `onRowAttachmentClick`, `insertDialogAttachment`, `closeDialogAttachment` and the attachment state
 * `attachments` / `selectedAttachment` / `attachmentsColumns` leave `Browse.vue`) — the Attachments feature,
 * now in its own folder next to the dialog it renders (`./AttachmentDialog.vue`, `git mv`-ed here in the same
 * commit). A move: same `console` lines, same order of writes (list first, selection cleared, dialog opened
 * last), same three columns with the same commented-out `sha256Signature` column that has never been rendered.
 *
 * What the two halves are for: `AttachmentDialog.vue` is a pure renderer — it owns no state and no request, it
 * emits `update:selectedAttachment` / `row-click` / `insert` / `close`; everything the dialog emits lands here,
 * where the list is loaded through `AttachmentService.listAttachments()` on the shared `src/api/client.ts`
 * (`P4.0e`, decision D16, G44) and Insert writes into the note editor through `insertValue` — the hook
 * `P4.6`'s composable exposes, so this feature reaches the editor the same way the note dialogs reach it
 * through `noteEditorPort.ts`, never by holding a Vditor instance.
 *
 * **The `any` this commit clears (`D9`, `docs/P4-PLAN.md` §A).** `showAttachmentDialog`'s
 * `catch (error: any)` was the app's last explicit `any` (`Browse.vue:784` on the `P4.6` tree, `:1151` on the
 * `P4.5b` one, `:1143` on `P4.5a`'s — the same warning all along, only its line number moved). The handler
 * never reads a member off `error`: it logs it and shows a fixed message. So the annotation is simply dropped,
 * and TS's own `useUnknownInCatchVariables` (already on: `tsconfig.app.json` has `strict: true`) makes the
 * parameter `unknown`. Same runtime, honest type — and this is the commit that flips
 * `@typescript-eslint/no-explicit-any` from `warn` to `error` in `eslint.config.mjs`, which is only safe once
 * the count is zero.
 */
export interface AttachmentsDeps {
  /** `Browse.vue`'s `showNetworkErrorDialog(message?)`: the shared network-error dialog and its message ref. */
  showNetworkError: (message?: string) => void;
  /** `useMarkdownEditor`'s `insertValue(markdown, render)`: Vditor's `insertValue(value, render)`, with the flag
   *  the dialog's Insert button passes — `true` for an image link, `false` for a plain one. */
  insertValue: (markdown: string, render: boolean) => void;
  /**
   * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the note the dialog is opened FOR — the note
   * whose text is on screen — or `null` when no note is open. A thunk and not a value, for the same reason
   * `useBrowseComposition.ts` spells every other cross-owner dep of this half as a thunk: the note changes between two
   * openings of one dialog, and a value captured at setup would be the note of the last page load.
   */
  attachmentNoteId: () => string | null;
}

/**
 * P5.11: which attachments the table is showing. `'note'` — the attachments the note on screen links (the filtered
 * read). `'all'` — every attachment of this application, the read this dialog has always made (your answer 4b (a): the
 * unfiltered list as it is today, no filename search). `'none'` — no note is open, so the list is the whole one and
 * there is nothing to switch to.
 */
export type AttachmentsScope = 'note' | 'all' | 'none';

/** What `AttachmentController#listAttachments` answers — the same rows `docs/shapes.sh` counts in
 *  `docs/baseline/auth-shapes-20261018-p4.6-bearer.txt` (`/attachments/list`: 2 rows, 6 keys each). */
export function useAttachments(deps: AttachmentsDeps) {
  const { showNetworkError, insertValue, attachmentNoteId } = deps;

  const attachments = ref<NoteAttachment[]>([]);
  const selectedAttachment = ref<NoteAttachment[]>([]);

  /* P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): WHICH note the table is showing the attachments of, and which
   * scope the user chose. Two refs and not one derived value, because the two are written at different moments:
   * `scopeNoteId` is FIXED when the dialog opens — a note clicked into behind an open dialog must not silently
   * re-filter the table someone is reading — while `attachmentsScope` is the user's own choice. */
  const attachmentsScope = ref<AttachmentsScope>('none');
  const scopeNoteId = ref<string | null>(null);

  /* P5.10 (server-driven pagination): the count of the whole attachment list and the page of it on screen, held by the
   * one helper the three paged tables of this app share (`../table/useServerPage.ts`). */
  const tablePage = useServerPage();

  // Attachments table
  /* P8 ROW `R8.3` GROUP D (2026-11-07): the three headers below ASK the dictionary, and the list became a `computed`
   *  rather than a `ref` for the measured reason `./useHistoryPanel.ts` and `./useFolderHistoryPanel.ts` give: a header
   *  built once at creation time is a header a language press cannot rebuild. `Created At` is NOT a new row -- it is
   *  `history.table.createdDate.label`, the row the two history tables already ask, because 'Created At' is one word and
   *  one row wherever a table prints it. */
  const attachmentsColumns = computed<QTableColumn[]>(() => [
    /* {
          name: 'sha256Signature',
          label: 'SHA256',
          field: (row: NoteAttachment) => row.sha256Signature,
          align: 'left',
          sortable: true
        }, */
    {
      name: 'filename',
      label: msg('attachment.table.filename.label'),
      field: (row: NoteAttachment) => row.filename,
      align: 'left',
    },
    {
      name: 'mimeType',
      label: msg('attachment.table.type.label'),
      field: (row: NoteAttachment) => row.mimeType,
      align: 'left',
    },
    {
      name: 'createDate',
      label: msg('history.table.createdDate.label'),
      field: (row: NoteAttachment) => row.createdAt,
      align: 'left',
    },
  ]);

  const attachmentDialogVisible = ref(false);

  /** `Browse.vue`'s `showAttachmentDialog`, body unchanged except the dropped `any` (see the header): load the
   *  list, clear any previous pick, then open. A failed list opens NO dialog — it raises the network-error
   *  dialog with the fixed copy `'Failed to load attachments'` and leaves the old list in place.
   *
   *  P5.11 added the FIRST two lines below and nothing else to this order: ask which note this dialog is opened for,
   *  decide the scope from the answer (a note open opens on THAT note's attachments, no note open opens on the whole
   *  list as it always did), then load, clear, open in the shipped order. */
  const showAttachmentDialog = async () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 8 debug console.log lines removed here; 0 behavior moved beyond the printing.

    scopeNoteId.value = attachmentNoteId();
    attachmentsScope.value = scopeNoteId.value ? 'note' : 'none';

    try {
      await loadAttachmentPage(0);

      attachmentDialogVisible.value = true;
    } catch (error) {
      console.error('Error loading attachments:', error);

      // The shipped two statements (`networkErrorDialogMessage.value = \`Failed to load attachments\`` then
      // `showNetworkErrorDialog()`) collapse to the `P4.5` idiom: one call that sets the message and opens the
      // dialog, in that order. The copy itself is verbatim (`useAttachments.test.ts` pins it).
      // RE-POINTED 2026-11-07 (`R8.3`, group D): the copy is the row `attachment.load.failed.copy` now -- this file asks
      // it at all THREE failure paths, and `useAttachments.test.ts` pins the row in both languages.
      showNetworkError(msg('attachment.load.failed.copy'));
    }
  };

  /**
   * P5.11: the dialog's own switch between "this note's attachments" and "all attachments".
   *
   * It re-reads PAGE nought on purpose: a user who switches what the table is a list of must not be left on page three
   * of the list they stopped looking at. Same shape as `showAttachmentDialog`'s failure half, deliberately — a switch
   * that cannot be answered raises the same copy the dialog already uses and leaves the table showing what it was
   * showing. A scope of `'none'` — no note open — answers this handler NOTHING, request included.
   */
  const onAttachmentScopeToggle = async () => {
    if (attachmentsScope.value === 'none') {
      return;
    }

    attachmentsScope.value = attachmentsScope.value === 'note' ? 'all' : 'note';

    try {
      await loadAttachmentPage(0);
    } catch (error) {
      console.error('Error loading attachments:', error);

      showNetworkError(msg('attachment.load.failed.copy'));
    }
  };

  /** P5.10: ONE page of the list, the shipped order kept (rows replaced, selection cleared) and the count the pager is
   *  drawn from taken from the same answer. The failure half is left to the caller that owns the dialog copy, which is
   *  why the shipped `catch` above still reads as it always did.
   *
   *  P5.11: the third argument is the note the current scope names, or null for the whole list — the ONLY change to a
   *  read this feature has ever made, and the reason the pin of the unfiltered call now carries an explicit `null`.
   *  A `'none'` scope (no note open) reads the whole list whatever `scopeNoteId` once held.
   */
  const loadAttachmentPage = async (pageNumber: number) => {
    const noteId = attachmentsScope.value === 'note' ? scopeNoteId.value : null;

    const answer = await AttachmentService.listAttachments(pageNumber, TABLE_PAGE_SIZE, noteId);

    attachments.value = answer.content;
    tablePage.loaded(pageNumber, answer.totalElements);
    selectedAttachment.value = [];
  };

  /** P5.10: the table's own pager. A page of a list the user is already looking at does not re-open the dialog, so
   *  this path loads and leaves `attachmentDialogVisible` alone.
   *
   *  **2026-10-31, item 26 ask 5, your word `a` (the FIX): the pager is obeyed only when it asks for a page this table
   *  does not already hold.** Measured live (`C:/msys64/tmp/p5_r176_census.py`, readings `p5_r176_census_readings.txt`)
   *  and attributed by the two calls' own stacks (`C:/msys64/tmp/p5_r183_stack_probe.py`): ONE press of the editor's
   *  `List Attachments` entry asked `GET /api/attachments/list?page=0&size=50&noteId=…` TWICE, byte-identical. The
   *  first is `showAttachmentDialog`'s own `loadAttachmentPage(0)` above. The second is THIS handler, reached because
   *  the answer's `totalElements` lands in `tablePage.total`, which the dialog shows as `:rows-number`, and Quasar
   *  answers a pagination change by emitting `update:pagination` — the dialog re-emits it as `pagination`, and an ask
   *  for the page that was just loaded used to be obeyed with a second, identical request. `tablePage.page` is the page
   *  the last successful load named, so it answers "do we already have it?". A press of a page that is NOT on screen
   *  (Quasar page 2 = backend page 1) is untouched, and the dialog's own switch keeps asking through
   *  `onAttachmentScopeToggle`, which is not this handler. */
  const onAttachmentPagination = async (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

    // The echo names the page the last load answered: the list on screen IS the answer to that ask.
    if (requestedPage === tablePage.page.value) {
      return;
    }

    try {
      await loadAttachmentPage(requestedPage);
    } catch (error) {
      console.error('Error loading attachments:', error);

      showNetworkError(msg('attachment.load.failed.copy'));
    }
  };

  const closeDialogAttachment = () => {
    attachmentDialogVisible.value = false;
  };

  /** `Browse.vue`'s `onRowAttachmentClick`, body unchanged: a row click marks the row (QTable writes
   *  `update:selected`, which the dialog re-emits as `update:selectedAttachment`) and logs. It selects nothing
   *  by itself and inserts nothing — what Insert does with the selection is `insertDialogAttachment` below. */
  const onRowAttachmentClick = (_evt: Event, _row: NoteAttachment, _index: number) => {
    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, owner-ordered console strip): the shipped 'log' the JSDoc above
    // names was this handler's whole body -- a debug row dump, removed by the strip. The no-select / no-insert
    // behavior the JSDoc states stands; the row and index now ride the underscore names QTable's shape needs.
  };

  /**
   * `Browse.vue`'s `insertDialogAttachment`, body unchanged — including two quirks pinned as shipped rather
   *  than fixed: the loop iterates the **selection ref**, not the payload the dialog passed, and the two
   *  Markdown literals spell the download path with the proxy prefix because they are **text the browser will
   *  later request**, not a request this module makes (G44; the same distinction `vditorConfig.ts`'s
   *  `markdownLinkFor` documents for an uploaded file). Image versus link is decided on `mimeType` alone.
   */
  const insertDialogAttachment = (_attachments: NoteAttachment[]) => {
    if (selectedAttachment.value !== null && selectedAttachment.value !== undefined) {
      for (let i = 0; i < selectedAttachment.value.length; i++) {
        const response = selectedAttachment.value[i];

        // `i < selectedAttachment.value.length` bounds this loop, so the read is `NoteAttachment | undefined` for the
        // type checker only. The guard replaces the crash the dropped annotation would have turned into `Cannot read
        // properties of undefined` if the invariant ever failed. The loop still iterates the SELECTION ref - the
        // shipped quirk this file's tests pin: the dialog's payload argument is not what gets inserted.
        if (!response) {
          continue;
        }
        const isImage = response.mimeType && response.mimeType.startsWith('image/');

        if (isImage) {
          insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`, true);
        } else {
          insertValue(`[${response.filename}](/api/attachments/download/${response.sha256Signature})`, false);
        }
      }
    }
  };

  return {
    attachments,
    attachmentsTotal: tablePage.total,
    attachmentsPagination: tablePage.pagination,
    onAttachmentPagination,
    /* P5.11: the two names the dialog's switch is drawn from — the scope, and the one handler that changes it. */
    attachmentsScope,
    onAttachmentScopeToggle,
    selectedAttachment,
    attachmentsColumns,
    attachmentDialogVisible,
    showAttachmentDialog,
    closeDialogAttachment,
    onRowAttachmentClick,
    insertDialogAttachment,
  };
}
