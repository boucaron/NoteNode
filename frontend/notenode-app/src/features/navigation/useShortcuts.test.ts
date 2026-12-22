import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';

import { useShortcuts, type ShortcutDeps } from './useShortcuts';
// Vite `?raw` imports (the pattern src/api/client.test.ts set in P4.0e): the source text of the emptied view and of
// the composable that now owns the keyboard IS the evidence - the only rung that pins the SHAPE of the move (which
// file holds the listener, whether a name was dropped).
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import shortcutsSource from './useShortcuts?raw';
// P4.collapse-2a (docs/P4-PLAN.md §E.1): the view's OWN mount hook - the one that started the tree load - moved
// with the handler it calls, to src/features/browse/useBrowseTreeWiring.ts. Pinned below: the view registers NO
// lifecycle hook, and the mount ORDER is proved from the order of the composable CALLS.
import browseWiringSource from '../browse/useBrowseTreeWiring?raw';
// P4.collapse-2h (docs/P4-PLAN.md sec E.1): the view's setup BODY moved to
// src/features/browse/useBrowseComposition.ts, so every call this file counts - the three mount-order calls, the
// `useShortcuts` call, its four deps, the three menu thunks - is read there. RE-POINTED, never dropped and never
// softened: the view keeps a 0 for each, and every 0-pin covers src/features/browse/useBrowseDialogViews.ts too, so
// a pin cannot survive by moving a declaration one file down.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// 2026-10-26 (the chrome seam): the composition's single `from 'vue'` line moved with the `reactive` it carried.
import chromeWiringSource from '../browse/useBrowseChromeWiring?raw';

/*
 * P4.8 — why this test exists.
 *
 * Moving a keyboard handler is invisible to every gate: typecheck, lint, build, format:check and the backend capture
 * pair stay green while the Alt-only rule is broken (the pair cannot see a keypress, and the app's clipboard is three
 * no-op stubs). So the two guards `P3.3` put in (`if (clipboardKey && !event.altKey) return;` and the `!event.ctrlKey`
 * in the `appHotkey` test, gotcha **G37**) are pinned as BEHAVIOUR - each case drives the real handler with a fake
 * `KeyboardEvent` and counts the dep calls and `preventDefault()` - and the shape of the move from the source text.
 *
 * Driven, not dispatched: `vitest.config.ts` runs in `node` (no DOM, no real `window`, no real `KeyboardEvent`) and
 * `renderToString` never runs `onMounted` (`G46`'s other half). So `vue`'s two lifecycle hooks are mocked to CAPTURE
 * what the composable registers, then called against a recording `window` stub - the honest rung for "mounted once,
 * and the removal detaches exactly what the attach added". A browser check closes "Alt+W really saves", asked for
 * before the commit (docs/P4-PLAN.md §D).
 *
 * GOTCHA **G50** (same family as G36) applies to every source pin: the shipped header comments in BOTH files quote
 * the very lines these tests look for - `if (clipboardKey && !event.altKey)`, the `appHotkey` line, the
 * `removeEventListener` / `addEventListener` pair, `handleCut` / `handleCopy` / `handlePaste` - so a bare text needle
 * would count the explanation and read green on a broken file. Needles are therefore call-shaped or import-shaped
 * (`window.addEventListener(`, `() => handleCut(),`, `from '../features/navigation/useShortcuts'`), the composable's
 * body is SLICED off its doc comment, and the view's `<script setup>` region is sliced before its entries are counted
 * (its `return {` block is pinned absent). Counts use `split`, never `new RegExp` (G48: a needle containing `$` `(`
 * `)` matches nothing).
 */

/** Everything `useShortcuts` registers, per call: the hooks are captured, not run, until a test runs them. */
let mountedHooks: (() => void)[] = [];
let unmountedHooks: (() => void)[] = [];

vi.mock('vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue')>();
  return {
    ...actual,
    onMounted: (hook: () => void) => {
      mountedHooks.push(hook);
    },
    onUnmounted: (hook: () => void) => {
      unmountedHooks.push(hook);
    },
  };
});

type Listener = { type: string; fn: unknown };

function stubWindow() {
  const added: Listener[] = [];
  const removed: Listener[] = [];
  vi.stubGlobal('window', {
    addEventListener: (type: string, fn: unknown) => added.push({ type, fn }),
    removeEventListener: (type: string, fn: unknown) => removed.push({ type, fn }),
  });
  return { added, removed };
}

