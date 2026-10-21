import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';

import { useShortcuts, type ShortcutDeps } from './useShortcuts';
// Vite `?raw` imports (the pattern `src/api/client.test.ts` set in P4.0e): the source text of the view this
// step emptied and of the composable that now owns the keyboard IS the evidence, and it is the only rung that
// can pin the SHAPE of the move (which file holds the listener, whether a name was dropped from the view).
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import shortcutsSource from './useShortcuts?raw';
// P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+"): the view's OWN mount hook - the one that started
// the tree load - moved with the handler it calls, to src/features/browse/useBrowseTreeWiring.ts. Two
// consequences, both pinned below: the view registers NO lifecycle hook any more, and the mount ORDER this
// file used to prove from the view's own statements is now proved from the order of the composable CALLS.
import browseWiringSource from '../browse/useBrowseTreeWiring?raw';

/*
 * P4.8 — why this test exists.
 *
 * Moving a keyboard handler is invisible to every gate. Typecheck, lint, build, format:check and the backend
 * capture pair all stay green if the shortcuts move and the Alt-only rule is broken on the way - the pair cannot
 * see a keypress at all, and the app's clipboard is three `console.log` stubs. So the two guards `P3.3` put in
 * (`if (clipboardKey && !event.altKey) return;` and the `!event.ctrlKey` in the `appHotkey` test, gotcha **G37**)
 * are pinned here as BEHAVIOUR - each case drives the real handler with a fake `KeyboardEvent` and counts what
 * each dep receives and whether `preventDefault()` was called - and the shape of the move is pinned from the
 * source text.
 *
 * Why the handler is driven rather than dispatched: `vitest.config.ts` runs in a `node` environment (no DOM, no
 * real `window`, no real `KeyboardEvent`), and `renderToString` never runs `onMounted` at all (that is `G46`'s
 * other half). So this file mocks `vue`'s two lifecycle hooks to CAPTURE what the composable registers, then
 * calls the captured hooks against a recording `window` stub. That is the honest rung for "mounted once, and the
 * removal detaches exactly what the attach added" - a browser check is what closes "Alt+W really saves", and
 * that check is asked for before the commit (docs/P4-PLAN.md §D's governing rule).
 *
 * GOTCHA **G50** (learned in `P4.7a`, same family as G36) applies to every source pin below: the shipped header
 * comments in BOTH files quote the very lines these tests look for - `if (clipboardKey && !event.altKey)`, the
 * `appHotkey` line, the `removeEventListener` / `addEventListener` pair, the names `handleCut` / `handleCopy` /
 * `handlePaste`. A bare text needle would count the explanation and read green on a broken file. So: needles are
 * call-shaped or import-shaped (`window.addEventListener(`, `() => handleCut(),`,
 * `from '../features/navigation/useShortcuts'`), the composable's own body is SLICED off its doc comment before
 * it is counted, and the view's `return {…}` block is sliced out before its entries are counted. Counts are taken
 * with `split`, never with `new RegExp` (G48: a needle containing `$` `(` `)` matches nothing).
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

/** `P4.collapse-2g` RE-POINTS this pair (re-pointed, never deleted): the view's setup return block - the place
 *  G39's `TS18004` used to fire when a name the block listed stopped existing - is gone, because `<script setup>`
 *  hands every top-level binding to the template by itself. What is read now is the `<script setup>` body, so the
 *  block can be pinned ABSENT and the three stub names can be pinned where they are really bound. */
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

  it('Alt+C / Alt+V / Alt+X run the app stubs and swallow the key', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const cases = [
      { key: 'c', log: 'Copy action triggered!' },
      { key: 'v', log: 'Paste action triggered!' },
      { key: 'x', log: 'Cut action triggered!' },
    ];
    for (const { key, log } of cases) {
      const { event, preventDefault } = keyEvent({ key, altKey: true });
      handleKeyDown(event);
      expect(consoleLog).toHaveBeenCalledWith(log);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }
  });

  it('alt+meta combos keep working exactly as before (the comment that says so is shipped)', () => {
    const deps = makeDeps();
    const { handleKeyDown } = useShortcuts(deps);

    const { event, preventDefault } = keyEvent({ key: 'c', altKey: true, metaKey: true });
    handleKeyDown(event);
    expect(consoleLog).toHaveBeenCalledWith('Copy action triggered!');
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

  it('the three clipboard stubs are still console stubs, with their three shipped strings (P5/P8 owns a real clipboard)', () => {
    const deps = makeDeps();
    const { handleCut, handleCopy, handlePaste } = useShortcuts(deps);

    handleCut();
    handleCopy();
    handlePaste();
    expect(consoleLog).toHaveBeenCalledWith('Cut action triggered!');
    expect(consoleLog).toHaveBeenCalledWith('Copy action triggered!');
    expect(consoleLog).toHaveBeenCalledWith('Paste action triggered!');
    expect(consoleLog).toHaveBeenCalledTimes(3);
    expect(deps.newNote).not.toHaveBeenCalled();
  });

  it('the deps interface is what the switch reaches now — no handler is reached by closure', () => {
    // Called for its dep wiring only — this test drives the SECOND useShortcuts(order) call below, so there is
    // no handler to destructure here (a `handleKeyDown` here would be dead code, TS6133).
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

    mountedHooks[0]();
    expect(added).toHaveLength(1);
    expect(added[0].type).toBe('keydown');
    // Identity, not equality: a fresh arrow in each hook would leak one listener per mount.
    expect(added[0].fn).toBe(handleKeyDown);

    unmountedHooks[0]();
    expect(removed).toHaveLength(1);
    expect(removed[0].type).toBe('keydown');
    expect(removed[0].fn).toBe(handleKeyDown);
  });

  it('two mounts add two listeners and remove exactly the two they added (no leak, no cross-removal)', () => {
    const { added, removed } = stubWindow();
    const a = useShortcuts(makeDeps());
    const b = useShortcuts(makeDeps());
    expect(mountedHooks).toHaveLength(2);

    mountedHooks[0]();
    mountedHooks[1]();
    expect(added).toHaveLength(2);
    expect(added[0].fn).toBe(a.handleKeyDown);
    expect(added[1].fn).toBe(b.handleKeyDown);
    expect(added[0].fn).not.toBe(b.handleKeyDown);

    unmountedHooks[0]();
    expect(removed).toHaveLength(1);
    expect(removed[0].fn).toBe(a.handleKeyDown);
  });

  it('the composable owns the registration: 1 add + 1 remove in its own body, 0 in the view', () => {
    expect(count(shortcutsBody, 'window.addEventListener(')).toBe(1);
    expect(count(shortcutsBody, 'window.removeEventListener(')).toBe(1);
    expect(count(shortcutsBody, 'onMounted(() => {')).toBe(1);
    expect(count(shortcutsBody, 'onUnmounted(() => {')).toBe(1);
    // RE-POINTED by P4.collapse-2a (never softened, never deleted): the view's own mount hook left with the
    // handler it called. The view now registers no lifecycle hook at all - every one of them belongs to a
    // composable - and the mount hook that refreshes is pinned in the file that took it.
    expect(count(browseSource, 'window.addEventListener(')).toBe(0);
    expect(count(browseSource, 'window.removeEventListener(')).toBe(0);
    expect(count(browseSource, 'onUnmounted(')).toBe(0);
    expect(count(browseSource, "from 'vue'")).toBe(1);
    expect(count(browseSource, 'onMounted(')).toBe(0);
    expect(count(browseSource, 'handleRefresh();')).toBe(0);
    // ...and the wiring composable owns exactly one mount hook, whose body still only refreshes.
    expect(count(wiringBody, 'onMounted(() => {')).toBe(1);
    expect(count(wiringBody, 'handleRefresh();')).toBe(1);
    expect(count(wiringBody, 'onUnmounted(')).toBe(0);
  });

  it('the mount ORDER survives the move: editor mount, then tree load, then keyboard mount', () => {
    // Vue runs mounted hooks in registration order, and registration order follows the order the composables
    // are CALLED in the view. `P4.8`'s row in docs/P4-LOG.md §1 calls this the load-bearing decision; the pair
    // it replaced (a statement inside the view followed by the useShortcuts call) is now three calls.
    const editor = browseSource.indexOf('useMarkdownEditor({');
    const wiring = browseSource.indexOf('useBrowseTreeWiring({');
    const shortcuts = browseSource.indexOf('= useShortcuts({');

    expect(editor).toBeGreaterThan(-1);
    expect(wiring).toBeGreaterThan(-1);
    expect(shortcuts).toBeGreaterThan(-1);
    expect(editor < wiring).toBe(true);
    expect(wiring < shortcuts).toBe(true);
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
    expect(count(shortcutsBody, 'Alt+')).toBe(10); // seven `// Alt+…` case comments + the three in the macOS comment
  });

  it('the switch reaches its four handlers through deps, and the three stubs through local names', () => {
    expect(count(shortcutsBody, 'deps.newNote();')).toBe(1);
    expect(count(shortcutsBody, 'deps.deleteNote();')).toBe(1);
    expect(count(shortcutsBody, 'deps.renameNote();')).toBe(2); // Alt+R AND F2
    expect(count(shortcutsBody, 'deps.saveNote();')).toBe(1);
    expect(count(shortcutsBody, 'handleCopy();')).toBe(1);
    expect(count(shortcutsBody, 'handlePaste();')).toBe(1);
    expect(count(shortcutsBody, 'handleCut();')).toBe(1);
    expect(count(shortcutsBody, "console.log('Copy action triggered!')")).toBe(1);
    expect(count(shortcutsBody, "console.log('Paste action triggered!')")).toBe(1);
    expect(count(shortcutsBody, "console.log('Cut action triggered!')")).toBe(1);
    // No note handler name is reachable from this file any more (it never had them; it must not start).
    expect(count(shortcutsBody, 'handleNewNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleDeleteNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleRenameNote(')).toBe(0);
    expect(count(shortcutsBody, 'handleSaveNote(')).toBe(0);
  });

  it('Browse.vue imports the composable and calls it exactly once', () => {
    expect(count(browseSource, "from '../features/navigation/useShortcuts'")).toBe(1);
    expect(count(browseSource, 'useShortcuts({')).toBe(1);
    expect(count(browseSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(1);
    expect(count(browseSource, 'newNote: handleNewNote,')).toBe(1);
    expect(count(browseSource, 'deleteNote: handleDeleteNote,')).toBe(1);
    expect(count(browseSource, 'renameNote: handleRenameNote,')).toBe(1);
    expect(count(browseSource, 'saveNote: handleSaveNote,')).toBe(1);
  });

  it('the keyboard is gone from the view: no switch, no cases, no stub strings, no ClipboardEvent-shaped code', () => {
    expect(count(browseSource, 'switch (key)')).toBe(0);
    expect(count(browseSource, "case 'w':")).toBe(0);
    expect(count(browseSource, "console.log('Copy action triggered!')")).toBe(0);
    expect(count(browseSource, "console.log('Paste action triggered!')")).toBe(0);
    expect(count(browseSource, "console.log('Cut action triggered!')")).toBe(0);
    expect(count(browseSource, 'addEventListener(')).toBe(0);
    expect(count(browseSource, 'removeEventListener(')).toBe(0);
    expect(count(browseSource, 'KeyboardEvent')).toBe(0);
  });

  it('G39: the three stub names the menu thunks call are still bound once, and the block that listed them is gone (1 binding each)', () => {
    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened. The needles are call-shaped exactly as before:
       the view's P4.8 comments name these handlers, so a bare text count would read those comments (G50) - the
       setup block used to be the sliced region. There is no block, so the region is the `<script setup>` body and
       the claim "1 entry each" becomes "1 binding each": one destructuring of all three from the composable, plus
       the three menu thunks that still call them. `handleKeyDown` was never in the block and is still not a
       template binding: pinned as a DECLARATION the view does not have. */
    expect(count(browseScript, 'return {'), 'return {').toBe(0);
    expect(count(browseSource, 'const { handleCut, handleCopy, handlePaste } = useShortcuts({')).toBe(1);
    expect(count(browseScript, 'const handleKeyDown')).toBe(0);
    expect(count(browseSource, '() => handleCut(),')).toBe(1);
    expect(count(browseSource, '() => handleCopy(),')).toBe(1);
    expect(count(browseSource, '() => handlePaste(),')).toBe(1);
  });

  it('the move did not touch the notes-table selection bindings D-5 was closed on', () => {
    expect(count(browseSource, '@update:selectedNote="onTableSelection($event)"')).toBe(2);
  });
});
