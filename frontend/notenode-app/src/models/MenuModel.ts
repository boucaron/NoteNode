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
}

export interface MenuGroup {
  label: string;
  icon: string;
  items: MenuItem[];
}
