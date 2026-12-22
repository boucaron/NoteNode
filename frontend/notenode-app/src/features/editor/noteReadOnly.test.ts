import { describe, it, expect } from 'vitest';

import {
  createMarkedNoteReadOnly,
  isMarkedByTheDelete,
  markedNoteInsertCopy,
  markedNoteSaveCopy,
} from './noteReadOnly';
// RE-POINTED 2026-11-07 (`R8.3` group D): the two exported CONSTS are gone. `./noteReadOnly.ts` answers the two
// sentences at CALL time from rows of `src/i18n/messages.ts`, pinned in both languages in `messages.test.ts`; every
// claim below stands unchanged, on a new source of the words.
import type { Note } from '../../models/Note';

/*
 * ASK 6 ANSWER (b), 2026-10-27 (logs/p25_record_20261027.md sec 13.2 item 6, the user's word "b open as read only"): a
 * note the delete marked opens in the editor READ-ONLY.
 *
 * Pure and driven as DATA (the `P4.6` idiom, D20's smaller-file answer): the row test, the switch's four behaviours,
 * the copy a refused save answers. The switch takes the editor STRUCTURALLY (`{ disabled(), enable() }`), so this file
 * imports neither `vditor` nor its stylesheet - the three import sites of `vditor/dist/index.css` are pinned where
 * they live (G32) and a fourth must not appear here.
 *
 * What this file is NOT: a proof of what Vditor greys out or of what a real save does to the network. Vditor's own
 * behaviour is quoted from the installed Vditor in `./noteReadOnly.ts`, the save refusal is pinned as source text in
 * `./useMarkdownEditor.test.ts`, the browser rung (how a marked row looks, what its Save button answers) is owed to
 * the user in Firefox.
 */

/** The `useMarkdownEditor.test.ts` shape, kept identical so a row here reads like a row there. */
const note = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  title: 'ask 6 row',
  content: 'a body',
  parentNotenodeId: 'parent-1',
  createDate: '2026-10-27T10:00:00.000Z',
  active: true,
  revision: 0,
  ...overrides,
});

/** A fake editor that only counts the two calls this file may make, so "read-only" is a sequence of DOM writes a
 *  test can read rather than a word. */
const fakeEditor = () => {
  const calls: string[] = [];

  return { calls, disabled: () => void calls.push('disabled'), enable: () => void calls.push('enable') };
};

describe('isMarkedByTheDelete (the one test ask 6 (b) has)', () => {
  it("a row the delete marked is marked - the flag is the row's own, not the folder's", () => {
    expect(isMarkedByTheDelete(note({ active: false }))).toBe(true);
  });

  it('a live row is not marked, even under a marked folder (the 2026-10-27 re-ruling)', () => {
    expect(isMarkedByTheDelete(note({ active: true }))).toBe(false);
  });

  it('no row at all is not marked: the mount, an empty table and a lost row all open editable', () => {
    expect(isMarkedByTheDelete(null)).toBe(false);
    expect(isMarkedByTheDelete(undefined)).toBe(false);
  });
});

