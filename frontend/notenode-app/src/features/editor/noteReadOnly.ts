import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';

/**
 * ASK 6 ANSWER (b), 2026-10-27 (logs/p25_record_20261027.md sec 13.2 item 6, the user's word "b open as read only"):
 * A ROW THE DELETE MARKED OPENS IN THE EDITOR **READ-ONLY**. The editor is SHOWN - the struck-through, `Deleted`-
 * badged row still opens and its text is still readable - and every write it could make is refused.
 *
 * WHICH ROW, decided by the flag the user ruled on 2026-10-27 (sec 12.9, item 22: "it is not a problem active =
 * true ... the row's own flag decides"): `active === false` means this delete marked the note itself. Nothing here
 * asks the folder above it, and nothing here asks the backend - the flag is already a key of every note body the
 * application answers, so this file needs no new field and issues no request.
 *
 * WHAT `disabled()` ACTUALLY SWITCHES OFF, measured in the installed `vditor` 3.11.3 rather than assumed
 * (`node_modules/vditor/dist/index.js`):
 *  - `Vditor.prototype.disabled` (`index.js:16173-16177`) hides the `subToolbar` / `hint` / `popover` panels, calls
 *    `disableToolbar` over `Constants.EDIT_TOOLBARS` - and that list (`index.js:2658-2660`) **includes `upload`** -
 *    plus `undo`, `redo`, `fullscreen` and `edit-mode`, then sets `contenteditable="false"` on the live mode element.
 *  - `Vditor.prototype.enable` (`index.js:16179-16183`) is its exact inverse, `contenteditable="true"` at the end.
 *  - so typing, pasting and drag-and-drop are off, and Vditor's own upload button - the only part of the editor that
 *    POSTs to the backend - is greyed out with them.
 *
 * WHAT IT DOES **NOT** SWITCH OFF, which is why this file owns two refusals of its own instead of trusting the grey
 * toolbar: the `save` entry and the `sponsor` "List Attachments" entry are this project's own buttons
 * (`./vditorConfig.ts`), not members of `EDIT_TOOLBARS`, so their `click()` still fires; and `Vditor.prototype
 * insertValue` (`index.js:16257-16266`) writes through a DOM `Range.insertNode`, which `contenteditable="false"`
 * does not stop. Hence: the save is refused where it is called (`./useMarkdownEditor.ts`'s `handleSaveNote`, reached
 * both from the `save` button and from `useShortcuts.ts`'s `Alt+W` / `Cmd+W`), and the insert hooks refuse too.
 *
 * WHY THE SWITCH CARRIES ITS OWN FLAG: Vditor answers no "is it disabled today?" question, and `P4.fix-2`'s rebuild
 * (defect **D-3**, the 768 px layout crossing) builds a **fresh, editable** instance and hands the live text to it.
 * `rebuilt()` exists for exactly that: forget the flag, then re-apply it for the note that is still on screen, so a
 * read-only note does not silently become editable again by resizing the window.
 *
 * WHAT P5.2 ROW 1 PIN 5 (2026-11-02) ADDS: the copy for the INSERT half, because until that pin the two insert hooks
 * in `./useMarkdownEditor.ts` refused SILENTLY - the `sponsor` "List Attachments" button still fires on a read-only
 * note, its dialog's `Insert` button looked live, and the row said nothing at all. The second copy sits beside the
 * save copy so this rule keeps ONE sentence per write, and the composable spells ONE refusal that both hooks call.
 * THE WORDING IS THE OWNER'S TO RE-WORD: it is the seventh unruled sentence of this row, listed with the four
 * `Selection cleared:` sentences of pins 2 and 3 and the two `alert()` sentences.
 */

/** The one test this file has: the row's OWN flag. A row with no flag at all is not marked. */
export const isMarkedByTheDelete = (row: Note | null | undefined): boolean => row?.active === false;

/** The copy a refused save answers. One string, pinned in one place, so the refusal says the same thing in both
 *  hosts and a test can read it instead of paraphrasing it. */
/** The copy a refused INSERT answers (P5.2 pin 5, 2026-11-02): the same rule, said of the other write this file
 *  names. A save is what the user typed; an insert is what an upload or the attachment dialog brings in, so the two
 *  sentences are not interchangeable - and both live here so no hook invents its own wording and a test can read the
 *  copy instead of paraphrasing it. */
/* RE-POINTED 2026-11-07 (`R8.3`, group D -- the owner's "Run the group D", answering his own "recheck the attachment
 * dialogs too"): the two exported CONSTS those comments documented are GONE, and the comments stand above the two
 * functions that replace them. The sentences are rows of `src/i18n/messages.ts` (`editor.markedNote.save.copy`,
 * `editor.markedNote.insert.copy`) and this file hands them out at CALL time, because a const read at import time is a
 * word a language press cannot move -- the same shape `./features/history/historyActiveWords.ts` already keeps. WHAT
 * THIS FILE STILL OWNS is untouched: the rule, the flag it reads, and the fact that a save refusal and an insert refusal
 * are two different sentences. WHAT IT NO LONGER OWNS is the spelling, which moved to the one place every spelling in
 * this application lives. */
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
