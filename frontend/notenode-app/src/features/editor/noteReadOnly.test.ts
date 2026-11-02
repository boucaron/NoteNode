import { describe, it, expect } from 'vitest';

import {
  createMarkedNoteReadOnly,
  isMarkedByTheDelete,
  MARKED_NOTE_INSERT_COPY,
  MARKED_NOTE_SAVE_COPY,
} from './noteReadOnly';
import type { Note } from '../../models/Note';

/*
 * ASK 6 ANSWER (b), 2026-10-27 (docs/P5-PLAN.md item 22's ask list, logs/p25_record_20261027.md sec 13.2 item 6,
 * the user's word "b open as read only"): a note the delete marked opens in the editor READ-ONLY.
 *
 * Everything this file drives is PURE and driven as DATA (the `isEditorDirty` / `savePayloadFor` pattern of `P4.6`,
 * decision **D20**'s smaller-file answer to a full one): the row test, the switch's four behaviours, and the copy a
 * refused save answers. The switch takes the editor STRUCTURALLY (`{ disabled(), enable() }`), so this file imports
 * neither `vditor` nor its stylesheet - the three import sites of `vditor/dist/index.css` are pinned where they live
 * (gotcha **G32**) and a fourth must not appear here.
 *
 * What this file is NOT: a proof of what Vditor greys out or of what a real save does to the network. Vditor's own
 * behaviour is quoted from the installed 3.11.3 in `./noteReadOnly.ts` (`dist/index.js:16173-16183`,
 * `:2658-2660`, `:16257-16266`), the save refusal is pinned as source text in `./useMarkdownEditor.test.ts`, and the
 * browser rung - what a marked row looks like and what its Save button answers - is owed to the user in Firefox.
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

    // `buildEditor`'s `after()` runs on the instance the rebuild just built, and the flag is forgotten FIRST: a
    // marked note must not end up on screen in an instance that started editable.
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
    expect(MARKED_NOTE_SAVE_COPY).toBe(
      'This note is deleted - it opens read-only, and nothing typed here can be saved.',
    );
  });
});

/*
 * P5.2 ROW 1 PIN 5, 2026-11-02 (docs/P5.2-PLAN.md section 10 item 5, "Read-only at the editor - a marked note is
 * not editable, and the refusal says why"). ASK 6 answer (b) of 2026-10-27 shipped the SAVE copy above and left the
 * two INSERT hooks in `./useMarkdownEditor.ts` SILENT: the row lost the text and said nothing, which is the "entry
 * that looks live and does nothing" `../browse/menuGroups.ts` names as what this rule removes. What is pinned here is
 * the second copy AS DATA, so a refusal that says why exists in one place and both hooks can reach it.
 *
 * THE WORDING IS MINE TO WRITE AND THE OWNER'S TO RE-WORD - it is the seventh unruled sentence of this row, listed
 * beside the four `Selection cleared:` sentences of pins 2 and 3 and the two `alert()` sentences of section 9. These
 * rows pin the copy as it is written today, not as a ruling on it.
 */
describe('the copy a refused insert answers (P5.2 pin 5, 2026-11-02)', () => {
  it('one string for the other write, named here and used there', () => {
    expect(MARKED_NOTE_INSERT_COPY).toBe(
      'This note is deleted - it opens read-only, and nothing can be inserted into it.',
    );
  });

  it('the two copies are NOT one sentence: each names the write it refuses', () => {
    expect(MARKED_NOTE_INSERT_COPY).not.toBe(MARKED_NOTE_SAVE_COPY);
    // a save is what the user typed; an insert is what the upload or the dialog brings in
    expect(MARKED_NOTE_SAVE_COPY).toContain('nothing typed here can be saved');
    expect(MARKED_NOTE_INSERT_COPY).toContain('nothing can be inserted into it');
  });

  it('both copies name the state and the fact, in the same words for the state', () => {
    for (const copy of [MARKED_NOTE_SAVE_COPY, MARKED_NOTE_INSERT_COPY]) {
      expect(copy).toContain('This note is deleted'); // the state
      expect(copy).toContain('it opens read-only'); // and what the editor is because of it
    }
  });

  it('both copies are ASCII (the standing rule of docs/P5.2-PLAN.md section 10, checked not assumed)', () => {
    for (const copy of [MARKED_NOTE_SAVE_COPY, MARKED_NOTE_INSERT_COPY]) {
      const printableAsciiOnly = [...copy].every(
        (character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) <= 126,
      );
      expect(printableAsciiOnly).toBe(true);
    }
  });
});
