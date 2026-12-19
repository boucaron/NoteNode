import { describe, it, expect, afterEach, vi } from 'vitest';

import { useUnsavedChangesGuard, type QuasarApi } from './useUnsavedChangesGuard';
import { msg } from '../../i18n/messages';
// Vite `?raw` (the `src/api/client.test.ts` pattern): "the dialog copy exists in exactly one place now" is
// the claim `P4.5` makes about `D-5`'s root cause, and source text is what answers it. No `node:fs` — this
// project has no @types/node.
import useSearchSource from '../search/useSearch?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import noteDialogsSource from './useNoteDialogs?raw';
// P4.5b (decision D23): the note dialogs split into two halves of the same folder, so the guard's owners are
// now three files - the composer that still declares the `guard` dep, and the half that actually calls it.
import noteEditHalfSource from './useNoteRenameAndMoveDialogs?raw';
import noteRowSetHalfSource from './useNoteNewAndDeleteDialogs?raw';
import noteConfirmHandlersSource from './useNoteConfirmHandlers?raw';
import noteRowSelectionSource from './useNoteRowSelection?raw';
import guardSource from './useUnsavedChangesGuard?raw';
// P4.collapse-2h: the view's setup - the one place this guard was BUILT - moved down into
// src/features/browse/useBrowseComposition.ts, and the note composers it fed moved with it to
// src/features/browse/useBrowseDialogViews.ts. Both are counted here now: the composition is the new call site and
// the dialog half is the new home of the composers, so both answer for the copy and for the build.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// 2026-10-25 (Piece B, the folder-history read side): the ONE build of this guard moved again - out of the
// composition and into `src/features/browse/useBrowseRowWiring.ts`, the file the composition's row half was split
// into when the folder menu entry took it over the 250-line budget (D20). The build itself is spelled unchanged; what
// is counted is the same claim: exactly one call site, and no copy anywhere else.
import rowWiringSource from '../browse/useBrowseRowWiring?raw';

/*
 * P4.5 — why this test exists.
 *
 * Before this commit the same eleven lines were written out **three times**: `Browse.vue`'s `onRowClick`,
 * `Browse.vue`'s `handleMoveNote` and `useSearch.ts`'s `onRowClickFromSearch`. `docs/P4-PLAN.md` §E.1 names
 * the consequence: a guard copied three times is how **D-5** survived, because the fourth path that opens a
 * note — the notes table's selection checkbox — was never written at all and so never had a guard to forget.
 *
 * This file pins the ONE guard as behaviour, not as prose:
 *  - a clean editor runs the action with no dialog at all (walk step 12's negative case: the row path must
 *    not nag when nothing is dirty);
 *  - a dirty editor raises the `Unsaved Changes / Discard` dialog with the copy the three copies had, and
 *    the action runs on **Discard** only;
 *  - **Cancel** does not run the action, does not call `onDiscardRejected`, and logs the line the copies
 *    logged;
 *  - `onDiscardRejected` belongs to Cancel alone. That is the hook `P4.5a` uses to put the table's previous
 *    selection back, and a Discard must not trigger it.
 *
 * The rung this stands on (gotcha **G46**): a unit test that composes the real guard with a fake `$q`. It
 * proves what the guard *decides*. What the table *renders* after a selection is written or not written is a
 * props → DOM claim, and that is the `docs/P4-PLAN.md` §F.6 render probe's job, not this file's.
 */

interface DialogOptions {
  title?: string;
  message?: string;
  persistent?: boolean;
  ok?: { label: string };
  cancel?: { label: string };
}

/** The copy, spelled once here so a change to it is a decision rather than an accident. */
const DIALOG_TITLE = 'Unsaved Changes';
const DIALOG_MESSAGE = 'You have unsaved changes. Do you want to discard them?';

/**
 * The fake `$q` `useSearch.test.ts` uses, same shape: `$q.dialog(options).onOk(fn).onCancel(fn)`, and the
 * recorded choice is dispatched at the `onCancel` registration — i.e. once both handlers exist. The real
 * dialog dispatches on a click and the guard awaits nothing, so the ordering this models is the one that
 * matters: Discard is registered first, Cancel second, and only one of them runs.
 */
