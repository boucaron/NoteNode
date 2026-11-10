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
/* CORRECTION IN NEW TEXT, 2026-11-10 (`P8` working session 45, the owner's "Do the recommendation" on option
   (B) of `docs/P8-PLAN.md` section 74). THE BLOCK ABOVE STANDS AS COMMITTED, AND TWO THINGS IN IT ARE STALE
   IN THEIR NAMES, which is worth writing down because the block's own subject is "one source, one writer":
   (1) it names the writers `setDayMode` / `setNightMode`; those two names do not exist anywhere in `src`
   (measured: a grep for both names over `src` answers only this comment), and the real writers are
   `features/navigation/useLayoutPanels.ts`'s `dayMode` (`:221-232`) and `nightMode` (`:238-249` of the version
   this act opened), reached from the View menu (`features/ui/menuGroupsScreenAndSession.ts:131-140`) in BOTH
   `MenuList` variants; (2) it names `Browse.vue`'s template, which is `views/BrowseView.vue` and
   `components/BrowseChrome.vue` now. WHAT IS STILL TRUE EXACTLY AS WRITTEN, and this act keeps it true: this
   store is the ONE source of the day/night fact, `useLayoutPanels.ts` is its only writer, and the store holds
   STATE only -- the side effects (Quasar's `Dark`, the `my-app-dark` / `my-app-day` document classes, the live
   Vditor theme) stay in that composable. THE ONE BEHAVIOUR THIS ACT ADDS, because the shape was ruled as
   "follow `prefers-color-scheme` at boot": `useLayoutPanels` runs `nightMode()` ONCE per page load when the
   operating system reports a dark preference (`prefersDarkAtBoot`, same file). `isDark` therefore no longer
   starts `false` on such a machine -- it starts `true`, moved by that one writer, and it is still `false` for
   everyone whose OS reports light. THE HONEST HALF: the initial value below is still typed `false`, because a
   store cannot read a browser preference at module definition time, and the boot act is what moves it after
   the composable exists. A mid-session OS flip is NOT followed -- see the ruling in `useLayoutPanels.ts`. */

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