function makeDeps() {
  return { newNote: vi.fn(), deleteNote: vi.fn(), renameNote: vi.fn(), saveNote: vi.fn() };
}

/** A fake `KeyboardEvent` with the four fields the shipped handler actually reads, plus a spy for its tail. */
function keyEvent(init: { key: string; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) {
  const preventDefault = vi.fn();
  const event = {
    key: init.key,
    altKey: init.altKey === true,
    ctrlKey: init.ctrlKey === true,
    metaKey: init.metaKey === true,
    preventDefault,
    stopPropagation: vi.fn(),
  } as unknown as KeyboardEvent;
  return { event, preventDefault };
}

function count(haystack: string, needle: string) {
  return haystack.split(needle).length - 1;
}

/** The composable's CODE - the function body only, cut out of its own doc comment AND out of the dep interface's
 *  one-line comments (both quote the guards, the `Alt+…` keys and the stub strings). See the G50 note above. */
const shortcutsBody = shortcutsSource.slice(shortcutsSource.indexOf('export function useShortcuts'));

/** The wiring composable's CODE only - its header comment quotes the very mount hook these counts look for
 *  (gotcha G50), so the header is sliced off before anything is counted. */
const wiringBody = browseWiringSource.slice(browseWiringSource.indexOf('export function useBrowseTreeWiring'));

/** `P4.collapse-2g` RE-POINTS this pair (never deleted): the view's setup return block - where G39's `TS18004` fired
 *  when a listed name stopped existing - is gone, because `<script setup>` hands every top-level binding to the
 *  template. The `<script setup>` body is read now: the block pinned ABSENT, the three stub names pinned where they
 *  are bound. */
const scriptTagAt = browseSource.indexOf('<script setup lang="ts">');
const browseScript = browseSource.slice(scriptTagAt, browseSource.indexOf('\n</script>', scriptTagAt));

let consoleLog: Mock;

/** Every line the code under test logged, as one string - `count` works on strings (G50: the stub strings are
 *  quoted in both files' header comments, so a source-count needs care; a LOG-count does not). */
function logged() {
  return consoleLog.mock.calls.flat().join('\n');
}

beforeEach(() => {
  mountedHooks = [];
  unmountedHooks = [];
  consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('G37 — the clipboard keys are Alt-only (the P3.3 macOS fix, must not regress)', () => {
  it('a bare x / c / v fires nothing and calls no preventDefault: the editor and the browser keep the key', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    for (const key of ['x', 'c', 'v']) {
      const { event, preventDefault } = keyEvent({ key });
      handleKeyDown(event);
      expect(count(logged(), 'action triggered!')).toBe(0);
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(deps.newNote).not.toHaveBeenCalled();
    expect(deps.saveNote).not.toHaveBeenCalled();
  });

  it('Cmd+C / Cmd+V / Cmd+X and Ctrl+C / Ctrl+V / Ctrl+X reach the editor (0 calls, 0 preventDefault)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    for (const key of ['x', 'c', 'v']) {
      for (const mod of [{ metaKey: true }, { ctrlKey: true }, { ctrlKey: true, shiftKey: true }]) {
        const { event, preventDefault } = keyEvent({ key, ...mod });
        handleKeyDown(event);
        expect(count(logged(), 'action triggered!')).toBe(0);
        expect(preventDefault).not.toHaveBeenCalled();
      }
    }
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): the stubs no longer log (old truth
     kept: they logged 'Copy action triggered!', 'Paste action triggered!', 'Cut action triggered!'). The observable
     is the swallow alone (`preventDefault`): the key is not handed to the browser. */
  it('Alt+C / Alt+V / Alt+X reach the app stubs and swallow the key (old truth: the stubs logged first)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    for (const key of ['c', 'v', 'x']) {
      const { event, preventDefault } = keyEvent({ key, altKey: true });
      handleKeyDown(event);
      expect(count(logged(), 'action triggered!')).toBe(0);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }
  });

  it('alt+meta combos keep working exactly as before (the comment that says so is shipped)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const { event, preventDefault } = keyEvent({ key: 'c', altKey: true, metaKey: true });
    handleKeyDown(event);
    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- this asked the shipped
    // 'Copy action triggered!' line; the swallow stands as the pin.
    expect(count(logged(), 'Copy action triggered!')).toBe(0);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('AltGr (ctrlKey AND altKey) fires NOTHING — for a clipboard key and for a hotkey key', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const clipboard = keyEvent({ key: 'c', altKey: true, ctrlKey: true });
    handleKeyDown(clipboard.event);
    expect(count(logged(), 'action triggered!')).toBe(0);
    expect(clipboard.preventDefault).not.toHaveBeenCalled();

    const hotkey = keyEvent({ key: 'n', altKey: true, ctrlKey: true });
    handleKeyDown(hotkey.event);
    expect(deps.newNote).not.toHaveBeenCalled();
    expect(hotkey.preventDefault).not.toHaveBeenCalled();

    const metaCtrl = keyEvent({ key: 'w', metaKey: true, ctrlKey: true });
    handleKeyDown(metaCtrl.event);
    expect(deps.saveNote).not.toHaveBeenCalled();
    expect(metaCtrl.preventDefault).not.toHaveBeenCalled();
  });

  it('typing an ordinary letter or a bare w in the editor never fires an app action', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    for (const key of ['w', 'r', 'n', 'd', 'z']) {
      const { event, preventDefault } = keyEvent({ key });
      handleKeyDown(event);
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(deps.saveNote).not.toHaveBeenCalled();
    expect(deps.renameNote).not.toHaveBeenCalled();
    expect(deps.newNote).not.toHaveBeenCalled();
    expect(deps.deleteNote).not.toHaveBeenCalled();
  });
});

