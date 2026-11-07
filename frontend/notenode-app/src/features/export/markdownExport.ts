import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

import type { Note } from '../../models/Note';

/**
 * P8 ROW `R8.2` HALF 1 (2026-11-06, `docs/P8-PLAN.md` section 2's `R8.2` row) - the single-note Markdown export.
 * The owner's words that opened the row, verbatim: "First let's focus on the export, you can export a note as md, you
 * can export a tree/note as a zip containing the hierarchy and the notes. The additional work is to export the
 * attachments, those can be huge." Then "A.", ruling where the ZIP is built: the BACKEND. That ruling lands later;
 * this file is the half that needs no ZIP library, no dependency, no request and no backend.
 *
 * WHAT IT EXPORTS, and the ruling that chose it. The body is `currentNote.content` - the text of the row AS THE
 * BACKEND WROTE IT, handed to the store untouched by `useMarkdownEditor.ts`'s `loadRowContent` (:200-209) and replaced
 * only by a save that actually happened (:306). The alternative this stop weighed and rejected is `contentBaseline`:
 * all four of its writes come from `vditorInstance.getValue()` (the first build's `after()` :168-171, `loadRowContent`
 * :207, `writeContent` :225-227, the save path :266), so it is Vditor's own Markdown round-trip of the note rather than
 * the stored text - and half 2 builds its ZIP in the backend out of the stored row, so a `.md` written from the
 * baseline would answer one note with two different texts. After a save the two fields hold the same string anyway
 * (`setCurrentNote(written)` carries `written.content`), which is why the stored text is never the staler choice.
 *
 * WHAT IT DOES NOT EXPORT, so nobody reads a silence as a promise.
 *  - **Unsaved keystrokes.** They live only in the Vditor instance, behind `getValue()`, which `useMarkdownEditor.ts`
 *    keeps away from the note features on purpose (its own comment at :214: "The note features never see the instance,
 *    the baseline or `getValue()`"). This file does not reach through that wall; it asks the store for the row.
 *  - **The title as a heading.** The title goes into the FILE NAME, not into the body. A note created by this app
 *    starts with `content: ''` (`../note/useNoteConfirmHandlers.ts:107`) and the title lives in its own column, so a
 *    body heading here would invent bytes the row does not hold. An empty note therefore exports an empty `.md` -
 *    pinned, not left to be discovered.
 *  - **Attachments** ("additional work... can be huge", unrulied: link-only or embedded is still the owner's) and the
 *    **ZIP** (ruled "(A)": the backend builds it). Neither half touches this file.
 *
 * WHAT IS NEW HERE IS THE BROWSER HALF, measured before writing: `src` held 0 `new Blob`, 0 `createObjectURL` and 0
 * download helper of any kind. The only download paths in this app were server links - `../attachments/useAttachments.ts`
 * :246-249 and `./vditorConfig.ts`'s descendant at `../editor/vditorConfig.ts:205`. This file issues NO request, imports
 * neither `axios` nor `../../api/client`, and carries no `/api` literal - `src/api/client.test.ts`'s sweep counts it
 * (it joined as 110 -> 111) and its two negatives still answer it as clean.
 *
 * WHO OWNS WHAT: the entry that reaches this file is `menuGroupsScreenAndSession.ts`'s `Edit` group entry, gated by one
 * read of `VITE_FEATURE_MARKDOWN_EXPORT` in that file (D-26: one read, one switch, the shape
 * `../features/history/historyPanelColumns.ts` demonstrates); the one line that hands it the note on screen sits in
 * `../ui/useMenu.ts`, beside the thunks that already read `editorStore.currentNote`. This file holds neither the flag
 * read nor the store read, and `src/flags.test.ts` pins that as an ABSENCE: the switch's own name appears here nowhere,
 * this comment included.
 *
 * MOVED THE SAME DAY, ON THE OWNER'S WORD, VERBATIM: "Put the export in the Note menu". The entry that reaches this file
 * is now LAST IN THE `Note` GROUP of `../ui/menuGroups.ts`, and the one read of its key moved there with it. The two
 * paragraphs above stand as the record of the stop that built the entry; this one is what holds. Nothing about THIS file
 * changed in the move: it still holds no flag read and no store read, and `src/flags.test.ts` re-took its counts as zero.
 *
 * HALF 3 LANDED THE SAME DAY (2026-11-06), ON THE OWNER'S WORDS "I want both B and C. Do it now", AND THE BULLET ABOVE
 * THAT CALLED THE ATTACHMENTS "unrulied" STANDS AS THIS FILE'S OWN RECORD: superseded for the row, kept as written, and
 * this paragraph is the one that holds. What was ruled lives in the ZIP half - a manifest naming every attachment the
 * exported notes reference (what was written and what was not) AND the bytes themselves, with each note's link rewritten
 * to the entry that now holds them. WHAT THIS FILE KEEPS is what it already wrote: one note, one `.md`, the row's text
 * VERBATIM, and an attachment link spelled exactly the way the live app spells it - a single downloaded note has no room
 * for a second file, so its link still resolves only inside the running application. That asymmetry between the two
 * halves of one row is now a named shape, not an accident: it is written in
 * `backend/.../service/NoteExportAttachments.java` and pinned in `NoteExportServiceTest`. The byte sum the manifest
 * carries is data and not a limit - no ceiling was ruled and none is written here. And the LIVE reading of an export is
 * still the owner's: no browser act, no cookie read and no login has been taken for this row.
 */