const makeGuard = (options: { dirty?: boolean; answer?: 'ok' | 'cancel' } = {}) => {
  const dialogs: DialogOptions[] = [];
  const actions: string[] = [];
  const rejected: string[] = [];
  const answer = options.answer ?? 'ok';
  let checks = 0;

  const $q = {
    dialog: (dialogOptions: DialogOptions) => {
      dialogs.push(dialogOptions);

      let onDiscard: (() => void) | null = null;
      let onCancel: (() => void) | null = null;

      const handle = {
        onOk: (cb: () => void) => {
          onDiscard = cb;
          return handle;
        },
        onCancel: (cb: () => void) => {
          onCancel = cb;

          if (answer === 'ok') {
            onDiscard?.();
          } else {
            onCancel?.();
          }

          return handle;
        },
      };

      return handle;
    },
  } as unknown as QuasarApi;

  const { guard } = useUnsavedChangesGuard({
    $q,
    hasContentChanged: () => {
      checks += 1;
      return options.dirty === true;
    },
  });

  const action = (label: string) => () => {
    actions.push(label);
  };

  const rejectedHook = (label: string) => () => {
    rejected.push(label);
  };

  return { guard, dialogs, actions, rejected, checks: () => checks, action, rejectedHook };
};

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * The clean editor: no dialog, no delay
 * ------------------------------------------------------------------ */

