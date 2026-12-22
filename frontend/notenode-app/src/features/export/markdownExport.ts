import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

import type { Note } from '../../models/Note';

/**
 * P8 ROW `R8.2` HALF 1 (2026-11-06, `docs/P8-PLAN.md` section 2): the single-note Markdown export, browser
 * half only - no ZIP library, no dependency, no request, no backend.
 *
 * WHAT IS PINNED:
 *  - The body is `currentNote.content` AS THE BACKEND WROTE IT (handed to the store untouched by
 *    `useMarkdownEditor.ts`'s `loadRowContent`). `contentBaseline` weighed and REJECTED: all four of its writes
 *    are Vditor's own round-trip, and half 2 builds its ZIP in the backend out of the stored row, so a `.md`
 *    from the baseline would answer one note with two different texts. After a save the two fields hold the
 *    same string anyway.
 *  - Unsaved keystrokes are NOT exported: they live only in the Vditor instance, behind `getValue()`, which the
 *    note features keep away from on purpose; this file asks the store for the row, never the instance.
 *  - The title is NOT a heading: it goes into the FILE NAME (`exportFileNameFor`). A note this app creates
 *    starts with `content: ''` (`../note/useNoteConfirmHandlers.ts:107`), so a body heading would invent bytes
 *    the row does not hold. An empty note exports an empty `.md` - pinned, not left to be discovered.
 *  - Attachments and the ZIP are NOT here: ruling "(A)" (2026-11-06), the backend builds the ZIP. Half 2's
 *    manifest names every attachment and rewrites each link; a single downloaded note has no room for a second
 *    file, so THIS file's attachment links still resolve only inside the running application. That named
 *    asymmetry is pinned in `backend/.../service/NoteExportAttachments.java` and `NoteExportServiceTest`.
 *  - This file holds NO flag read and NO store read: the entry reaching it sits LAST IN THE `Note` GROUP of
 *    `../ui/menuGroups.ts` (owner ruling "Put the export in the Note menu", 2026-11-06), which holds the one
 *    read of `VITE_FEATURE_MARKDOWN_EXPORT`; `../ui/useMenu.ts` hands it the note. `src/flags.test.ts` pins
 *    the absence, this comment included.
 */

/** What the downloaded file's MIME type is asked for. `text/markdown` is the type the `Web Machine` MIME registry
 *  records for `.md`; a Blob with no type at all is what makes a browser guess. */
export const MARKDOWN_BLOB_TYPE = 'text/markdown;charset=utf-8';

/** The file name cap, pinned against a value: `note.title` is `character varying(255)`
 *  (`setup/sql/createSchema.SQL:327`), a file name cap is commonly 255 BYTES, a 255-character multi-byte title is
 *  more bytes than that, and a browser adds a `" (1)"` suffix on collision. 200 characters leaves room for `.md`,
 *  that suffix and a name that is not all ASCII. */
export const EXPORT_TITLE_MAX_CHARS = 200;

/** The name an export falls back to when the title carries nothing a file name can hold. */
export const UNTITLED_EXPORT_BASE = 'note';

/** The refusal this feature owns: no note on screen means nothing to export, and it says so instead of
 *  downloading an empty file for a note the user never opened - same reason as the save path's refusals, an
 *  entry that looks live and answers a silence is what ask 29 exists to remove. The SPELLING is not owned here:
 *  since `R8.3` GROUP E (2026-11-07) it is the row `export.note.none.copy` of `src/i18n/messages.ts`, asked at
 *  CALL time, because a const read at import time is a word no language press can move. */
/** Characters a file name may not carry on at least one of the platforms this app runs on (`\ / : * ? " < > |`,
 *  plus every control character), each RUN of them collapsed to a single `-` so `a//b` is one gap and not three. */
const ILLEGAL_FILE_NAME_CHARS = /[\\/:*?"<>|\u0000-\u001f]+/g;

/** Leading and trailing dots and spaces. A leading dot hides the file on a POSIX filesystem and `..` is a path
 *  rather than a name; Windows drops a trailing dot or space, so the name asked for and the name that arrives
 *  would be two different things. */
const NAME_EDGES = /^[.\s]+|[.\s]+$/g;

/** The file name this note's title can safely become. The title is a required column (`createSchema.SQL:327`
 *  declares it `NOT NULL`), so there is no null here - an empty string is what the fallback below is for. */
export function exportFileNameFor(note: Note): string {
  const cleaned = note.title
    .replace(ILLEGAL_FILE_NAME_CHARS, '-')
    .replace(NAME_EDGES, '')
    .slice(0, EXPORT_TITLE_MAX_CHARS)
    .replace(/[.\s]+$/, '');

  return `${cleaned.length === 0 ? UNTITLED_EXPORT_BASE : cleaned}.md`;
}

/** The body, VERBATIM: no heading, no front matter, no re-serialising - the same bytes the row holds, which is
 *  what lets half 2's backend ZIP and this file agree about one note. */
export function markdownBodyFor(note: Note): string {
  return note.content;
}

/** THE ONE BROWSER HALF. An object URL rather than a `data:` URL because a note is text of any length and a
 *  `data:` URL is capped by the browser's own address limits; the anchor's `download` attribute rather than a
 *  navigation because a navigation would leave the app. The anchor is mounted before the click and taken out
 *  after it - a detached anchor is the case a browser may ignore - and the URL is revoked in the `finally`,
 *  because an unreleased object URL is held until the page is reloaded. */
export function downloadMarkdownFile(fileName: string, body: string): void {
  const objectUrl = URL.createObjectURL(new Blob([body], { type: MARKDOWN_BLOB_TYPE }));

  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** The one action the menu entry calls. A function of the NOTE it is handed, not of a store: the caller
 *  (`../ui/useMenu.ts`) reads `editorStore.currentNote` when the entry is pressed, so this file holds no
 *  store and no flag, and a test can hand it any row. */
export function exportNoteToMarkdown(note: Note | null | undefined): void {
  if (note === null || note === undefined) {
    console.warn('exportNoteToMarkdown - there is no note on screen, nothing was exported');
    Notify.create({ type: 'negative', message: msg('export.note.none.copy'), timeout: 5000 });
    return;
  }

  downloadMarkdownFile(exportFileNameFor(note), markdownBodyFor(note));
}
