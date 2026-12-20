import { onMounted, onUnmounted } from 'vue';

/**
 * P4.8 (docs/P4-PLAN.md §E.1) — **the keyboard shortcuts leave `Browse.vue`**.
 *
 * What moved is the whole keyboard half of that view, as a block: the three clipboard stubs
 * (`handleCopy` / `handlePaste` / `handleCut`, `Browse.vue:469-471` on the 985-line tree), `handleKeyDown`
 * (`:492-549`), and the two lifecycle hooks that register and remove the single `keydown` listener
 * (`removeEventListener` `:552` inside `onUnmounted` `:551-553`, `addEventListener` `:558` inside `onMounted`
 * `:555-559`). Nothing is retyped: the comments, the log lines and the switch cases are the shipped ones.
 * `Browse.vue` calls this composable **once** (the plan's "mounted once"), destructs the three stubs it still
 * feeds to the menu (`cutNote` / `copyNote` / `pasteNote`, `Browse.vue:393-395`), and keeps its own
 * `onMounted` → `handleRefresh()` exactly where it was.
 *
 * **G37 — the Alt-only rule, the one thing this step must not regress.** `P3.3` (decision **D15** era, the
 * macOS fix) made the clipboard keys **Alt-only** so that `Cmd+X` / `Cmd+C` / `Cmd+V` reach the Vditor editor
 * instead of being swallowed here: the test used to be `event.altKey || event.metaKey` for every case, which on
 * macOS meant a user could not cut, copy or paste *inside the editor* at all, because the keys were eaten on the
 * way to it and this app's own clipboard was three `console.log` stubs -- the era's shape, re-taken 2026-12-20 by
 * review row 7: 7b985ac (2026-12-19) took the three log lines out and the stubs are silent no-ops today, dated at the
 * stubs below. That is what the two guards below do, in
 * this order, and `src/features/navigation/useShortcuts.test.ts` pins each of them:
 *  - `if (clipboardKey && !event.altKey) return;` — a `x`/`c`/`v` that is not Alt fires NOTHING and calls no
 *    `preventDefault()`, so the editor and the browser keep the key;
 *  - `const appHotkey = (event.altKey || event.metaKey) && !event.ctrlKey;` — `ctrlKey` stays out of the hotkey
 *    test on purpose, because an **AltGr** compose key reports `ctrlKey` **and** `altKey`, and without that
 *    `!event.ctrlKey` typing `@` on a European layout would fire an app hotkey.
 * `Cmd+W` and `Cmd+N` are deliberately **still swallowed** (they are not clipboard keys, and `metaKey` counts as
 *  an app hotkey): the shipped behaviour, pinned rather than "improved" (D18).
 *
 * **The mount order is unchanged, and that is why the call site sits where it sits.** `Browse.vue` registers
 * `onMounted(handleRefresh)` before this composable is called, and Vue runs mounted hooks in registration order,
 * so the listener is still added *after* the tree load — the same order the two inline statements produced
 * (`handleRefresh()` at `:556`, `addEventListener` at `:558`, inside one hook). Moving the call to the top of
 * `setup()` would have reversed that.
 *
 * **What is a change, and it is named:** `handleKeyDown` used to reach `Browse.vue`'s note handlers by closure
 * (`handleNewNote`, `handleDeleteNote`, `handleRenameNote`, `handleSaveNote`). Those four are now deps — the
 * `P4.5b` idiom, a narrower interface declared by the composable that uses it, satisfied structurally by the
 * caller. No handler body changed, no case was added, removed or re-ordered, and `handleCut` / `handleCopy` /
 * `handlePaste` are declared **here** now and handed back under the same names, so the menu thunks and
 * `Browse.vue`'s `return {…}` entries (`:844`, `:845`, `:847`) are untouched — which is exactly how **G39**'s
 * `TS18004` is avoided: a name is never dropped while its shorthand entry still stands.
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
 * RE-TAKEN 2026-12-20 (review row 7, the stale-prose sweep -- comments only, 0 behaviour touched): the three clipboard
 * stubs are shipped NO-OPS -- 0 log line, 0 clipboard, 0 note payload. The `console.log` form is what they WERE until
 * 7b985ac (2026-12-19), whose own dated note stands inside `useShortcuts` below and is not rewritten here.
 * ("Implementing the real note clipboard is P5/P8 work" — the comment that says so travels with them).
 * `useShortcuts.test.ts` pins them at 0 now -- each shipped string counted 0 times in the composable body, and the
 * watched log answering 0 line, the old truth kept in that file's dated notes -- because a later step that
 * "implements" them must change a pinned stub deliberately, not by accident.
 */
export function useShortcuts(deps: ShortcutDeps) {
  /* REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): the three shipped console lines these stubs
   * carried ('Copy action triggered!', 'Paste action triggered!', 'Cut action triggered!') were removed as debug
   * chatter. The stubs stay no-ops until P5/P8 owns a real clipboard; the header above stands as the record of the
   * era that shipped and pinned the strings, and `./useShortcuts.test.ts` carries the re-pointed pins with the old
   * truth kept in dated notes. */
  const handleCopy = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };
  const handlePaste = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };
  const handleCut = () => {
    // shipped no-op (its console line was removed 2026-12-19)
  };
  // P3.3 (era wording, re-taken 2026-12-20 by review row 7: these three stay exactly as they were EXCEPT the logging,
  // which left with 7b985ac on 2026-12-19 -- they are silent no-ops now). What P3.3 changed is the keyboard binding,
  // which became Alt-only, so macOS Cmd+X / Cmd+C / Cmd+V reach the editor instead of being swallowed
  // here (see handleKeyDown). Implementing the real note clipboard is P5/P8 work.

  const handleKeyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();

    // P3.3 macOS fix: the clipboard keys are not captured here any more. The test used to be
    // "event.altKey || event.metaKey" for every case, so on macOS Cmd+X / Cmd+C / Cmd+V landed
    // in this switch, called preventDefault() and ran the app's Cut/Copy/Paste - which were
    // logging stubs then (silent no-ops since 2026-12-19, re-taken 2026-12-20, review row 7). A Mac user therefore
    // could not cut, copy or paste text inside the Vditor
    // editor at all: the keys were eaten on the way to the editor. Cmd/Ctrl + X/C/V now pass
    // through untouched (the editor and the browser get them), while the app's own note-clipboard
    // hotkeys stay Alt-only: Alt+X / Alt+C / Alt+V.
    const clipboardKey = key === 'x' || key === 'c' || key === 'v';
    if (clipboardKey && !event.altKey) {
      return; // Cmd+C / Cmd+V / Cmd+X, Ctrl+C / Ctrl+V / Ctrl+X: editor + browser business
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

  // The one registration and the one removal. The identity is load-bearing: `addEventListener` and
  // `removeEventListener` are handed the SAME function object, so an unmount really does detach this
  // component's listener (a fresh arrow in each would leak one listener per mount). `useShortcuts.test.ts`
  // asserts the add, the remove and that identity, and it asserts this composable registers each hook once.
  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
  });

  return { handleCut, handleCopy, handlePaste, handleKeyDown };
}
