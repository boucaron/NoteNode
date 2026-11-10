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

/**
 * STEP 16 OF THE 22-STEP MANUAL WALK -- "upload the same file again" -- ADDED AT THE OWNER'S NEXT WORD.
 *
 * `ASK 135` (2026-11-11) asked which of the write rows the read-only slice left standing should open next, recommended
 * THIS one because it is the only remaining row that costs the owner's database 0 new row, and his word, verbatim, was
 * **"Ok do it"**. `docs/P6-E2E-PLAN.md` section 4's flow 3 and `docs/baseline/smoke-ui.md` step 16 both name the row; 0
 * assertion in this repository read it until now.
 *
 * WHAT WAS MEASURED BEFORE ANY LINE OF THIS TEST WAS WRITTEN (`C:/msys64/tmp/p8_r1106_step16_probe.cjs`, output
 * `C:/msys64/tmp/p8_r1106_probe_out.txt`, measure-only, Playwright's own headless Chrome, 0 act against the owner's
 * Firefox door). In order: the app answers **201** for BOTH uploads; BOTH answers carry **`isDuplicated: true`** -- even
 * the FIRST post of this probe, because the row this harness already owns (`logo.png`, LIVE, ruled "leave it" at
 * `ASK 130`) is already in the store; the `sha256Signature` is the same 64 hex digits both times; the app paints a
 * Quasar Notify at **`.q-notification`** with `bg-positive` and the message element `.q-notification__message` reading
 * **`editor.upload.duplicate.copy`** (en: "File already exists, using existing entry"); the editor carries the markdown
 * link AGAIN after the second upload -- **2** `![logo.png]` links and no more -- because `vditorConfig.ts`'s
 * `uploadSuccess` inserts in BOTH branches; and the app's own `List Attachments` read after the two uploads answers
 * **15 rows, 1 row carrying `logo.png`, pager "1-15 of 15"** -- 0 new row, re-read and not inherited.
 * `WRITES_SEEN` for the whole probe: **2 `POST` to `/api/attachments/upload` and 0 other non-`GET`** (the probe prints
 * method + full URL; this test's own census drops the origin, said below).
 *
 * WHAT THIS TEST DOES NOT SAY. It makes 0 claim about a rendered `<img>` (measured at the step-17 stop: **0 `<img>`**
 * appears under `#vditor` after an insert -- IR mode keeps the markdown source), and 0 claim about a NEW row: it asserts
 * the duplicate branch, which is the app's own deduplication by digest, and it re-reads the count through the app's own
 * dialog and not through the store behind it. The named limit of the probe above: 0 conclusion is drawn about what the
 * backend does internally with a duplicate -- only what the app answers and paints is asserted.
 */
const DUPLICATE_COPY = 'File already exists, using existing entry';

/** `common.button.close.label` (en), the same local word `e2e/uiRead.spec.ts` declares. Declared HERE and not imported:
 *  this file's committed import line names 5 helpers and 0 dialog helper, and committed text is not rewritten to add an
 *  import a later row needs -- so the dialog is scoped by Quasar's own visible class, which is what `openDialog` is. */
const CLOSE = 'Close';

test("the same file uploaded a second time answers the app's own duplicate copy and costs 0 new attachment row", async ({
  page,
}) => {
  // THE WRITE CENSUS, same shape as `e2e/uiRead.spec.ts`'s: method and path only, 0 query, 0 body, 0 header, 0 cookie.
  // This file is NOT a 0-write file -- the app's own upload is the point of it -- so the census here names WHICH writes
  // this test makes, and asserts there are no others.
  const writes: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      // Method and PATH -- the origin is stripped here because the claim this file makes is about which of the app's OWN
      // endpoints was posted to, and a census that carries `localhost:5173` is a claim about the port the harness
      // happened to run on. A regex and not `new URL()`: this file's own tsconfig project (`tsconfig.node.json`) types 0
      // DOM and 0 Node globals beyond Playwright's, so `URL` is not a name it knows -- measured as TS2304 at this stop.
      const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');

      writes.push(`${request.method()} ${path}`);
    }
  });

  await openSignedIn(page);

  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();

  const uploadInput = page.locator('#vditor input[type="file"]').first();

  await expect(uploadInput).toBeVisible();

  // THE FIRST POST OF THIS TEST IS ITSELF A DUPLICATE, and that is a measured fact and not a shortcut: the row is LIVE
  // by the owner's ruling, so `isDuplicated` is `true` on the first answer as well as on the second.
  const first = waitForWrite(page, 'POST', '/api/attachments/upload');

  await uploadInput.setInputFiles(UPLOAD_FILE);

  const firstAnswer = await first;

  await expect(firstAnswer.status()).toBe(201);

  const firstBody = (await firstAnswer.json()) as UploadAnswer;

  expect(firstBody.filename).toBe('logo.png');
  expect(firstBody.isDuplicated).toBe(true);

  // THE APP'S OWN WORD, read off the Notify it paints -- `vditorConfig.ts`'s `uploadSuccess` picks the copy on
  // `isDuplicated` alone, and both branches are `type: 'positive'`.
  const notify = page.locator('.q-notification__message');

  await expect(notify.first()).toHaveText(DUPLICATE_COPY);

  // STEP 16 PROPER: THE SAME FILE, A SECOND TIME.
  const second = waitForWrite(page, 'POST', '/api/attachments/upload');

  await uploadInput.setInputFiles(UPLOAD_FILE);

  const secondAnswer = await second;

  await expect(secondAnswer.status()).toBe(201);

  const secondBody = (await secondAnswer.json()) as UploadAnswer;

  expect(secondBody.isDuplicated).toBe(true);
  expect(secondBody.sha256Signature).toBe(firstBody.sha256Signature);

  await expect(notify.first()).toHaveText(DUPLICATE_COPY);

  // BOTH BRANCHES INSERT -- measured: the editor carries TWO of the app's own links after the second upload, and no
  // third. 0 Save is pressed here, so both links stay UNSAVED text and 0 note row moves.
  const editorText = await editor.innerText();

  expect((editorText.match(/!\[logo\.png\]/g) ?? []).length).toBe(2);

  // THE APP'S OWN LIST READ, pressed through the app's own control: the duplicate cost 0 row.
  const listRead = page.waitForResponse((response) => response.url().includes('/api/attachments/list'));

  await page.locator('#vditor button[data-type="sponsor"]').first().click();

  await expect((await listRead).status()).toBe(200);

  const dialog = page.locator('.q-dialog:visible');

  await expect(dialog.getByRole('row').filter({ hasText: 'logo.png' })).toHaveCount(1);

  await dialog.getByRole('button', { name: CLOSE, exact: true }).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  // THE CENSUS, named and not hidden: 2 upload posts, 0 anything else.
  expect(writes).toEqual(['POST /api/attachments/upload', 'POST /api/attachments/upload']);
});
