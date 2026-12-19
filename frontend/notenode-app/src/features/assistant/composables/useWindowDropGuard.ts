import { onBeforeUnmount, onMounted } from 'vue';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the window drop guard moved here VERBATIM out of
// `../AssistantChat.vue` -- `blockForeignDrop` and the two window listeners. The call happens inside
// AssistantChat's own setup, so the listeners still attach on mount and detach on unmount with that
// component. 0 behavior change.

// 2026-12-19 (ROUTE A, the side-effect half: 0 double event listeners). The block above stands as the record of this
// file up to that stop; this block is the state as of it. `AssistantChat.vue` is mounted TWICE on this tree
// (`DesktopLayout.vue` :229, `MobileLayout.vue` :164), so the two listeners below attached TWICE to `window` and fired
// TWICE per drag -- the one listener pair on this feature that is genuinely app-wide rather than per-view. A reference
// count makes the pair single-run: the FIRST mounted guard attaches, the LAST one to unmount detaches. The count is
// module state, so it carries the named reset `resetWindowDropGuard()` below for any suite that mounts guards and wants
// a clean start. 0 behavior change otherwise: same two events, same handler, same prevent-default rule.

// WINDOW DROP GUARD (17 Dec 2026, part of the drop act the owner ordered): with 0 handler
// on the window, Chromium's default for a file dropped OUTSIDE the composer is to NAVIGATE
// THE TAB to that file -- the whole app view (draft included) is lost. The probe could not
// exercise the navigation itself (synthetic events carry no default action) -- the guard
// stands on the documented default. Composer drops never reach these listeners: the
// Composer footer's capture guard stopPropagation()s every non-internal drop it accepts.
let guards = 0;

function blockForeignDrop(e: DragEvent): void {
  // The ONE shape the window must not swallow: a Vditor-internal drag (the editor marks
  // its own dataTransfer 'application/editor', index.js :9632 -- a selection moved INSIDE
  // the editor). Composer-handled drops stopPropagation before reaching here; internal
  // drags bubble to the window and their NATIVE move must stay free -- preventing them
  // would break in-editor drag-to-move. Everything else reaching the window is foreign:
  // prevented.
  const dt = e.dataTransfer;
  if (dt && Array.from(dt.types).includes('application/editor')) return;
  e.preventDefault();
}

/** Named reset (2026-12-19): the mount count is module state, so it is resettable by name. */
export function resetWindowDropGuard(): void {
  guards = 0;
}

export function useWindowDropGuard(): void {
  onMounted(() => {
    // ONE registration for the FIRST guard, whatever number of `AssistantChat` mounts ask for it.
    if (guards++ === 0) {
      window.addEventListener('dragover', blockForeignDrop);
      window.addEventListener('drop', blockForeignDrop);
    }
  });
  onBeforeUnmount(() => {
    // ONE detach, and only once the LAST guard standing is gone.
    if (--guards === 0) {
      window.removeEventListener('dragover', blockForeignDrop);
      window.removeEventListener('drop', blockForeignDrop);
    }
  });
}
