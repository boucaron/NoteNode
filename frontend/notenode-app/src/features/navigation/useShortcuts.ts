import { onMounted, onUnmounted } from 'vue';

/**
 * Keyboard shortcuts, moved out of `Browse.vue` as one block (P4.8, docs/P4-PLAN.md sec E.1): the three
 * clipboard stubs, `handleKeyDown` and the two lifecycle hooks that own the single `keydown` listener. The
 * call site lives in `useBrowseComposition.ts`, AFTER the tree-load wiring: Vue runs mounted hooks in
 * registration order, so the listener must attach last. `useShortcuts.test.ts` pins that order, the guards
 * below and the shape of the move from source text.
 *
 * G37 — the Alt-only rule, the one thing this file must not regress. P3.3 (decision D15 era, the macOS fix)
 * made the clipboard keys Alt-only so Cmd/Ctrl+X/C/V reach the Vditor editor instead of being swallowed
 * here. Two guards, each pinned as behaviour by `src/features/navigation/useShortcuts.test.ts`:
 *  - `if (clipboardKey && !event.altKey) return;` — a `x`/`c`/`v` without Alt fires nothing and calls no
 *    `preventDefault()`;
 *  - the hotkey test excludes ctrlKey, because an AltGr compose key reports ctrlKey AND altKey.
 * `Cmd+W` / `Cmd+N` stay swallowed on purpose (shipped behaviour, pinned not "improved": D18).
 *
 * The four note handlers are deps (the P4.5b idiom: a narrower interface declared by the composable,
 * satisfied structurally by the caller), not closures. No handler body changed in the move.
 */
export interface ShortcutDeps {
  /** `Alt+N` / `Cmd+N` — `Browse.vue`'s `handleNewNote`, owned by `features/note/useNoteDialogs.ts` since `P4.5b`. */
  newNote: () => void;
  /** `Alt+D` — `handleDeleteNote`, same owner. */
  deleteNote: () => void;
  /** `Alt+R` **and** `F2` — `handleRenameNote`, same owner. */
  renameNote: () => void;
  /** `Alt+W` / `Cmd+W` — `handleSaveNote`, owned by `features/editor/useMarkdownEditor.ts` since `P4.6`. */
  saveNote: () => void;
}

/**
 * The three clipboard stubs are shipped NO-OPS: their console lines left 2026-12-19 (7b985ac). A real note
 * clipboard is P5/P8 work. `useShortcuts.test.ts` pins them silent, so a later step that "implements" one
 * must change a pinned stub deliberately, not by accident.
 */
export function useShortcuts(deps: ShortcutDeps) {
  /* REMAINS row 3 item 3 (2026-12-19, the owner-ordered console strip): the stubs' three console lines were
   * removed as debug chatter; they stay no-ops until P5/P8 owns a real clipboard. `./useShortcuts.test.ts`
   * carries the pins. */
  const handleCopy = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };
  const handlePaste = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };
  const handleCut = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();

    // P3.3 macOS fix: the test used to be altKey || metaKey for every case, so on macOS Cmd/Ctrl+X/C/V
    // landed in this switch, got preventDefault() and ran the app's stubs — a Mac user could not cut, copy
    // or paste inside the Vditor editor at all. Clipboard keys without Alt now pass through untouched; the
    // app's own note-clipboard hotkeys stay Alt-only: Alt+X / Alt+C / Alt+V.
    const clipboardKey = key === 'x' || key === 'c' || key === 'v';
    if (clipboardKey && !event.altKey) {
      return; // Cmd+C / Cmd+V / Cmd+X: editor + browser business
    }

    // ctrlKey is excluded so an AltGr compose key (which reports ctrlKey AND altKey) cannot
    // fire an app hotkey by accident; alt+meta combos keep working exactly as before.
    const appHotkey = (event.altKey || event.metaKey) && !event.ctrlKey;

    if (appHotkey) {
      switch (key) {
        case 'n': // Alt+N
          deps.newNote();
          event.preventDefault();
          break;
        case 'c': // Alt+C only - Cmd+C / Ctrl+C are left to the editor above
          handleCopy();
          event.preventDefault();
          break;
        case 'v': // Alt+V only - Cmd+V / Ctrl+V are left to the editor above
          handlePaste();
          event.preventDefault();
          break;
        case 'd': // Alt+D
          deps.deleteNote();
          event.preventDefault();
          break;
        case 'x': // Alt+X only - Cmd+X / Ctrl+X are left to the editor above
          handleCut();
          event.preventDefault();
          break;
        case 'r': // Alt+R
          deps.renameNote();
          event.preventDefault();
          break;
        case 'w': // Alt+W
          deps.saveNote();
          event.preventDefault();
          break;
      }
    } else {
      if (event.key === 'F2') {
        // F2 for Renaming
        deps.renameNote();
        event.preventDefault();
      }
    }
  };

  // The one registration and the one removal, on the SAME function object: a fresh arrow in each hook would
  // leak one listener per mount. `useShortcuts.test.ts` asserts the add, the remove and that identity.
  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
  });

  return { handleCut, handleCopy, handlePaste, handleKeyDown };
}
