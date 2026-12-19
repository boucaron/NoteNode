import type { useQuasar } from 'quasar';
import { msg } from '../../i18n/messages';

/** Quasar's `$q` object, typed the way `useQuasar()` hands it to a component. (`useSearch.ts` used to own this
 *  alias because it owned a copy of the dialog; `P4.5` moved the dialog — and with it the only reason to name
 *  `$q` as a type — into this file, which is its single consumer. `useSearch.test.ts` imports it here.) */
export type QuasarApi = ReturnType<typeof useQuasar>;

/**
 * P4.5 (docs/P4-PLAN.md §E.1) — **the one unsaved-changes guard**.
 *
 * Before this commit the same eleven lines were written out **three times**: `Browse.vue`'s `onRowClick`,
 * `Browse.vue`'s `handleMoveNote`, and `useSearch.ts`'s `onRowClickFromSearch` (which `P4.3` had moved out
 * of `Browse.vue` verbatim, dialog and all). Each copy checked the editor's dirty flag, raised the
 * `Unsaved Changes / Discard` dialog, and ran its own action on Discard. Copying a guard three times is how
 * **D-5** survived: the fourth path that opens a note — the notes table's selection **checkbox** — was never
 * written at all, so it had no guard to forget. `P4.5a` adds that path on top of this one.
 *
 * The three copies were checked to be identical before they were merged (`P4-LOG.md` §1, the `P4.5` row):
 * same `title`, same `message`, `persistent: true`, `ok: { label: 'Discard' }`, `cancel: { label: 'Cancel' }`,
 * same `console.log` on Cancel. `useSearch.test.ts` pinned the copy from the `P4.3` side and still passes
 * against this file unchanged, which is what proves the merge preserved it.
 *
 * What the guard does NOT decide: what "dirty" means. `hasContentChanged` is the editor's own comparison
 * (`vditorContent` against what the live Vditor instance holds) and `P4.6` owns it — see
 * `docs/P4-PLAN.md` §E.1, `P4.fix-2`'s `after()` deliberately re-baselines only on the first build so this
 * check keeps firing after a 768 px resize (`smoke-ui.md` step 12 and step 20 together).
 *
 * ADDED 2026-11-07 (`R8.3` GROUP C -- a NEW paragraph; the four above it stand exactly as committed): the four words
 * this dialog shows no longer live in this file. They are asked from `src/i18n/messages.ts` at the moment the dialog
 * is raised -- the heading, the question and the two buttons -- which is what lets the drawer's `Language` entry
 * decide them. The paragraph above, quoting the shape the three copies shared, stays as the record of that merge.
 */

export interface UnsavedChangesDeps {
  /** Quasar's `$q`, for `$q.dialog` — a dep rather than a `useQuasar()` call so a test can hand the whole
   *  flow a fake one (`useSearch.test.ts` does exactly that, through a real guard built on a fake `$q`). */
  $q: QuasarApi;
  /** The editor's dirty flag, supplied by whoever owns the editor (`Browse.vue` until `P4.6`). */
  hasContentChanged: () => boolean;
}

export interface GuardOptions {
  /**
   * What Cancel means beyond "do not run the action".
   *
   * The row-click path has nothing to undo — QTable emits `rowClick` only and never touches selection on a
   * row click (`quasar/src/components/table/QTable.js:553-557`), which is why the two paths are genuinely
   * separate. The **checkbox** path is the opposite: it arrives as the table's proposed new selection, and
   * the only way to leave the table honest is to keep the selection the store already had — `QTable` renders
   * its ticks from `props.selected` alone (`table-row-selection.js:18-20`, `new Set(props.selected.map(...))`;
   * measured with the `docs/P4-PLAN.md` §F.6 render probe), so not writing the proposed selection IS the
   * un-tick. `onDiscardRejected` is where a caller states that explicitly instead of leaving it implied.
   */
  onDiscardRejected?: () => void;
}

/** The guard itself: run `action` now if the editor is clean, otherwise run it only on Discard. */
export type UnsavedChangesGuard = (action: () => void, options?: GuardOptions) => void;

export function useUnsavedChangesGuard(deps: UnsavedChangesDeps): { guard: UnsavedChangesGuard } {
  const { $q, hasContentChanged } = deps;

  const guard: UnsavedChangesGuard = (action, options = {}) => {
    if (!hasContentChanged()) {
      action();
      return;
    }

    $q.dialog({
      title: msg('dialog.unsaved.title.label'),
      message: msg('dialog.unsaved.ask.copy'),
      persistent: true, // prevents closing by ESC or click-out
      ok: { label: msg('dialog.unsaved.discard.label') },
      cancel: { label: msg('common.button.cancel.label') },
    })
      .onOk(() => {
        action();
      })
      .onCancel(() => {
        // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 1 debug console.log lines removed here; 0 behavior moved beyond the printing.

        options.onDiscardRejected?.();
      });
  };

  return { guard };
}