describe('the app hotkey switch (seven cases, unchanged)', () => {
  it.each([
    { key: 'n', dep: 'newNote' as const, label: 'Alt+N' },
    { key: 'd', dep: 'deleteNote' as const, label: 'Alt+D' },
    { key: 'r', dep: 'renameNote' as const, label: 'Alt+R' },
    { key: 'w', dep: 'saveNote' as const, label: 'Alt+W' },
  ])('$label reaches deps.$dep exactly once and calls preventDefault once', ({ key, dep }) => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const { event, preventDefault } = keyEvent({ key, altKey: true });
    handleKeyDown(event);
    expect(deps[dep]).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('Cmd+N and Cmd+W are STILL swallowed (the shipped behaviour, pinned not "improved": D18)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const n = keyEvent({ key: 'n', metaKey: true });
    handleKeyDown(n.event);
    expect(deps.newNote).toHaveBeenCalledTimes(1);
    expect(n.preventDefault).toHaveBeenCalledTimes(1);

    const w = keyEvent({ key: 'w', metaKey: true });
    handleKeyDown(w.event);
    expect(deps.saveNote).toHaveBeenCalledTimes(1);
    expect(w.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('an Alt combination that is not in the switch fires nothing (no invented action)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const { event, preventDefault } = keyEvent({ key: 'z', altKey: true });
    handleKeyDown(event);
    expect(deps.newNote).not.toHaveBeenCalled();
    expect(deps.renameNote).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
    expect(count(logged(), 'action triggered!')).toBe(0);
  });

  it('F2 renames, and only F2 without a modifier (the else-branch tail, unchanged)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const f2 = keyEvent({ key: 'F2' });
    handleKeyDown(f2.event);
    expect(deps.renameNote).toHaveBeenCalledTimes(1);
    expect(f2.preventDefault).toHaveBeenCalledTimes(1);

    // With Alt the key goes down the appHotkey branch, whose switch has no F2 case: the shipped shape.
    const altF2 = keyEvent({ key: 'F2', altKey: true });
    handleKeyDown(altF2.event);
    expect(deps.renameNote).toHaveBeenCalledTimes(1);
    expect(altF2.preventDefault).not.toHaveBeenCalled();
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- these three
     handlers WERE console stubs pinned by their three shipped strings; the strip removed the logs. The stubs stay
     shipped no-ops until P5/P8 owns a real clipboard (`./useShortcuts.ts` carries the dated note). A real clipboard
     must still answer 0 log calls here. */
  it('the three clipboard stubs ship silent now (old truth: they were console stubs, pinned by their three strings)', () => {
    const deps = makeDeps();
    const { handleCut, handleCopy, handlePaste } = useShortcuts(deps);

    handleCut();
    handleCopy();
    handlePaste();
    expect(consoleLog).toHaveBeenCalledTimes(0);
    expect(deps.newNote).not.toHaveBeenCalled();
  });

  it('the deps interface is what the switch reaches now — no handler is reached by closure', () => {
    // Dep wiring only — this test drives the SECOND useShortcuts(order) call below, so destructuring a handler
    // here would be dead code (TS6133).
    const deps = makeDeps();
    useShortcuts(deps);

    const calls: string[] = [];
    const order: ShortcutDeps = {
      newNote: () => calls.push('newNote'),
      deleteNote: () => calls.push('deleteNote'),
      renameNote: () => calls.push('renameNote'),
      saveNote: () => calls.push('saveNote'),
    };
    const composed = useShortcuts(order);
    for (const key of ['n', 'd', 'r', 'w']) {
      composed.handleKeyDown(keyEvent({ key, altKey: true }).event);
    }
    expect(calls).toEqual(['newNote', 'deleteNote', 'renameNote', 'saveNote']);
    expect(deps.newNote).not.toHaveBeenCalled();
  });
});

describe('mounted ONCE — the listener, its removal, and the identity between them', () => {
  it('one useShortcuts call registers exactly one mounted hook and exactly one unmounted hook', () => {
    useShortcuts(makeDeps());
    expect(mountedHooks).toHaveLength(1);
    expect(unmountedHooks).toHaveLength(1);
  });

  it('the mount adds one keydown listener and the unmount removes THE SAME function object', () => {
    const { added, removed } = stubWindow();
    const { handleKeyDown } = useShortcuts(makeDeps());

    mountedHooks[0]!();
    expect(added).toHaveLength(1);
    expect(added[0]!.type).toBe('keydown');
    // Identity, not equality: a fresh arrow in each hook would leak one listener per mount.
    expect(added[0]!.fn).toBe(handleKeyDown);

    unmountedHooks[0]!();
    expect(removed).toHaveLength(1);
    expect(removed[0]!.type).toBe('keydown');
    expect(removed[0]!.fn).toBe(handleKeyDown);
  });

  it('two mounts add two listeners and remove exactly the two they added (no leak, no cross-removal)', () => {
    const { added, removed } = stubWindow();
    const a = useShortcuts(makeDeps());
    const b = useShortcuts(makeDeps());
    expect(mountedHooks).toHaveLength(2);

    mountedHooks[0]!();
    mountedHooks[1]!();
    expect(added).toHaveLength(2);
    expect(added[0]!.fn).toBe(a.handleKeyDown);
    expect(added[1]!.fn).toBe(b.handleKeyDown);
    expect(added[0]!.fn).not.toBe(b.handleKeyDown);

    unmountedHooks[0]!();
    expect(removed).toHaveLength(1);
    expect(removed[0]!.fn).toBe(a.handleKeyDown);
  });

  it('the composable owns the registration: 1 add + 1 remove in its own body, 0 in the view', () => {
    expect(count(shortcutsBody, 'window.addEventListener(')).toBe(1);
    expect(count(shortcutsBody, 'window.removeEventListener(')).toBe(1);
    expect(count(shortcutsBody, 'onMounted(() => {')).toBe(1);
    expect(count(shortcutsBody, 'onUnmounted(() => {')).toBe(1);
    // RE-POINTED by P4.collapse-2a (never softened, never deleted): the view registers no lifecycle hook at all -
    // every one belongs to a composable - and the mount hook that refreshes is pinned in the file that took it.
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, 'window.addEventListener('), 'addEventListener').toBe(0);
      expect(count(source, 'window.removeEventListener('), 'removeEventListener').toBe(0);
      expect(count(source, 'onUnmounted('), 'onUnmounted').toBe(0);
      expect(count(source, 'onMounted('), 'onMounted').toBe(0);
      expect(count(source, 'handleRefresh();'), 'handleRefresh').toBe(0);
    }
    /* RE-POINTED 2026-10-26 by the chrome seam, on top of the `2h` re-point: this pin counts where a file NEEDS a
       Vue primitive, and the composition no longer needs one - its single `reactive` travelled to
       `./useBrowseChromeWiring.ts` with the facade call it wrapped. Same strength: 0 in the view, 0 in the
       composition, 1 in the chrome wiring, 1 in the dialog half (its `reactive` plus its two type-only imports are
       ONE line), and no new `from 'vue'` line anywhere else. */
    expect(count(browseSource, "from 'vue'")).toBe(0);
    expect(count(compositionSource, "from 'vue'")).toBe(0);
    expect(count(chromeWiringSource, "} from 'vue'"), 'the chrome wiring').toBe(1);
    expect(count(dialogViewsSource, "from 'vue'")).toBe(1);
    // ...and the wiring composable owns exactly one mount hook, whose body still only refreshes.
    expect(count(wiringBody, 'onMounted(() => {')).toBe(1);
    expect(count(wiringBody, 'handleRefresh();')).toBe(1);
    expect(count(wiringBody, 'onUnmounted(')).toBe(0);
  });

  it('the mount ORDER survives the move: editor mount, then tree load, then keyboard mount', () => {
    // Vue runs mounted hooks in registration order, and registration order follows the order the composables are
    // CALLED in (`P4.8`, docs/P4-LOG.md §1: the load-bearing decision of this row).
    /* RE-POINTED by `P4.collapse-2h`, not weakened: the three calls moved to
       src/features/browse/useBrowseComposition.ts, so the ORDER is read there - same needles, same relative order.
       Each index is asserted to EXIST first: an `indexOf` answering -1 makes every assertion under it pass
       vacuously (gotcha G52). */
    const editor = compositionSource.indexOf('useMarkdownEditor({');
    const wiring = compositionSource.indexOf('useBrowseTreeWiring({');
    const shortcuts = compositionSource.indexOf('= useShortcuts({');

    expect(editor).toBeGreaterThan(-1);
    expect(wiring).toBeGreaterThan(-1);
    expect(shortcuts).toBeGreaterThan(-1);
    expect(editor < wiring).toBe(true);
    expect(wiring < shortcuts).toBe(true);
    // ...and the move is a MOVE: the three call-shaped needles answer 0 in the view and in the dialog half, which
    // owns no lifecycle hook.
    for (const needle of ['useMarkdownEditor({', 'useBrowseTreeWiring({', 'useShortcuts({']) {
      expect(count(browseSource, needle), needle).toBe(0);
      expect(count(dialogViewsSource, needle), needle).toBe(0);
    }
  });
});

