import { onBeforeUnmount, onMounted } from 'vue';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the window drop guard moved here VERBATIM out of
// `../AssistantChat.vue` -- `blockForeignDrop` and the two window listeners. The call happens inside
// AssistantChat's own setup, so the listeners still attach on mount and detach on unmount with that
// component. 0 behavior change.

export function useWindowDropGuard(): void {
  // WINDOW DROP GUARD (17 Dec 2026, part of the drop act the owner ordered): with 0 handler
  // on the window, Chromium's default for a file dropped OUTSIDE the composer is to NAVIGATE
  // THE TAB to that file -- the whole app view (draft included) is lost. The probe could not
  // exercise the navigation itself (synthetic events carry no default action) -- the guard
  // stands on the documented default. Composer drops never reach these listeners: the
  // Composer footer's capture guard stopPropagation()s every non-internal drop it accepts.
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
  onMounted(() => {
    window.addEventListener('dragover', blockForeignDrop);
    window.addEventListener('drop', blockForeignDrop);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('dragover', blockForeignDrop);
    window.removeEventListener('drop', blockForeignDrop);
  });
}
