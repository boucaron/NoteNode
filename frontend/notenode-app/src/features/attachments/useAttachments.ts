import { ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { AttachmentService } from '../../api/endpoints/attachmentService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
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
}

/** What `AttachmentController#listAttachments` answers — the same rows `docs/shapes.sh` counts in
 *  `docs/baseline/auth-shapes-20261018-p4.6-bearer.txt` (`/attachments/list`: 2 rows, 6 keys each). */
export function useAttachments(deps: AttachmentsDeps) {
  const { showNetworkError, insertValue } = deps;

  const attachments = ref<NoteAttachment[]>([]);
  const selectedAttachment = ref<NoteAttachment[]>([]);

  /* P5.10 (server-driven pagination): the count of the whole attachment list and the page of it on screen, held by the
   * one helper the three paged tables of this app share (`../table/useServerPage.ts`). */
  const tablePage = useServerPage();

  // Attachments table
  const attachmentsColumns = ref<QTableColumn[]>([
    /* {
          name: 'sha256Signature',
          label: 'SHA256',
          field: (row: NoteAttachment) => row.sha256Signature,
          align: 'left',
          sortable: true
        }, */
    {
      name: 'filename',
      label: 'Filename',
      field: (row: NoteAttachment) => row.filename,
      align: 'left',
    },
    {
      name: 'mimeType',
      label: 'Type',
      field: (row: NoteAttachment) => row.mimeType,
      align: 'left',
    },
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: NoteAttachment) => row.createdAt,
      align: 'left',
    },
  ]);

  const attachmentDialogVisible = ref(false);

  /** `Browse.vue`'s `showAttachmentDialog`, body unchanged except the dropped `any` (see the header): load the
   *  list, clear any previous pick, then open. A failed list opens NO dialog — it raises the network-error
   *  dialog with the fixed copy `'Failed to load attachments'` and leaves the old list in place. */
  const showAttachmentDialog = async () => {
    console.log('showAttachmentDialog');

    try {
      await loadAttachmentPage(0);

      attachmentDialogVisible.value = true;
    } catch (error) {
      console.error('Error loading attachments:', error);

      // The shipped two statements (`networkErrorDialogMessage.value = \`Failed to load attachments\`` then
      // `showNetworkErrorDialog()`) collapse to the `P4.5` idiom: one call that sets the message and opens the
      // dialog, in that order. The copy itself is verbatim (`useAttachments.test.ts` pins it).
      showNetworkError('Failed to load attachments');
    }
  };

  /** P5.10: ONE page of the list, the shipped order kept (rows replaced, selection cleared) and the count the pager is
   *  drawn from taken from the same answer. The failure half is left to the caller that owns the dialog copy, which is
   *  why the shipped `catch` above still reads as it always did. */
  const loadAttachmentPage = async (pageNumber: number) => {
    const answer = await AttachmentService.listAttachments(pageNumber, TABLE_PAGE_SIZE);

    attachments.value = answer.content;
    tablePage.loaded(pageNumber, answer.totalElements);
    selectedAttachment.value = [];
  };

  /** P5.10: the table's own pager. A page of a list the user is already looking at does not re-open the dialog, so
   *  this path loads and leaves `attachmentDialogVisible` alone. */
  const onAttachmentPagination = async (payload: { page?: number }) => {
    try {
      await loadAttachmentPage(tablePage.requestedPage(payload));
    } catch (error) {
      console.error('Error loading attachments:', error);

      showNetworkError('Failed to load attachments');
    }
  };

  const closeDialogAttachment = () => {
    attachmentDialogVisible.value = false;
  };

  /** `Browse.vue`'s `onRowAttachmentClick`, body unchanged: a row click marks the row (QTable writes
   *  `update:selected`, which the dialog re-emits as `update:selectedAttachment`) and logs. It selects nothing
   *  by itself and inserts nothing — what Insert does with the selection is `insertDialogAttachment` below. */
  const onRowAttachmentClick = (_evt: Event, row: NoteAttachment, _index: number) => {
    console.log('onRowAttachmentClick = ' + JSON.stringify(row));
  };

  /**
   * `Browse.vue`'s `insertDialogAttachment`, body unchanged — including two quirks pinned as shipped rather
   *  than fixed: the loop iterates the **selection ref**, not the payload the dialog passed, and the two
   *  Markdown literals spell the download path with the proxy prefix because they are **text the browser will
   *  later request**, not a request this module makes (G44; the same distinction `vditorConfig.ts`'s
   *  `markdownLinkFor` documents for an uploaded file). Image versus link is decided on `mimeType` alone.
   */
  const insertDialogAttachment = (attachments: NoteAttachment[]) => {
    console.log('insertDialogAttachment');
    console.log('attachments = ' + JSON.stringify(attachments));

    if (selectedAttachment.value !== null && selectedAttachment.value !== undefined) {
      for (let i = 0; i < selectedAttachment.value.length; i++) {
        console.log(' attachment = ' + JSON.stringify(selectedAttachment.value[i]));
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
          console.log('isImage true');
          insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`, true);
        } else {
          console.log('isImage false');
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
    selectedAttachment,
    attachmentsColumns,
    attachmentDialogVisible,
    showAttachmentDialog,
    closeDialogAttachment,
    onRowAttachmentClick,
    insertDialogAttachment,
  };
}
