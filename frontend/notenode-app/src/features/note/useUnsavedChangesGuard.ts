import type { useQuasar } from 'quasar';
import { msg } from '../../i18n/messages';

/** Quasar's `$q` object, typed the way `useQuasar()` hands it to a component. This file is its single
 *  consumer; `useSearch.test.ts` imports the alias from here. */
export type QuasarApi = ReturnType<typeof useQuasar>;

/**
 * The one unsaved-changes guard (`P4.5`, docs/P4-PLAN.md §E.1).
 *
 * Merged from three hand-written copies — `Browse.vue`'s `onRowClick` and `handleMoveNote`, `useSearch.ts`'s
 * `onRowClickFromSearch` — checked identical before the merge (`P4-LOG.md` §1). Why one: a copied guard is
 * how D-5 survived — the fourth path that opens a note, the table's selection checkbox, was never written,
 * so it had no guard to forget; `P4.5a` adds that path through `onDiscardRejected`.
 *
 * The dialog words live in `src/i18n/messages.ts` and are asked at raise time (2026-11-07, `R8.3` GROUP C),
 * so the drawer's `Language` entry decides them. What counts as dirty is not decided here:
 * `hasContentChanged` is the editor's own comparison, owned by `P4.6`.
 */

export interface UnsavedChangesDeps {
  /** Quasar's `$q`, a dep rather than a `useQuasar()` call so a test can hand the whole flow a fake one
   *  (`useSearch.test.ts` does exactly that, through a real guard built on a fake `$q`). */
  $q: QuasarApi;
  /** The editor's dirty flag, supplied by whoever owns the editor (`Browse.vue` until `P4.6`). */
  hasContentChanged: () => boolean;
}

export interface GuardOptions {
  /**
   * What Cancel means beyond "do not run the action": the hook where a caller restores what the path disturbed.
   *
   * The row-click path has nothing to undo — QTable emits `rowClick` only and never touches selection on a
   * row click (`quasar/src/components/table/QTable.js:553-557`). The checkbox path is the opposite: it
   * arrives as the table's proposed new selection, and QTable renders its ticks from `props.selected` alone
   * (`table-row-selection.js:18-20`), so not writing the proposal IS the un-tick; `onDiscardRejected` lets
   * the caller state that explicitly instead of leaving it implied (`P4.5a` uses it to put the selection
   * back).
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
        // 2026-12-19 (REMAINS row 3 item 3, owner-ordered console strip): the debug log line the three
        // copies printed here was removed; nothing else moved.

        options.onDiscardRejected?.();
      });
  };

  return { guard };
}