describe('the shape of the move, pinned from source (G37 / G39 / G50)', () => {
  it('the two guards live in the composable, quoted once each in its CODE (its header quotes them too — hence the slice)', () => {
    expect(count(shortcutsBody, 'if (clipboardKey && !event.altKey)')).toBe(1);
    expect(count(shortcutsBody, '!event.ctrlKey')).toBe(1);
    expect(count(shortcutsBody, 'const clipboardKey = key ===')).toBe(1);
    expect(count(shortcutsBody, 'switch (key)')).toBe(1);
    expect(count(shortcutsBody, "case '")).toBe(7);
    expect(count(shortcutsBody, 'F2')).toBe(2); // the `event.key === 'F2'` test and its `// F2 for Renaming` line
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of 'Alt+' in the composable body (10) is OUT -- every
       match is a comment (the seven `// Alt+...` case labels, the macOS note, the doc comments over the switch), so it
       measured wording, not behavior. The keys are pinned behaviorally in this file (the deps-order test and the
       alt-key drives); the switch shape stays pinned above: `switch (key)` at 1, `case '` at 7. */
  });

  it('the switch reaches its four handlers through deps, and the three stubs through local names', () => {
    expect(count(shortcutsBody, 'deps.newNote();')).toBe(1);
    expect(count(shortcutsBody, 'deps.deleteNote();')).toBe(1);
    expect(count(shortcutsBody, 'deps.renameNote();')).toBe(2); // Alt+R AND F2
    expect(count(shortcutsBody, 'deps.saveNote();')).toBe(1);
    expect(count(shortcutsBody, 'handleCopy();')).toBe(1);
    expect(count(shortcutsBody, 'handlePaste();')).toBe(1);
    expect(count(shortcutsBody, 'handleCut();')).toBe(1);
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): 1 -> 0 each -- the three shipped strings left
       `./useShortcuts.ts` with the strip (old truth kept in its dated block); the stub NAMES and the calls the switch
       reaches stay pinned above and below. */
    expect(count(shortcutsBody, "console.log('Copy action triggered!')")).toBe(0);
    expect(count(shortcutsBody, "console.log('Paste action triggered!')")).toBe(0);
    expect(count(shortcutsBody, "console.log('Cut action triggered!')")).toBe(0);
    // No note handler name is reachable from this file any more (it never had them; it must not start).
    expect(count(shortcutsBody, 'handleNewNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleDeleteNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleRenameNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleSaveNote(')).toBe(0);
  });

  it('the composable is imported once and called once - since `2h` in the composition, and nowhere else', () => {
    /* RE-POINTED by `P4.collapse-2h`: the import and the call left the view with the setup body. BOTH spellings are
       counted: the OLD depth `from '../features/navigation/useShortcuts'` answers 0 in all three files, the NEW depth
       the composition needs `from '../navigation/useShortcuts'` (one folder up from src/features/browse/) answers 1
       there and 0 in the other two. Every spelling and count here is exact. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, "from '../features/navigation/useShortcuts'")).toBe(0);
    }
    expect(count(compositionSource, "from '../navigation/useShortcuts'")).toBe(1);
    expect(count(browseSource, "from '../navigation/useShortcuts'")).toBe(0);
    expect(count(dialogViewsSource, "from '../navigation/useShortcuts'")).toBe(0);

    expect(count(compositionSource, 'useShortcuts({')).toBe(1);
    expect(count(browseSource, 'useShortcuts({')).toBe(0);
    expect(count(dialogViewsSource, 'useShortcuts({')).toBe(0);
    expect(count(compositionSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(1);
    for (const dep of [
      'newNote: handleNewNote,',
      'deleteNote: handleDeleteNote,',
      'renameNote: handleRenameNote,',
      'saveNote: handleSaveNote,',
    ]) {
      expect(count(compositionSource, dep), dep).toBe(1);
      expect(count(browseSource, dep), dep).toBe(0);
      expect(count(dialogViewsSource, dep), dep).toBe(0);
    }
  });

  it('the keyboard is gone from the view: no switch, no cases, no stub strings, no ClipboardEvent-shaped code', () => {
    /* `P4.collapse-2h` extends the set to the two files the setup body moved into: a pin must not check only the
       folder a declaration used to sit in. */
    for (const needle of [
      'switch (key)',
      "case 'w':",
      "console.log('Copy action triggered!')",
      "console.log('Paste action triggered!')",
      "console.log('Cut action triggered!')",
      'addEventListener(',
      'removeEventListener(',
      'KeyboardEvent',
    ]) {
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(count(source, needle), needle).toBe(0);
      }
    }
  });

  it('G39: the three stub names the menu thunks call are still bound once, and the block that listed them is gone (1 binding each)', () => {
    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened. The needles stay call-shaped: the view's comments
       name these handlers, so a bare text count would read the comments (G50). There is no return block, so the
       sliced region is the `<script setup>` body and "1 entry each" becomes "1 binding each": one destructuring of
       all three, plus the three menu thunks that call them. `handleKeyDown` is pinned as a DECLARATION the view does
       not have. */
    expect(count(browseScript, 'return {'), 'return {').toBe(0);
    /* RE-POINTED again by `P4.collapse-2h`: the ONE destructuring is the composition's now, still exactly one for
       all three at once - that is the half of this pin proving no name was dropped. The three menu thunks moved with
       it, still 1 each, still deferred. The view keeps its 0s and the dialog half a 0 for each of the four names:
       it hands back the note/node openers, never the clipboard stubs. */
    expect(count(browseSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(0);
    expect(count(compositionSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(1);
    expect(count(dialogViewsSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(0);
    expect(count(browseScript, 'const handleKeyDown')).toBe(0);
    expect(count(compositionSource, 'const handleKeyDown')).toBe(0);
    expect(count(dialogViewsSource, 'const handleKeyDown')).toBe(0);
    for (const thunk of ['() => handleCut(),', '() => handleCopy(),', '() => handlePaste(),']) {
      expect(count(compositionSource, thunk), thunk).toBe(1);
      expect(count(browseSource, thunk), thunk).toBe(0);
      expect(count(dialogViewsSource, thunk), thunk).toBe(0);
    }
  });

  it('the move did not touch the notes-table selection bindings D-5 was closed on', () => {
    expect(count(browseSource, '@update:selectedNote="onTableSelection($event)"')).toBe(2);
  });
});