describe('a clean editor', () => {
  it('runs the action immediately and raises nothing', () => {
    const { guard, dialogs, actions, action } = makeGuard({ dirty: false });

    guard(action('open note'));

    expect(actions).toEqual(['open note']);
    expect(dialogs).toEqual([]);
  });

  it('asks the editor once per call, and only the editor (the guard owns the dirty check, not the caller)', () => {
    const { guard, checks } = makeGuard({ dirty: false });

    guard(() => {});
    guard(() => {});

    expect(checks()).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * A dirty editor: the dialog is asked, Discard is the only way through
 * ------------------------------------------------------------------ */

describe('a dirty editor, answered Discard', () => {
  it('raises the dialog INSTEAD of running the action, then runs it on Discard', () => {
    const { guard, dialogs, actions, action } = makeGuard({ dirty: true });

    guard(action('open note'));

    expect(dialogs).toHaveLength(1);
    expect(actions).toEqual(['open note']);
  });

  it('with the copy the three hand-written copies had, unchanged', () => {
    const { guard, dialogs } = makeGuard({ dirty: true });

    guard(() => {});

    expect(dialogs[0]!.title).toBe(DIALOG_TITLE);
    expect(dialogs[0]!.message).toBe(DIALOG_MESSAGE);
    // persistent is what stops ESC / a click outside from silently discarding the edit
    expect(dialogs[0]!.persistent).toBe(true);
    expect(dialogs[0]!.ok).toEqual({ label: 'Discard' });
    expect(dialogs[0]!.cancel).toEqual({ label: 'Cancel' });
  });

  it('does NOT call onDiscardRejected — that hook means "the user refused", not "the user accepted"', () => {
    const { guard, rejected, rejectedHook } = makeGuard({ dirty: true, answer: 'ok' });

    guard(() => {}, { onDiscardRejected: rejectedHook('write-back') });

    expect(rejected).toEqual([]);
  });

  it("leaves the action to the caller: an action that opens a dialog is the CALLER's business (handleMoveNote)", () => {
    // The move path is the one that guards opening a dialog rather than loading a note; the guard cannot
    // know what its action does, and this is what proves it never assumes it.
    const { guard, dialogs, actions, action } = makeGuard({ dirty: true });

    guard(action('open the Move dialog'));

    expect(actions).toEqual(['open the Move dialog']);
    expect(dialogs).toHaveLength(1);
  });
});

/* ------------------------------------------------------------------ *
 * A dirty editor, answered Cancel
 * ------------------------------------------------------------------ */

describe('a dirty editor, answered Cancel', () => {
  it('does not run the action', () => {
    const { guard, dialogs, actions, action } = makeGuard({ dirty: true, answer: 'cancel' });

    guard(action('open note'));

    expect(dialogs).toHaveLength(1);
    expect(actions).toEqual([]);
  });

  it('calls onDiscardRejected once — the hook P4.5a uses to put the table selection back', () => {
    const { guard, rejected, rejectedHook } = makeGuard({ dirty: true, answer: 'cancel' });

    guard(() => {}, { onDiscardRejected: rejectedHook('write-back') });

    expect(rejected).toEqual(['write-back']);
  });

  it('and survives being called with no options at all (the row path has nothing to undo)', () => {
    const { guard, actions } = makeGuard({ dirty: true, answer: 'cancel' });

    expect(() => guard(() => actions.push('never'))).not.toThrow();
    expect(actions).toEqual([]);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- the guard
     logged 'User rejected action due to unsaved changes.' in all three copies; that debug line left
     `./useUnsavedChangesGuard.ts` (dated comment in the file). The cancel half stands pinned by the dialog rows
     and the `onDiscardRejected` row above this one. */
  it('ships no log line on the cancel path (old truth: it logged the rejection)', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { guard } = makeGuard({ dirty: true, answer: 'cancel' });

    guard(() => {});

    expect(log).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * The merge is proven by the absence of the copies
 * ------------------------------------------------------------------ */

describe('one copy, three call sites (the D-5 root cause, pinned as source text)', () => {
  it('the dialog copy lives in this file and nowhere else', () => {
    // RE-POINTED 2026-11-07 (`R8.3` GROUP C): the copy moved into `src/i18n/messages.ts`, so the source-text claim is
    // now that this file ASKS the dictionary -- and the claim that the words are these ones is pinned here, against
    // the row, in the language the test harness runs in (the named default `en`). The sweep below, which proves the
    // copy has no second owner, is UNCHANGED: every needle in it still answers 0.
    expect(guardSource).toContain("title: msg('dialog.unsaved.title.label')");
    expect(guardSource).toContain("message: msg('dialog.unsaved.ask.copy')");
    expect(guardSource).toContain("ok: { label: msg('dialog.unsaved.discard.label') }");
    expect(guardSource).toContain("cancel: { label: msg('common.button.cancel.label') }");
    expect(msg('dialog.unsaved.title.label')).toBe(DIALOG_TITLE);
    expect(msg('dialog.unsaved.ask.copy')).toBe(DIALOG_MESSAGE);
    expect(msg('dialog.unsaved.discard.label')).toBe('Discard');
    expect(msg('common.button.cancel.label')).toBe('Cancel');

    // Every former owner of the copy is proven empty of it. `P4.3` moved one of the three copies out of
    // Browse.vue verbatim; `P4.5` replaced it, `P4.5`'s own two files included.
    for (const [name, source] of [
      ['views/BrowseView.vue', browseSource],
      ['features/search/useSearch.ts', useSearchSource],
      ['features/note/useNoteDialogs.ts', noteDialogsSource],
      ['features/note/useNoteRenameAndMoveDialogs.ts', noteEditHalfSource],
      ['features/note/useNoteNewAndDeleteDialogs.ts', noteRowSetHalfSource],
      // 2026-11-03 (P6 row 5, ASK 24 ruled "(b)", ADDED rather than corrected): the two CONFIRM handlers of that half -
      // the New note's and the Delete note's - moved VERBATIM into ./useNoteConfirmHandlers.ts, so the file that now
      // holds them joins this sweep. Measured on this tree: 0 for the unsaved-changes sentence, 0 for `guard(`, 0 for
      // `$q.dialog(` - the move carried no copy of the guard dialog into a second file.
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource],
      ['features/note/useNoteRowSelection.ts', noteRowSelectionSource],
      // `P4.collapse-2h`, MEASURED first (both spellings, git-ignored logs/measure_2h_needles.py): the composition
      // holds the one BUILD of the guard and the dialog half holds the composers that receive it, and neither
      // carries a copy - the unsaved-changes sentence answers 0 in the view, the composition and the dialog half
      // alike. The words of the dialog TITLE answer 1 in the composition, for the narration comment that travelled
      // with the guard call, which is exactly why the needle here is the sentence and not the title.
      ['features/browse/useBrowseComposition.ts', compositionSource],
      ['features/browse/useBrowseDialogViews.ts', dialogViewsSource],
      // 2026-10-25 (Piece B): the new owner of the guard call is swept too - it names the guard's DIALOG TITLE in its
      // header, and this sweep counts the SENTENCE, exactly as it does everywhere else (the title is not the message).
      ['features/browse/useBrowseRowWiring.ts', rowWiringSource],
    ] as const) {
      expect(source, name).not.toContain(DIALOG_MESSAGE);
    }
  });

  it('the three call sites now ask for the same guard, and the one build sits in the file the row half moved into', () => {
    // Browse.vue built the one guard and handed it to the row path, the note dialogs and the search feature.
    // `P4.collapse-2h` moved that build one file down, verbatim, into the composition that owned what used to be the
    // view's setup; Piece B (2026-10-25) moved it one file further, into `./useBrowseRowWiring.ts`, when that file
    // went over the 250-line budget. Measured 1 in the wiring file / 0 in the composition / 0 in the view / 0 in the
    // dialog half for BOTH spellings. The three RECEIVERS are unchanged - the row path, the note composers and
    // `useSearch` all still take this very `guard` - which is the half this test exists to pin.
    expect(rowWiringSource).toContain('useUnsavedChangesGuard({ $q, hasContentChanged })');
    expect(rowWiringSource).toContain('const { guard } = useUnsavedChangesGuard');
    for (const source of [browseSource, dialogViewsSource, compositionSource]) {
      expect(source).not.toContain('useUnsavedChangesGuard({ $q, hasContentChanged })');
      expect(source).not.toContain('const { guard } = useUnsavedChangesGuard');
    }
    // the composition still hands the one guard it gets back on to `useSearch` and to the dialog half
    expect(compositionSource).toContain('guard,');
    expect(noteRowSelectionSource).toContain('guard: UnsavedChangesGuard');
    expect(noteDialogsSource).toContain('guard: UnsavedChangesGuard');
    expect(noteEditHalfSource).toContain('guard: UnsavedChangesGuard');
    expect(useSearchSource).toContain('guard: UnsavedChangesGuard');

    // and each of them calls it rather than writing the dialog out
    expect(noteRowSelectionSource).toContain('guard(() => applySelection(row));');
    expect(useSearchSource).toContain('guard(() => deps.loadRowContent(row));');
    // P4.5b: `handleMoveNote` - the guarded opener - lives in the Rename / Move half. The composer keeps the
    // `guard` dep in `NoteDialogDeps` but calls nothing: it only merges the two halves.
    expect(noteEditHalfSource).toContain('guard(() => {');
    expect(noteRowSetHalfSource).not.toContain('guard(');
    // 2026-11-03 (P6 row 5, ASK 24 "(b)"): the file that now holds this half's two confirms asks no guard either.
    expect(noteConfirmHandlersSource).not.toContain('guard(');
    expect(noteDialogsSource).not.toContain('guard(');
  });

  it('nobody else in the note features calls $q.dialog at all', () => {
    // `$q` reaches the guard through `deps` for one reason. If a second dialog appeared in a feature file the
    // unsaved-changes copy would be forking again, which is exactly what this commit exists to stop.
    expect(noteDialogsSource).not.toContain('$q.dialog(');
    expect(noteEditHalfSource).not.toContain('$q.dialog(');
    expect(noteRowSetHalfSource).not.toContain('$q.dialog(');
    // 2026-11-03 (P6 row 5, ASK 24 "(b)"): same claim, re-taken on the file the two confirms moved into (measured 0).
    expect(noteConfirmHandlersSource).not.toContain('$q.dialog(');
    expect(noteRowSelectionSource).not.toContain('$q.dialog(');
    expect(useSearchSource).not.toContain('$q.dialog(');
    // `P4.collapse-2h`: the two new browse files join the negative list (measured 0 / 0) - the composition calls
    // the one guard, the dialog half only receives it as a dep
    expect(compositionSource).not.toContain('$q.dialog(');
    expect(dialogViewsSource).not.toContain('$q.dialog(');
    expect([...guardSource.matchAll(/\$q\.dialog\(/g)]).toHaveLength(1);
  });
});
