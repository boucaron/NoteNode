import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';

/**
 * ASK 6 ANSWER (b), 2026-10-27 (logs/p25_record_20261027.md sec 13.2 item 6): a row the delete marked opens in the
 * editor READ-ONLY - the struck-through, `Deleted`-badged row still opens, its text is still readable, and every
 * write it could make is refused.
 *
 * WHICH ROW: `active === false` (ruled 2026-10-27, sec 12.9 item 22: the row's own flag decides). No folder query
 * and no backend request: the flag is already a key of every note body the application answers.
 *
 * WHAT `disabled()` SWITCHES OFF, measured in the installed `vditor` 4.0.1 (`node_modules/vditor/dist/index.js`;
 * RE-TAKEN 2026-12-22, the cites below stood at 3.11.3's bundle): it hides the `subToolbar` / `hint` / `popover` panels, calls `disableToolbar` over
 * `Constants.EDIT_TOOLBARS` (`index.js:2659-2661`, which INCLUDES `upload`) plus `undo`, `redo`, `fullscreen` and
 * `edit-mode`, then sets `contenteditable="false"` - so typing, pasting and drag-and-drop are off, and Vditor's own
 * upload button, the only part of the editor that POSTs to the backend, is greyed out with them. `enable()`
 * (`index.js:15919-15928`) is its exact inverse.
 *
 * WHAT IT DOES **NOT** SWITCH OFF - why this file owns two refusals of its own instead of trusting the grey
 * toolbar: the `save` and `sponsor` "List Attachments" entries are this project's own buttons
 * (`./editorToolbarEntries.ts`, RE-POINTED 2026-12-22 BY THE THIRD SPLIT: the entries left `./vditorConfig.ts`
 * for the sibling that holds them),
 * not `EDIT_TOOLBARS` members, so their `click()` still fires; and `insertValue` (`index.js:16024-16053`) writes
 * through a DOM `Range.insertNode`, which `contenteditable="false"` does not stop. Hence the save refusal at the
 * call site (`./useMarkdownEditor.ts`'s `handleSaveNote`, reached from the `save` button and from `useShortcuts.ts`'s
 * `Alt+W` / `Cmd+W`) and the refusal inside both insert hooks.
 *
 * WHY `rebuilt()` EXISTS: Vditor answers no "is it disabled today?" question, and P4.fix-2's defect D-3 (the
 * 768 px layout crossing) builds a FRESH, EDITABLE instance and hands the live text to it - so a window resize
 * would silently make a read-only note editable. `rebuilt()` forgets the flag, then re-applies it for the note
 * still on screen.
 *
 * P5.2 PIN 5 (2026-11-02) added the copy for the INSERT half: before it, the two insert hooks refused SILENTLY
 * while the `sponsor` button still fired and its dialog's `Insert` button looked live. Save and insert are two
 * different sentences (a save is what the user typed; an insert is what an upload or the attachment dialog brings
 * in), both handed out from here so no hook invents its own wording. THE WORDING IS THE OWNER'S TO RE-WORD: it is
 * the seventh unruled sentence of this row (with the four `Selection cleared:` sentences of pins 2 and 3 and the
 * two `alert()` sentences).
 */

/** The one test this file has: the row's OWN flag. A row with no flag at all is not marked. */
export const isMarkedByTheDelete = (row: Note | null | undefined): boolean => row?.active === false;

/** The copy a refused save answers: one string, pinned in one place, so both hosts say the same thing and a test
 *  can read it instead of paraphrasing it. */
/** The copy a refused INSERT answers (P5.2 pin 5, 2026-11-02): the same rule said of the other write this file
 *  names, kept beside the save copy so the rule stays ONE sentence per write. */
/* RE-POINTED 2026-11-07 (`R8.3` group D): the two exported CONSTS these comments documented are GONE; the sentences
 *  are rows of `src/i18n/messages.ts` (`editor.markedNote.save.copy`, `editor.markedNote.insert.copy`), handed out
 *  at CALL time because a const read at import time is a word a language press cannot move (the shape
 *  `./features/history/historyActiveWords.ts` keeps). This file still owns the rule, the flag it reads, and the
 *  save/insert two-sentence split; the spelling lives in the dictionary. */
export const markedNoteSaveCopy = (): string => msg('editor.markedNote.save.copy');
export const markedNoteInsertCopy = (): string => msg('editor.markedNote.insert.copy');

/** The two methods this file calls, spelled structurally so this file imports neither `Vditor` nor its stylesheet:
 *  the import sites of `vditor` and of `vditor/dist/index.css` are pinned elsewhere (gotcha **G32**) and a third one
 *  must not appear here. */
export interface ReadOnlyTarget {
  disabled(): void;
  enable(): void;
}

export interface MarkedNoteReadOnly {
  /** Put the editor into the mode this row needs - and only when the mode has to change, because `disabled()` and
   *  `enable()` are DOM writes on a live instance, not a flag assignment. */
  applyFor(row: Note | null | undefined): void;
  /** A rebuild built an EDITABLE instance: forget the flag, then re-apply it for the note still on screen (D-3). */
  rebuilt(row: Note | null | undefined): void;
  /** What the mode is today, read by the insert hooks and by the tests. */
  isOn(): boolean;
}

export function createMarkedNoteReadOnly(getTarget: () => ReadOnlyTarget | null | undefined): MarkedNoteReadOnly {
  let on = false;

  const set = (wantReadOnly: boolean) => {
    if (wantReadOnly === on) {
      return;
    }

    const target = getTarget();

    if (!target) {
      return;
    }

    if (wantReadOnly) {
      target.disabled();
    } else {
      target.enable();
    }

    on = wantReadOnly;
  };

  return {
    applyFor: (row) => set(isMarkedByTheDelete(row)),
    rebuilt: (row) => {
      on = false;
      set(isMarkedByTheDelete(row));
    },
    isOn: () => on,
  };
}
