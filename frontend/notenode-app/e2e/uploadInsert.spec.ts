import { expect, test } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import { groupButton, openSignedIn, waitForWrite, WORD } from './helpers/scratch';

/**
 * P6 row 6 option (c) -- stage C's fourth file, and the half of `MASTER_PLAN` sec 10 `P6.5`'s third golden path that
 * `docs/P6-E2E-PLAN.md` section 9 named `e2e/uploadInsert.spec.ts` and that did not exist until now: **upload -> the
 * app's own insert of the markdown link -> read the link in the editor**.
 *
 * HIS WORD, VERBATIM, `ASK 129` (2026-11-10): "Yes, open it with the real upload". Before that word this file did not
 * exist and the harness had made 0 upload request, because `docs/P6-E2E-PLAN.md` section 7 prices the cheaper cut --
 * "assert the insert and the markdown link against a file the app already owns, and add a real upload only on his word".
 * He gave the word, so this file uploads for real, through the app's own control, and 0 cheaper substitute is used.
 *
 * WHAT IT UPLOADS, AND WHY THAT FILE. `public/vditor/dist/images/logo.png` -- 2,050 bytes, `image/png`,
 * `sha256Signature d2163f08c25591736f0357fd90fba62a2c5e25af30a4f47de367b3fcd66b1f9d` (measured at this stop: the backend
 * answers the SAME digest the local file hashes to). It is the vendored Vditor asset the editor itself already serves
 * (`cdn: '/vditor'` in `src/features/editor/useMarkdownEditor.ts`, the copy `scripts/sync-vditor-assets.sh` maintains,
 * git-ignored), the one asset `src/features/editor/vditorConfig.ts`'s own ASK 56 comment counts. The harness creates 0
 * new file and uploads 0 mystery bytes.
 *
 * ONE WRITE, AND IT IS NOT A ROW THIS HARNESS CAN CLEAN UP, SAID PLAINLY AND NOT BURIED. The upload answers 201 with
 * `filename`, `mimeType`, `sizeBytes`, `isDeleted`, `isDuplicated` and `sha256Signature`, and it lands as a row in his
 * attachment store. `docs/P8-PLAN.md` section 97 and `ASK 128` settled the NOTE row; this row has no settlement yet, and
 * the reason is measured, not assumed: the backend DOES offer `DELETE /attachments/softdelete/{sha256}` and
 * `PATCH /attachments/restore/{sha256}` (`NoteAttachmentController.java`), but 0 frontend path calls them --
 * `src/api/endpoints/attachmentService.ts` carries `listAttachments` ALONE, and `src/features/attachments/AttachmentDialog.vue`
 * paints only Close, the scope toggle and Insert. So there is no control in this application for a harness to press, and
 * this hand issues 0 request behind the app's back. The row therefore stands LIVE, and a second run of this file hits the
 * app's OWN duplicate branch (`isDuplicated: true`, `editor.upload.duplicate.copy`, and `uploadSuccess` inserts in BOTH
 * branches) -- so the file costs one attachment row in total, not one per run.
 *
 * NO NOTE IS OPENED HERE, AND THAT IS A MEASURED CHOICE AND NOT A SHORTCUT. `src/features/editor/noteReadOnly.ts` makes a
 * delete-marked note's editor READ-ONLY and `useMarkdownEditor.ts` REFUSES an insert into it (`refuseInsert`), and the
 * scratch note `ZZ E2E Note` stands delete-marked between runs by the owner's word ("Yes it is ok, leave it", `ASK 128`).
 * Opening it would ask this file to prove a refusal the app already pins in unit tests instead of the upload. So the flow
 * runs on the editor the browse page mounts for itself (`onMounted` builds it with the value `msg('history.preview.loading.copy')`),
 * which is EDITABLE, and 0 row of `ZZ E2E` is touched here -- 0 create, 0 save, 0 delete, 0 restore. The save half of the
 * path is proven in `e2e/noteSave.spec.ts`, and the "List Attachments" dialog and its Insert button are NOT covered by
 * this file; that is named and not smoothed over.
 */

const UPLOAD_FILE = 'public/vditor/dist/images/logo.png';

interface UploadAnswer {
  filename?: string;
  mimeType?: string;
  sha256Signature?: string;
  sizeBytes?: number;
  isDuplicated?: boolean;
}

test.use(SIGNED_IN_USE);

test('the editor uploads a file the app already owns and inserts the markdown link the app builds', async ({
  page,
}) => {
  await openSignedIn(page);

  // MEASURED AT THIS STOP, and it is the reason the order below is what it is: at `domcontentloaded` the editor is NOT
  // there yet -- a read of `#vditor input[type="file"]` and of `#vditor .vditor-ir .vditor-reset` answered 0 / null, because
  // `useMarkdownEditor.ts` builds Vditor in `onMounted` and the mount completes later. The assertion first, the press
  // second: `toBeVisible` waits for the mount, and a locator read taken before it is a read of nothing.
  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();
  await expect(groupButton(page, WORD.groupNote)).toBeVisible();

  // 'Loading' and not '# Loading': Vditor's IR markup splits the heading marker `# ` from the words, and innerText joins
  // them with the inserted text in between. Read at this stop: `# ![logo.png](/api/attachments/download/<sha>)Loading`.
  await expect(editor).toContainText('Loading');

  // Vditor's OWN upload control (`vditorConfig.ts`'s `upload` entry, field name `file`, `multiple: false`, `accept`
  // including `image/*`) draws the file input the user would press. The wait is registered BEFORE the press, as every
  // other write in this harness is: the address is `/api/attachments/upload` -- the literal `UPLOAD_URL` in
  // `vditorConfig.ts`, which carries the `/api` prefix itself because Vditor posts this one and `src/api/client.ts` is
  // not in the path (G44).
  const upload = page.locator('#vditor input[type="file"]').first();

  await expect(upload).toBeVisible();

  const uploaded = waitForWrite(page, 'POST', '/api/attachments/upload');

  await upload.setInputFiles(UPLOAD_FILE);

  const uploadAnswer = await uploaded;

  // The answer is read as the APP's answer -- its status and its own body fields. 0 header, 0 cookie, 0 token, 0 storage
  // state: what is read is what the backend says about the file.
  expect(uploadAnswer.status()).toBe(201);

  const answer = (await uploadAnswer.json()) as UploadAnswer;

  expect(answer.filename).toBe('logo.png');
  expect(answer.mimeType).toBe('image/png');
  expect(answer.sizeBytes).toBe(2050);
  expect(typeof answer.sha256Signature).toBe('string');

  const signature = answer.sha256Signature ?? '';

  expect(signature.length).toBe(64);

  // THE INSERT: `src/features/editor/vditorConfig.ts`'s `markdownLinkFor` answers a Markdown IMAGE link for an `image/*`
  // upload, and `uploadSuccess` hands it to `insertMarkdown` -> `useMarkdownEditor.ts`'s `insertValue`. The app's own
  // Notify is the other half of that callback (`editor.upload.saved.copy`, or its duplicate twin).
  await expect(editor).toContainText(`/api/attachments/download/${signature}`);
  await expect(editor).toContainText('![logo.png]');
});