describe('createMarkedNoteReadOnly (the switch that carries the mode)', () => {
  it('a marked row DISABLES the editor, once', () => {
    const editor = fakeEditor();
    const readOnly = createMarkedNoteReadOnly(() => editor);

    readOnly.applyFor(note({ active: false }));

    expect(readOnly.isOn()).toBe(true);
    expect(editor.calls).toEqual(['disabled']);
  });

  it('the same mode is not re-applied: `disabled()` and `enable()` are DOM writes on a live instance', () => {
    const editor = fakeEditor();
    const readOnly = createMarkedNoteReadOnly(() => editor);

    readOnly.applyFor(note({ active: false }));
    readOnly.applyFor(note({ active: false }));
    readOnly.applyFor(note({ active: false }));

    expect(editor.calls).toEqual(['disabled']);
  });

  it('a live row opened afterwards puts the editor back in edit mode (the switch has no memory of the last row)', () => {
    const editor = fakeEditor();
    const readOnly = createMarkedNoteReadOnly(() => editor);

    readOnly.applyFor(note({ active: false }));
    readOnly.applyFor(note({ active: true }));

    expect(readOnly.isOn()).toBe(false);
    expect(editor.calls).toEqual(['disabled', 'enable']);
  });

  it('a rebuild hands over an EDITABLE instance: `rebuilt` re-disables the NEW one for the marked note on screen (D-3)', () => {
    const first = fakeEditor();
    // The same shape `useMarkdownEditor.ts` hands in: a getter over a ref that a rebuild REPLACES.
    let live: ReturnType<typeof fakeEditor> = first;
    const readOnly = createMarkedNoteReadOnly(() => live);

    readOnly.applyFor(note({ active: false }));

    expect(readOnly.isOn()).toBe(true);
    expect(first.calls).toEqual(['disabled']);

    const rebuilt = fakeEditor();

    // `buildEditor`'s `after()` runs on the NEW instance and `rebuilt()` forgets the flag FIRST: a marked note must
    // not end up on screen in an instance that started editable.
    live = rebuilt;
    readOnly.rebuilt(note({ active: false }));

    expect(readOnly.isOn()).toBe(true);
    expect(rebuilt.calls).toEqual(['disabled']);
    expect(first.calls).toEqual(['disabled']);
  });

  it('a rebuild carrying a LIVE note writes nothing: the new instance starts editable and stays that way', () => {
    const first = fakeEditor();
    const readOnly = createMarkedNoteReadOnly(() => first);

    readOnly.applyFor(note({ active: true }));
    expect(first.calls).toEqual([]);

    const rebuilt = fakeEditor();

    readOnly.rebuilt(note({ active: true }));

    expect(readOnly.isOn()).toBe(false);
    expect(rebuilt.calls).toEqual([]);
  });

  it('no instance yet writes nothing and does NOT spend the transition (the mount precedes any row)', () => {
    const readOnly = createMarkedNoteReadOnly(() => null);

    readOnly.applyFor(note({ active: false }));

    expect(readOnly.isOn()).toBe(false);

    const editor = fakeEditor();
    const withEditor = createMarkedNoteReadOnly(() => editor);

    withEditor.applyFor(note({ active: false }));
    expect(withEditor.isOn()).toBe(true);
    expect(editor.calls).toEqual(['disabled']);
  });
});

describe('the copy a refused save answers', () => {
  it('one string, named here and used there (it says both halves: read-only, and nothing is saved)', () => {
    // RE-POINTED 2026-11-07 (`R8.3`): the const is a call now, the sentence is the row's English side.
    expect(markedNoteSaveCopy()).toBe(
      'This note is deleted - it opens read-only, and nothing typed here can be saved.',
    );
  });
});

/*
 * P5.2 ROW 1 PIN 5, 2026-11-02 (docs/P5.2-PLAN.md sec 10 item 5): ask 6 (b) shipped the SAVE copy and left the two
 * INSERT hooks in `./useMarkdownEditor.ts` SILENT - a marked row lost the text and said nothing, the "entry that looks
 * live and does nothing" this rule removes (`../browse/menuGroups.ts`). Pinned here AS DATA so one refusal that says
 * why exists in one place and both hooks reach it. THE WORDING IS MINE TO WRITE AND THE OWNER'S TO RE-WORD: the
 * seventh unruled sentence of this row, pinned as written today, not as a ruling on it.
 */
describe('the copy a refused insert answers (P5.2 pin 5, 2026-11-02)', () => {
  it('one string for the other write, named here and used there', () => {
    expect(markedNoteInsertCopy()).toBe(
      'This note is deleted - it opens read-only, and nothing can be inserted into it.',
    );
  });

  it('the two copies are NOT one sentence: each names the write it refuses', () => {
    expect(markedNoteInsertCopy()).not.toBe(markedNoteSaveCopy());
    // a save is what the user typed; an insert is what the upload or the dialog brings in
    expect(markedNoteSaveCopy()).toContain('nothing typed here can be saved');
    expect(markedNoteInsertCopy()).toContain('nothing can be inserted into it');
  });

  it('both copies name the state and the fact, in the same words for the state', () => {
    for (const copy of [markedNoteSaveCopy(), markedNoteInsertCopy()]) {
      expect(copy).toContain('This note is deleted'); // the state
      expect(copy).toContain('it opens read-only'); // and what the editor is because of it
    }
  });

  it('both copies are ASCII (the standing rule of docs/P5.2-PLAN.md section 10, checked not assumed)', () => {
    /* RE-POINTED 2026-11-07 (`R8.3`), claim unchanged: the suite runs in the application's default locale (`en`) and
       both refusals are printable ASCII there. The FRENCH answers of these rows DO carry accents, allowed for dictionary
       rows since 2026-11-07 by the UTF-8 ruling (`docs/P8-PLAN.md` sec 19), which supersedes the ASCII rule of
       `docs/P5.2-PLAN.md` sec 10 and is not claimed here. */
    for (const copy of [markedNoteSaveCopy(), markedNoteInsertCopy()]) {
      const printableAsciiOnly = [...copy].every(
        (character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) <= 126,
      );
      expect(printableAsciiOnly).toBe(true);
    }
  });
});
