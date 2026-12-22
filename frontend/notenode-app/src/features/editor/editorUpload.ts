/* THE UPLOAD HOOKS -- the second thing the `P4.6` row names -- split off `./vditorConfig.ts` 2026-12-22 (the
   250-line aim pass, the third split of the feature): the upload options Vditor is handed, the answer's shape,
   the two Markdown builders and the `success` / `error` callbacks. Vditor posts this upload ITSELF: not an
   apiClient request, so the Vite proxy prefix stays part of the literal (G44: `/api` is the proxy's;
   `scripts/shapes.sh` never sees this path, and no gate can). The bars that carry the `upload` button live in
   `./editorToolbar.ts`; `vditorConfig.test.ts` pins the upload options as data. */

import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

/* The upload hooks -- the second thing the `P4.6` row names: the upload `success` callback that inserts
   Markdown. Vditor posts this upload ITSELF: not an apiClient request, so the Vite proxy prefix stays part
   of the literal (G44: `/api` is the proxy's; `scripts/shapes.sh` never sees this path, and no gate can). */
export const UPLOAD_URL = '/api/attachments/upload';
/** Vditor's default field name is `file[]`; this app sends one field named `file`, and `multiple: false`. */
export const UPLOAD_FIELD_NAME = 'file';
export const UPLOAD_MULTIPLE = false;
/** "1 GB limit for testing", the literal `Browse.vue` wrote. `accept` below is verbatim too. */
export const UPLOAD_MAX_BYTES = 1000 * 1024 * 1024;
export const UPLOAD_ACCEPT =
  'image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,audio/*,video/*';

/** What `AttachmentController` answers for an upload: the fields the callback reads, plus `isDuplicated`, which
 *  decides the Notify copy. Typed loosely on purpose: the callback must survive a body it cannot parse. */
export interface UploadResult {
  filename: string;
  mimeType?: string;
  sha256Signature?: string;
  isDuplicated?: boolean;
}

/** `JSON.parse` the answer, keeping `Browse.vue`'s fallback for an answer that is already an object. */
export function parseUploadResponse(responseText: unknown): UploadResult {
  return (typeof responseText === 'string' ? JSON.parse(responseText) : responseText) as UploadResult;
}

/** An upload is inserted as a Markdown image when it is an image, and as a plain link otherwise. */
export function isImageUpload(result: UploadResult): boolean {
  return Boolean(result.mimeType && result.mimeType.startsWith('image/'));
}

/** The Markdown the editor gets. Again a literal with the proxy prefix: it is text the browser will later
 *  request through Vite, not a request this module makes. */
export function markdownLinkFor(result: UploadResult): string {
  const link = `/api/attachments/download/${result.sha256Signature}`;

  return isImageUpload(result) ? `![${result.filename}](${link})` : `[${result.filename}](${link})`;
}

/**
 * The `success` callback, as a factory so the insert can be handed the live instance. `_vditor` is
 * Vditor's own first argument (`IUpload.success(editor, msg)`, `vditor/dist/types`) and this callback never
 * used it -- the insert went to the instance ref, which `insertMarkdown` now stands for; the underscore is
 * the eslint-blessed "intentionally unused" style (`eslint.config.mjs`).
 */
export function uploadSuccess(insertMarkdown: (markdown: string) => void) {
  return (_vditor: HTMLPreElement, responseText: string) => {
    try {
      // 2026-12-19 console strip (REMAINS row 3 item 3, owner-ordered): 5 debug console.log lines removed here; 0 behavior moved beyond the printing.
      const response = parseUploadResponse(responseText); // fallback if already an object
      const isImage = isImageUpload(response);
      if (response?.isDuplicated) {
        Notify.create({
          type: 'positive',
          message: msg('editor.upload.duplicate.copy'),
        });
      } else {
        Notify.create({
          type: 'positive',
          message: msg('editor.upload.saved.copy'),
        });
      }

      // Two branches because that is what the original was; both insert the same way.
      if (isImage) {
        insertMarkdown(markdownLinkFor(response));
      } else {
        insertMarkdown(markdownLinkFor(response));
      }
    } catch (err) {
      console.error('Invalid response from upload API:', responseText, err);
    }
  };
}

/** The `error` callback, verbatim. */
export function uploadFailure(msg: string): void {
  console.error('Upload failed:', msg);
}
