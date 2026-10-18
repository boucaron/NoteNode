import { defineStore } from 'pinia';

/**
 * P4.2 (docs/P4-PLAN.md §E Stage 5, row P4.2, and §K's D18 note "P4.2 owns which layout is active").
 *
 * `isDark` used to be a plain `ref(false)` declared inside `Browse.vue`'s `setup()`, and it was
 * RE-DECLARED a second time inside `HistoryDialog.vue` (`props.isDark` + `toRef(props, 'isDark')`).
 * Two declarations of the same flag is how a dark-mode bug hides: the view that owns the flag is not
 * the view that renders it.
 *
 * This store is the ONE source. The direction is one-way and it is the direction the app already
 * moved data in: `uiStore.isDark` -> `useLayoutPanels()` (the only writer, through `setDayMode` /
 * `setNightMode`) -> `Browse.vue`'s template -> `HistoryDialog`'s `isDark` prop. `HistoryDialog`
 * reads, it never owns. P4.7 owns that file and may read the store directly; until then the prop
 * stays, because P4.2 is a move, not a re-plumbing of a dialog P4.7 has to resize anyway.
 *
 * The store holds STATE only. The side effects a theme change has (Quasar's `Dark` plugin, the
 * `my-app-dark` / `my-app-day` document classes, re-theming the live Vditor instance) stay with the
 * layout composable that had them before - `features/navigation/useLayoutPanels.ts` - because the
 * editor instance is P4.6's to own. Keeping them here would put an editor dependency in a store.
 */
export interface UiState {
  /** App-wide day/night flag. `false` = day mode, exactly as `Browse.vue` initialised it. */
  isDark: boolean;
}

export const useUiStore = defineStore('ui', {
  state: (): UiState => ({
    isDark: false,
  }),

  actions: {
    setDark(value: boolean) {
      this.isDark = value;
    },
  },
});
