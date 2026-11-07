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

  /**
   * A SUBMENU (2026-11-07, P8 row `R8.3`, the owner's word "Ok I want a submenu for the languages and you move all
   * inside"): present means THIS ENTRY IS NOT A PRESS - it is the opening, and what it opens is the list below it.
   * `MenuList.vue` draws it as a nested `<q-menu hover>` on the desktop bar and as a nested `<q-expansion-item>` in the
   * mobile drawer, so one shape reaches both surfaces - decision D15 again, one component drawn twice, no second
   * feature for a second screen.
   * THE RULE IT SETTLES, written so a later entry cannot use the field loosely: a PARENT carries `items` and NO
   * `command` - there is nothing to run, the press belongs to the child - and a LEAF carries a `command` and no `items`.
   * `disable` is legal on either half: a parent may be dark for a state its whole list shares, and ask 29's ruling
   * (dark, still drawn, never taken out of the list) applies to a submenu row exactly as it applies to a leaf.
   * WHAT THIS FIELD IS NOT: not a second model, not a second component, not state - it is data, and the only data
   * `MenuList.vue` needs to draw one level deeper. Whether a hover opens it, on the bar and in the drawer, is the
   * owner's browser reading; `environment: 'node'` has no pointer, so this repository pins the MODEL and the SOURCE TEXT
   * and nothing else.
   */
  items?: MenuItem[];
}

export interface MenuGroup {
  label: string;
  icon: string;
  items: MenuItem[];
}
