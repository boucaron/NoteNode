import { computed, ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { AttachmentService } from '../../api/endpoints/attachmentService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import { useServerPage } from '../table/useServerPage';
import type { NoteAttachment } from '../../models/NoteAttachment';

/**
 * The Attachments feature and the dialog it renders (`./AttachmentDialog.vue`): P4.7 moved both out of
 * `Browse.vue` as one piece (docs/P4-PLAN.md §E.1 `P4.7` row) -- a move, not a rewrite: the same order of
 * writes (written once, at `showAttachmentDialog`), the same three columns, the same commented-out
 * `sha256Signature` column that has never been rendered.
 *
 * `AttachmentDialog.vue` is a pure renderer: no state, no request, only the `update:selectedAttachment` /
 * `row-click` / `insert` / `close` emits, each landing in the handler here that owns the list and the
 * selection. The list is `AttachmentService.listAttachments()` on the shared client (D16, G44); Insert
 * reaches the editor through `insertValue`, the port `P4.6`'s composable exposes (`noteEditorPort.ts`),
 * never by holding a Vditor instance.
 *
 * D9 (docs/P4-PLAN.md §A) cleared the app's last explicit `any` here: `showAttachmentDialog`'s
 * `catch (error: any)` -- the handler never reads a member off `error`, so the annotation was dropped,
 * `useUnknownInCatchVariables` (on through `strict: true`) types it `unknown`, and the count reaching
 * zero is what made the flip of `@typescript-eslint/no-explicit-any` to `error` safe in `eslint.config.mjs`.
 */
export interface AttachmentsDeps {
  /** `Browse.vue`'s `showNetworkErrorDialog(message?)`: the shared network-error dialog and its message ref. */
  showNetworkError: (message?: string) => void;
  /** `useMarkdownEditor`'s `insertValue(markdown, render)`: Vditor's own, with the flag the dialog's Insert
   *  button passes — `true` for an image link, `false` for a plain one. */
  insertValue: (markdown: string, render: boolean) => void;
  /** P5.11 (docs/P5-PLAN.md section 6 row 7): the note the dialog is opened FOR, or `null` when no note is
   *  open. A thunk, like every cross-owner dep of this half in `useBrowseComposition.ts`: the note changes
   *  between two openings of one dialog, and a value captured at setup is the note of the last page load. */
  attachmentNoteId: () => string | null;
}

/** P5.11: which attachments the table shows. `'note'` -- those the note on screen links (the filtered read).
 *  `'all'` -- every attachment of this application, the read this dialog always made: the unfiltered list, no
 *  filename search. `'none'` -- no note is open: the list is the whole one and there is nothing to switch to. */
export type AttachmentsScope = 'note' | 'all' | 'none';

/** What `AttachmentController#listAttachments` answers — the `NoteAttachment` rows `docs/shapes.sh` counts for
 *  `/attachments/list` in `docs/baseline/auth-shapes-20261018-p4.6-bearer.txt`. */
export function useAttachments(deps: AttachmentsDeps) {
  const { showNetworkError, insertValue, attachmentNoteId } = deps;

  const attachments = ref<NoteAttachment[]>([]);
  const selectedAttachment = ref<NoteAttachment[]>([]);

  /* P5.11 (docs/P5-PLAN.md section 6 row 7): WHICH note the table lists, and the scope the user chose.
   * Two refs, not one derived value: they are written at different moments. `scopeNoteId` is FIXED when
   * the dialog opens -- a note clicked into behind an open dialog must not re-filter the table someone is
   * reading -- while `attachmentsScope` is the user's own choice. */
  const attachmentsScope = ref<AttachmentsScope>('none');
  const scopeNoteId = ref<string | null>(null);

  /* P5.10 (server-driven pagination): the count of the whole list and the page of it on screen, held by
   * `../table/useServerPage.ts`, the one helper the three paged tables of this app share. */
  const tablePage = useServerPage();

  /* Attachments table. P8 ROW `R8.3` GROUP D: the three headers below ASK the dictionary, and the list is a
   * `computed`, not a `ref` -- `./useHistoryPanel.ts` and `./useFolderHistoryPanel.ts` measure why: a header
   * built once at creation time is a header no language press can rebuild. The third header reuses
   * `history.table.createdDate.label`, the row the two history tables already ask: one word, one row. */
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

  /** `Browse.vue`'s `showAttachmentDialog`, body unchanged except the dropped `any` (see the header). THE
   *  ORDER OF WRITES, written once here and pointed at from below: scope from `attachmentNoteId()` (P5.11's
   *  only addition), list loaded, previous pick cleared, dialog opened last. A failed list opens NO dialog:
   *  the fixed copy goes to the network-error dialog and the old list stands -- the rule shared by the
   *  failure half of every read below. */
  const showAttachmentDialog = async () => {
    // REMAINS row 3 item 3 (console strip): the debug console.log lines left; 0 behavior moved beyond them.
    scopeNoteId.value = attachmentNoteId();
    attachmentsScope.value = scopeNoteId.value ? 'note' : 'none';

    try {
      await loadAttachmentPage(0);

      attachmentDialogVisible.value = true;
    } catch (error) {
      console.error('Error loading attachments:', error);

      // The shipped two statements (set the dialog's message, then open it) collapse to the `P4.5` idiom: one
      // call that sets the copy and opens the dialog, in that order. `R8.3` GROUP D moved the copy to the row
      // `attachment.load.failed.copy`, asked at each failure path; its two languages sit in `messages.ts`.
      showNetworkError(msg('attachment.load.failed.copy'));
    }
  };

  /** P5.11: the dialog's own switch between "this note's attachments" and "all attachments". It re-reads PAGE
   *  nought: whoever switches what the table lists must not be left on page three of the list they stopped
   *  looking at. A switch that cannot be answered follows the failure rule at `showAttachmentDialog`. `'none'`
   *  (no note open) answers this handler NOTHING, request included. */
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

  /** P5.10: ONE page of the list, the write order `showAttachmentDialog` names, the count the pager is drawn
   *  from taken from the same answer. The failure half is left to the caller that owns the dialog copy, which
   *  is why each `catch` still reads as it always did.
   *
   *  P5.11: the third argument is the note the current scope names, or null for the whole list -- the only
   *  change to this feature's one read, and a `'none'` scope names the whole list whatever `scopeNoteId` held. */
  const loadAttachmentPage = async (pageNumber: number) => {
    const noteId = attachmentsScope.value === 'note' ? scopeNoteId.value : null;

    const answer = await AttachmentService.listAttachments(pageNumber, TABLE_PAGE_SIZE, noteId);

    attachments.value = answer.content;
    tablePage.loaded(pageNumber, answer.totalElements);
    selectedAttachment.value = [];
  };

  /** P5.10: the table's own pager. A page of a list the user is already looking at does not re-open the
   *  dialog, so this path loads and leaves `attachmentDialogVisible` alone.
   *
   *  THE RULE (item 26 ask 5): obey the pager only when it asks for a page this table does not already hold.
   *  Measured live, then traced through both call stacks: ONE press of the editor's `List Attachments` entry
   *  asked `GET /api/attachments/list?page=0&size=50&noteId=…` TWICE, byte-identical -- `showAttachmentDialog`'s
   *  own `loadAttachmentPage(0)` first, THIS handler second, because showing the answer's `totalElements` as
   *  `:rows-number` makes Quasar emit `update:pagination`, which the dialog re-emits as `pagination`: the page
   *  that had just loaded is asked again. `tablePage.page` is the page the last successful load named, so it
   *  answers "do we already have it?". THE GUARD REFUSES A PAGE, IT DOES NOT MUTE THE PAGER: a press for a
   *  page NOT on screen (Quasar page 2 = backend page 1) still loads, and the dialog's own switch keeps asking
   *  through `onAttachmentScopeToggle`, which is not this handler. */
  const onAttachmentPagination = async (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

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
   *  `update:selected`, which the dialog re-emits as `update:selectedAttachment`); it selects nothing and
   *  inserts nothing -- Insert's use of the selection is `insertDialogAttachment` below. */
  const onRowAttachmentClick = (_evt: Event, _row: NoteAttachment, _index: number) => {
    // Old truth (REMAINS row 3 item 3, console strip): the shipped body was one debug row dump. The no-select
    // / no-insert behavior stands; the row and index ride the underscore names QTable's shape needs.
  };

  /** `Browse.vue`'s `insertDialogAttachment`, body unchanged -- two quirks pinned as shipped rather than
   *  fixed: the loop iterates the **selection ref**, not the payload the dialog passed (so the payload is
   *  never what gets inserted); and the two Markdown literals carry the proxy prefix because they are
   *  **text a browser will later request**, not a request this module makes (G44, as `vditorConfig.ts`'s
   *  `markdownLinkFor` states for an uploaded file). Image versus link is decided on `mimeType` alone. */
  const insertDialogAttachment = (_attachments: NoteAttachment[]) => {
    if (selectedAttachment.value !== null && selectedAttachment.value !== undefined) {
      for (let i = 0; i < selectedAttachment.value.length; i++) {
        const response = selectedAttachment.value[i];

        // The loop bound makes the read `NoteAttachment | undefined` for the type checker only; the guard
        // stands where the `Cannot read properties of undefined` crash would otherwise land.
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
