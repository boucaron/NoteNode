// P3.3 (decision D15): the menu model, shared by the component that builds it (Browse.vue's
// modelItems) and the one that renders it (components/MenuList.vue).
//
// Before this commit AppMenuBar.vue and MenuRenderer.vue each carried their own private copy of
// these two types, and NEITHER of them rendered `tooltip` - the field Browse.vue has been
// supplying all along. That is why the shortcut hints (Alt+N / Alt+R / F2 / Alt+W / Alt+D) were
// invisible everywhere except in a few hard-coded q-tooltips in DesktopLayout / MobileLayout.

export type MenuCommand = () => void;

export interface MenuItem {
  label: string;
  /** A Quasar icon name (Material Icons ligature), or any QIcon name (img:/svg:/svg path). */
  icon: string;
  /** Absent means "the entry is shown but does nothing" - which is a decision, not an accident. */
  command?: MenuCommand;
  /** Hint text; MenuList.vue renders it inside a <q-tooltip>. */
  tooltip?: string;
  /**
   * THE GREY-OUT (ask 29, your word of 2026-10-28, answer 29c: disabled and still there, not removed from the list).
   * A thunk rather than a boolean, and asked WHEN THE ENTRY IS RENDERED rather than when the model is built: the model
   * is built once (`src/features/ui/useMenu.ts`) while the answer belongs to the selection of the moment - which is
   * also the moment the user opens the group (`QMenu.js:491-493` renders its content only while it is showing).
   * Absent means "this entry is never greyed out", which is every entry of the Edit / View / Help / Session groups
   * and the `New` and `Refresh` entries of the two groups that act on a selection. The rule the thunk answers lives
   * in one place: `src/features/trash/deletedSelection.ts`.
   */
  disable?: () => boolean;
}

export interface MenuGroup {
  label: string;
  icon: string;
  items: MenuItem[];
}