/** What the downloaded file's MIME type is asked for. `text/markdown` is the type the `Web Machine` MIME registry
 *  records for `.md`; a Blob with no type at all is what makes a browser guess. */
export const MARKDOWN_BLOB_TYPE = 'text/markdown;charset=utf-8';

/** The file name cap, and the number it was chosen against. `note.title` is `character varying(255)`
 *  (`setup/sql/createSchema.SQL:327`, and its history twin at :347), a file name cap is commonly 255 BYTES, a title of
 *  255 multi-byte characters is more bytes than that, and a browser adds its own `" (1)"` suffix when the name is
 *  already in the folder. 200 characters leaves room for `.md`, for that suffix and for a name that is not all ASCII. */
export const EXPORT_TITLE_MAX_CHARS = 200;

/** The name an export falls back to when the title carries nothing a file name can hold. */
export const UNTITLED_EXPORT_BASE = 'note';

/** The refusal this feature owns: no note on screen means nothing to export, and it says so instead of
 *  downloading an empty file for a note the user never opened. Same shape as the save path's two refusals
 *  (`../editor/useMarkdownEditor.ts`'s `NO_IDENTIFIER_SAVE_COPY` and the marked-note one), same reason: an entry that
 *  looks live and answers a silence is what ask 29 exists to remove. */
/* RE-POINTED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job):
 * the exported CONST that comment documented is GONE, because a const read at import time is a word no language press
 * can move. The sentence is now the row `export.note.none.copy` of `src/i18n/messages.ts` and
 * `exportNoteToMarkdown` below asks it at CALL time -- the shape `../history/historyActiveWords.ts` and (since group
 * D) `../editor/noteReadOnly.ts` already keep. WHAT THIS FILE STILL OWNS is untouched: the refusal, the reason for it,
 * and the fact that it is one named sentence and not a string invented at the call site. WHAT IT NO LONGER OWNS is the
 * SPELLING, which moved to the one place every spelling in this application lives. */

/** Characters a file name may not carry on at least one of the platforms this app runs on (`\ / : * ? " < > |`,
 *  plus every control character), each RUN of them collapsed to a single `-` so `a//b` is one gap and not three. */
const ILLEGAL_FILE_NAME_CHARS = /[\\/:*?"<>|\u0000-\u001f]+/g;

/** Leading and trailing dots and spaces. A leading dot hides the file on a POSIX filesystem and `..` is a path
 *  rather than a name; Windows drops a trailing dot or space, which makes the name the browser asked for and the
 *  name that arrives two different things. */
const NAME_EDGES = /^[.\s]+|[.\s]+$/g;

/** The file name this note's title can safely become. The title is a required column (`models/Note.ts` types it
 *  `string`, `createSchema.SQL:327` declares it `NOT NULL`), so there is no null to write here - there is an empty
 *  string, which is what the fallback below is for. */
export function exportFileNameFor(note: Note): string {
  const cleaned = note.title
    .replace(ILLEGAL_FILE_NAME_CHARS, '-')
    .replace(NAME_EDGES, '')
    .slice(0, EXPORT_TITLE_MAX_CHARS)
    .replace(/[.\s]+$/, '');

  return `${cleaned.length === 0 ? UNTITLED_EXPORT_BASE : cleaned}.md`;
}

/** The body, VERBATIM. No heading, no front matter, no added newline, no re-serialising - the same bytes the row
 *  holds, which is what lets half 2's backend ZIP and this file agree about one note. */
export function markdownBodyFor(note: Note): string {
  return note.content;
}

/** THE ONE BROWSER HALF. An object URL rather than a `data:` URL because a note is text of any length and a
 *  `data:` URL is capped by the browser's own address limits; the anchor's `download` attribute rather than a
 *  navigation because a navigation would leave the app. The anchor is mounted before the click and taken out
 *  after it - a detached anchor is the case a browser may ignore - and the URL is revoked whichever half of
 *  the click throws, because an unreleased object URL is held until the page is reloaded. */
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

/** The one action the menu entry calls. It is a function of the NOTE it is handed, not of a store: the caller
 *  (`../ui/useMenu.ts`) reads `editorStore.currentNote` when the entry is pressed, the way its grey-out thunks
 *  already read it - so this file holds no store and no flag, and a test can hand it any row. */
export function exportNoteToMarkdown(note: Note | null | undefined): void {
  if (note === null || note === undefined) {
    console.warn('exportNoteToMarkdown - there is no note on screen, nothing was exported');
    Notify.create({ type: 'negative', message: msg('export.note.none.copy'), timeout: 5000 });
    return;
  }

  downloadMarkdownFile(exportFileNameFor(note), markdownBodyFor(note));
}
