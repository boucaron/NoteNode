import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { MenuItem } from '../ui/menuModel';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the OPEN-STATE group moved here VERBATIM out of
// `../components/MenuBar.vue` -- the two open refs, the four readers/writers of that state, the leaf press
// and the two document handlers with their mount/unmount wiring. `isBar()` is a getter over the caller's
// variant so a DRAWER still answers 0 outside press and 0 key, exactly as before; the call happens inside
// MenuBar's own setup, so the listeners still attach and detach with that component. 0 behavior change.
// The markup that reads this state (`isGroupOpen` / `isSubOpen` / `toggleGroup` / `press` / `runLeaf`)
// stayed in `MenuBar.vue`, byte for byte.

export interface UseMenuSurfaceDeps {
  isBar(): boolean;
}

export interface UseMenuSurfaceReturn {
  isGroupOpen(label: string): boolean;
  isSubOpen(label: string): boolean;
  toggleGroup(label: string): void;
  press(item: MenuItem): void;
  runLeaf(item: MenuItem): void;
}

export function useMenuSurface(deps: UseMenuSurfaceDeps): UseMenuSurfaceReturn {
  // Bar: at most one label in the set at a time (toggleGroup clears before opening).
  // Drawer: any number -- independent expansions.
  const openGroups = ref(new Set<string>());
  // 0 more than ONE submenu parent open at a time -- one level deep, the depth the model carries.
  const openSubLabel = ref<string | null>(null);

  function isGroupOpen(label: string): boolean {
    return openGroups.value.has(label);
  }
  function isSubOpen(label: string): boolean {
    return openSubLabel.value === label;
  }
  function close(): void {
    openGroups.value.clear();
    openSubLabel.value = null;
  }
  function toggleGroup(label: string): void {
    if (openGroups.value.has(label)) {
      openGroups.value.delete(label);
    } else {
      if (deps.isBar()) openGroups.value.clear();
      openGroups.value.add(label);
    }
    openSubLabel.value = null;
  }
  // A press on a row: a parent opens (or closes) its level; a leaf runs and the whole surface
  // shuts. A disabled row presses nothing, at any level.
  function press(item: MenuItem): void {
    if (item.disable?.()) return;
    if (item.items) {
      openSubLabel.value = isSubOpen(item.label) ? null : item.label;
      return;
    }
    run(item);
  }
  function run(item: MenuItem): void {
    item.command?.();
    close();
  }

  // A DRAWER leaf press (slice 5): run the command, leave every expansion open -- NoteNode's
  // drawer does exactly this (its MenuList runItem touches no expansion state).
  function runLeaf(item: MenuItem): void {
    if (item.disable?.()) return;
    item.command?.();
  }

  // Click-outside and Escape live on the document: the panel's own presses stop at the group
  // wrapper (@click.stop), so only an outside press reaches these -- and only the BAR answers
  // an outside press (a drawer shuts through its toggle or backdrop, never through a stray
  // press shutting its expansions). Escape goes deepest first: an open submenu closes before
  // any group does (Quasar's nested menus do the same).
  function onDocClick(): void {
    if (!deps.isBar()) return;
    close();
  }
  function onDocKey(e: KeyboardEvent): void {
    // Bar only (slice 5): Quasar's expansion items answer no keys and NoteNode's drawer
    // answers none -- the drawer's open sections now belong to QExpansionItem, not here.
    if (!deps.isBar()) return;
    if (e.key !== 'Escape') return;
    if (openSubLabel.value !== null) {
      openSubLabel.value = null;
      return;
    }
    close();
  }
  onMounted(() => {
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKey);
  });
  onBeforeUnmount(() => {
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onDocKey);
  });

  return { isGroupOpen, isSubOpen, toggleGroup, press, runLeaf };
}
