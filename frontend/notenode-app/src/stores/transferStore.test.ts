import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, watch } from 'vue';

import { useTransferStore } from './transferStore';
/* The 2026-12-18 pins below are SOURCE TEXT, the `editorStore.test.ts` idiom (Vite `?raw`, no `node:fs`, 0 jsdom --
   `vitest.config.ts` runs `environment: 'node'` and this project installs neither jsdom nor @vue/test-utils): the
   chord and the composer wiring are claims about what the two features DO with the slot, and the two features are
   never mounted by this suite. `?raw` on a `.ts` and on a `.vue` already works in this harness, so the scoped
   stylesheet door in `vitest.config.ts` is UNMOVED by this file -- 0 stylesheet is read here. */
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (the editor split): the editor half of this seam -- the chord, the containment range, the copy
   trick -- stands in `../features/editor/editorTransfer.ts`, and the older `instance.getValue()` site this file counts
   is the save's, in `../features/editor/noteSave.ts`. THE COMPOSABLE is still read here: it registers the chord on the
   window and it owns the instance the transfer's guards ask about. */
import editorTransferSource from '../features/editor/editorTransfer?raw';
import noteSaveSource from '../features/editor/noteSave?raw';
// the `.vue` suffix is load-bearing on a `?raw` import -- `BrowseView.vue?raw` in `editorStore.test.ts` spells it so
import composerSource from '../features/assistant/components/Composer.vue?raw';
// NEW 2026-12-19 (the visible-half gate): the two files that mount the two footers the one slot has to choose between
import browseViewSource from '../views/BrowseView.vue?raw';
import mobileLayoutSource from '../components/MobileLayout.vue?raw';
import transferStoreSource from './transferStore?raw';
// NEW 2026-12-19 (the mobile wake): the file that owns `mobileMode` is the ONE call site of the store's wake
import layoutPanelsSource from '../features/navigation/useLayoutPanels?raw';

/*
 * 2026-12-18 -- the transfer store (option A MVP: cross-panel selection transfer, editor -> assistant draft, the
 * owner's ordered word "Implement MVP of option A").
 *
 * What the store is: the ONE seam between `src/features/editor/**` and `src/features/assistant/**`, which import 0
 * from each other. The editor composable writes the selected markdown; the assistant composer reads it out into its
 * draft. What this file can pin, because the harness mounts nothing:
 *  - the initial value and the shared instance (the two features ask for the same slot);
 *  - the ONE-SHOT rule: `consumePendingDraft` returns the text and empties the slot in the same act, so a press lands
 *    once -- proved on the watcher the composer actually uses, not on a hand-written second read;
 *  - that an empty selection stores nothing (the silent no-op has two halves: the chord's and this store's);
 *  - that the store issues 0 request and writes 0 storage: state only, like `editorStore.ts` and `notesStore.ts`;
 *  - the two seams as source text -- the chord handler exists and reads Vditor's `getSelection()`, the composer reads
 *    the slot through its own `appendDraft` -- and the cross-feature import property the bridge exists to keep.
 *
 * What this file is NOT: a proof that a real Ctrl+Shift+K press carries a real selection (that needs a browser and is
 * the owner's reading), and a proof about what the draft looks like after the append -- the newline-join belongs to
 * `Composer.vue`'s `appendDraft`, which the drop/paste act of 17 Dec 2026 already owns.
 */

beforeEach(() => {
  setActivePinia(createPinia());
});

/* The block-comment form and the line-comment form, each replaced by a space -- the comment-stripped-slice idiom this
   tree already pins with. It exists here because prose is allowed to NAME a folder or a storage API and code is not:
   the headers above name `../assistant/components/Composer.vue` and the `fcp_*` namespace in prose, and neither name
   may answer a negative test below. */
const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

describe('transferStore (the one-shot slot between the two panels)', () => {
  it('starts with nothing waiting', () => {
    const store = useTransferStore();

    expect(store.$id).toBe('transfer');
    expect(store.pendingDraft).toBeNull();
  });

  it('every caller of useTransferStore() gets the one instance - the editor and the composer share the slot', () => {
    expect(useTransferStore()).toBe(useTransferStore());
  });

  it('sendToAssistant stores the text it is given, and a later press replaces what is waiting', () => {
    const store = useTransferStore();

    store.sendToAssistant('# first selection');
    expect(store.pendingDraft).toBe('# first selection');

    store.sendToAssistant('# second selection');
    expect(store.pendingDraft).toBe('# second selection');
  });

  it('an empty selection stores nothing - the no-op has a store half too', () => {
    const store = useTransferStore();

    store.sendToAssistant('');

    expect(store.pendingDraft).toBeNull();

    // and a refusal does not wipe what is already waiting
    store.sendToAssistant('# waiting');
    store.sendToAssistant('');

    expect(store.pendingDraft).toBe('# waiting');
  });

  it('consumePendingDraft returns the text ONCE - the read and the clear are one act', () => {
    const store = useTransferStore();

    store.sendToAssistant('# one press');

    expect(store.consumePendingDraft()).toBe('# one press');
    expect(store.pendingDraft).toBeNull();
    // the second read, from whatever caller it comes, answers nothing
    expect(store.consumePendingDraft()).toBeNull();
  });

  it('nothing waiting means consume answers null and writes nothing', () => {
    const store = useTransferStore();

    expect(store.consumePendingDraft()).toBeNull();
    expect(store.pendingDraft).toBeNull();
  });

  it('wake bumps the tick, writes 0 slot, and a watcher of the pair re-runs on the tick alone (2026-12-19)', () => {
    /* THE WAKE, the owner's ordered fix on his report VERBATIM "in mobile mode it does not work": the mobile
       Composer declines a transfer while its panel is `v-show`-hidden, and the chip flip that makes it visible
       changes 0 value in the slot -- so a tick the layout bumps is what re-runs the decline-or-consume. */
    const store = useTransferStore();

    expect(store.wakeTick).toBe(0);
    store.wake();
    store.wake();
    expect(store.wakeTick).toBe(2);
    expect(store.pendingDraft).toBeNull();

    // a wake over a waiting slot leaves the transfer standing for the next read
    store.sendToAssistant('# waiting');
    store.wake();
    expect(store.pendingDraft).toBe('# waiting');

    // the pair the Composer watches (its own visibility gate aside): the tick ALONE wakes it, and lands nothing
    const wakes: number[] = [];
    watch([() => store.pendingDraft, () => store.wakeTick], () => {
      wakes.push(1);
    });

    store.wake();

    return nextTick().then(() => {
      expect(wakes.length).toBe(1);
      expect(store.pendingDraft).toBe('# waiting');
    });
  });

  it('a watcher of the slot fires for the write and appends nothing for the consume (the composer path)', () => {
    /* The shape `Composer.vue` mounts: a watcher on the state field whose handler does the consume. In the node
       harness `watch` + `nextTick` runs with 0 component, 0 jsdom. The consume's own null write wakes the watcher a
       SECOND time, and the second wake appends nothing - which is what "it fires once" actually means. */
    const store = useTransferStore();
    const landed: string[] = [];

    watch(
      () => store.pendingDraft,
      () => {
        const pending = store.consumePendingDraft();
        if (pending === null) return;
        landed.push(pending);
      },
    );

    store.sendToAssistant('# selected text');

    return nextTick().then(() => {
      expect(landed).toEqual(['# selected text']);
      expect(store.pendingDraft).toBeNull();

      // a re-run of the watcher with an empty slot lands nothing
      store.pendingDraft = null;

      return nextTick();
    });
  });

  it('this store issues no request and writes no storage: state only', () => {
    const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';"; // G36: built from pieces, 0 self-match

    expect(transferStoreSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(transferStoreSource).not.toContain('../api/client');
    expect(transferStoreSource).not.toContain('api/endpoints');
    // `src/features/assistant/session.ts` keeps the fork era's `fcp_*` localStorage namespace; this bridge writes none
    // -- and the header above NAMES that namespace in prose, so the needle runs on the comment-stripped text
    expect(codeOnly(transferStoreSource)).not.toContain('localStorage');
    expect(transferStoreSource).toContain("defineStore('transfer'");
    expect(transferStoreSource).toContain('pendingDraft: null');
  });
});

describe('the two seams, pinned as source text (2026-12-18, option A MVP)', () => {
  it('the editor half: the chord handler exists, asks the vendor for a copy, and is scoped by containment (RE-POINTED 2026-12-19 SECOND ACT: it reads 0 selection of its own -- the copy event answers) (RE-POINTED 2026-12-21 BY THE EDITOR SPLIT: the whole half now stands in `./editorTransfer.ts` -- 0 needle dropped, 0 count weakened, and the window registration pair still stands in the composable that owns the instance)', () => {
    // both files of this feature ask the store: the transfer for its slots, the composable for the panel it publishes
    expect(editorTransferSource).toContain("import { useTransferStore } from '../../stores/transferStore';");
    expect(markdownEditorSource).toContain("import { useTransferStore } from '../../stores/transferStore';");
    expect(editorTransferSource).toContain('const sendSelectionToAssistant = (event: KeyboardEvent) => {');
    // the chord: Ctrl or Cmd, plus Shift, and never with Alt (G37's AltGr lesson)
    expect(editorTransferSource).toContain("const isChordKey = event.key.toLowerCase() === 'k';");
    expect(editorTransferSource).toContain('const ctrlOrCmd = (event.ctrlKey || event.metaKey) && !event.altKey;');
    expect(editorTransferSource).toContain('if (!isChordKey || !event.shiftKey || !ctrlOrCmd) return;');
    // the scope: the target must sit inside the container the live instance was built into
    expect(editorTransferSource).toContain(
      'const container = document.getElementById(editorContainerId(isMobileLayout.value));',
    );
    /* RE-POINTED 2026-12-19 (the FENCE act -- the owner's ordered fix, his report VERBATIM "the selection should be
       taken INSIDE the vditor instance, there is a problem with ```md for instance", closing the tester's finding
       quoted VERBATIM beside the code: "the chord gates on event.target containment -- a preview-half selection
       leaves the keydown target outside the editor element so the chord refuses before the fallback runs"). THE
       NEEDLE THIS ROW USED TO PIN IS GONE -- `if (container === null || !(target instanceof Node) ||
       !container.contains(target)) return;` answers 0 in that file now -- and the chord accepts on the SELECTION
       instead: `containedSelectionRange(container)` answers a Range only when BOTH ends sit inside the live
       container. THE SCOPE CLAIM ABOVE STANDS UNMOVED, asked of the range instead of the target: the container is
       still `#vditor` / `#vditorMobile`, so the assistant composer (its text lives in its own Vditor,
       `../assistant/components/Composer.vue` -> `VEditor.vue`), a table cell, a tree field, a rename input and a
       dialog are still 0 contained node and still refuse. WHAT THE CHORD READS OF THE EVENT NOW: the keys only. */
    expect(count(editorTransferSource, '!(target instanceof Node) || !container.contains(target)')).toBe(0); // the 2026-12-18 gate line, GONE -- named by its own absence, the idiom this suite uses elsewhere
    expect(editorTransferSource).toContain('if (containedSelectionRange(container) === null) return;');
    expect(count(codeOnly(editorTransferSource), 'event.target')).toBe(0);
    // the read, and both silent refusals it answers
    /* RE-POINTED 2026-12-19 (preview-half fallback -- the owner's ordered fix, his report on the chord VERBATIM
       "not working"): `const` -> `let` on the read line. That is the ONE line of the 2026-12-18 handler the fix
       edits, because the dated fallback must be able to fill `selected`. The refusal line below this one stands
       UNMOVED -- it is now the FINAL gate, asked after the fallback, and it pins the same text as before.
       RE-POINTED A FOURTH TIME 2026-12-19, same day (SECOND ACT, the copy trick -- the owner's word VERBATIM "the
       trick is to ask veditor to do a copy of the selection, grab the clipboard data, and push it"): THE THREE ROWS
       THIS NOTE RE-POINTED ARE GONE. The body reads 0 selection off the instance and 0 text off the range as
       PAYLOAD; what it pushes is what the vendor wrote into the copy event. The refusal ORDER stands: no instance,
       no contained range, no readable text, no clipboard data. */
    expect(count(codeOnly(editorTransferSource), 'let selected = instance.getSelection() as string | undefined;')).toBe(
      0,
    );
    expect(count(codeOnly(editorTransferSource), "if (selected === undefined || selected === '') return false;")).toBe(
      0,
    );
    expect(editorTransferSource).toContain('if (range === null) return false;');
    expect(editorTransferSource).toContain("if (range.toString().trim() === '') return false;");
    expect(editorTransferSource).toContain('transferStore.sendToAssistant(captured);');
    /* NEW PINS 2026-12-19 (preview-half fallback): three claims on the new source text -- the fallback reads the
       WINDOW selection when the instance read answers nothing; the range must be contained at BOTH of its ends in
       the same editor container (`container.contains` on `startContainer` and on `endContainer` -- the container is
       `#vditor`, so this covers the preview half); and what the fallback hands on is the TRIMMED range text, a trim
       to `''` landing on the refusal pinned above. */
    expect(editorTransferSource).toContain('const sel = window.getSelection();');
    /* RE-POINTED A SECOND TIME 2026-12-19 (the FENCE act): the count is UNMOVED at 2 and the reason moved -- the
       both-ends pair left the fallback body and became the ONE implementation of `containedSelectionRange`, which
       the chord gate and the fallback now share. `getSelection()` is read ONCE per transfer, and the SAME range
       feeds the fallback text and the fence rebuild. */
    expect(count(codeOnly(editorTransferSource), 'container.contains(range.')).toBe(2);
    /* RE-POINTED A THIRD TIME 2026-12-19, same day (the owner's ordered SUPERSESSION of the fence act, his word
       VERBATIM "It does not make sense, you should get the data by retrieving it directly on the vditor
       instance!"): the rows above stand UNMOVED -- the chord, the gate on the RANGE, the fallback and its trimmed
       text all still answer 1. WHAT MOVED: the FENCE read no longer walks DOM from the range's ends -- it
       line-scans the INSTANCE's own markdown and transfers the fence block VERBATIM. THE NEW SEAM PINS: the
       transfer asks `fenceBlockHolding(instance.getValue(), selected)` ONCE, and that `instance.getValue()` read
       answers 2 in the file (this transfer read + the save's `liveValue`); the full set of dead walker needles is
       pinned, dated, in `../features/editor/useMarkdownEditor.test.ts`.
       RE-POINTED A FOURTH TIME 2026-12-19, same day (SECOND ACT, the copy trick): the fence read this note named is
       GONE with its helper -- `fenceBlockHolding` answers 0 in the code and so does the trimmed-text payload line,
       both pinned dated in `../features/editor/useMarkdownEditor.test.ts`. THE SEAM NOW IS THE COPY EVENT: the
       transfer asks the vendor for a copy, binds a bubble listener on the container AND on the vendor's own
       `.vditor-reset` copy nodes (the IR `pre`, `node_modules/vditor/dist/index.js:12172`, and the preview `div`,
       :12489 -- `IR.prototype.copy` calls `stopPropagation()` at :12189, which is why the container ALONE is deaf
       for an IR selection), reads `getData('text/plain')` off the event that same handler `setData`'d at :12196,
       and pushes it. `instance.getValue()` drops back to its ONE older site (the save's `liveValue`), and
       `getSelection()` to its ONE older site (the containment helper's own window read). */
    expect(count(codeOnly(editorTransferSource), 'fenceBlockHolding')).toBe(0);
    expect(count(codeOnly(editorTransferSource), "document.execCommand('copy')")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "addEventListener('copy', grabCopy)")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "getData('text/plain')")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "querySelectorAll('.vditor-reset')")).toBe(1);
    // RE-POINTED 2026-12-20 (the owner's ordered iPad narrow-column toolbar, option 2): 1 -> 2. The second site is the
    // carry read of the new width-crossing rebuild (`rebuildForToolbarWidth` reads the live text out before it destroys,
    // exactly as the two rebuild watches do). 0 selection read joined that route: the two rows above it stand.
    /* RE-POINTED 2026-12-21 (the editor split): 2 became 1 + 1, and 0 of them is in the transfer -- the transfer asks the
       vendor for a copy and reads 0 value off the editor. The rebuild's carry read stands in the composable; the save's
       `liveValue` read went to `./noteSave.ts` with the save body. */
    expect(count(codeOnly(markdownEditorSource), 'instance.getValue()')).toBe(1);
    expect(count(codeOnly(noteSaveSource), 'instance.getValue()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'instance.getValue()')).toBe(0);
    /* RE-POINTED 2026-12-19 (preview-half fallback): 1 -> 2. The second `getSelection()` match is the fallback's
       own `window.getSelection()` read; the Vditor instance read is still exactly 1, and the `setSelection` pin
       below is UNMOVED at 0. RE-POINTED AGAIN 2026-12-19 (SECOND ACT, the copy trick): 2 -> 1 -- the instance read
       left the file, and what stands is the containment helper's own `window.getSelection()`.
       RE-POINTED A SECOND TIME 2026-12-19 (the fence act): the count is UNMOVED at 2 and the reason moved -- the
       both-ends pair left the fallback body and became the ONE implementation of `containedSelectionRange`, which
       the chord gate and the fallback now share. `getSelection()` is read ONCE per transfer, and the SAME range
       feeds the fallback text and the fence rebuild. */
    expect(count(codeOnly(editorTransferSource), 'getSelection()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'setSelection')).toBe(0);
    // the registration pair, on the useShortcuts.ts idiom: the same function object both ways
    expect(markdownEditorSource).toContain("window.addEventListener('keydown', sendSelectionToAssistant);");
    expect(markdownEditorSource).toContain("window.removeEventListener('keydown', sendSelectionToAssistant);");
    // and the store write is the ONLY thing the chord does: 0 Notify, 0 dictionary row keyed for it
    // RE-POINTED 2026-12-21 (the editor split): the write lives in the transfer file; the composable registers the chord
    // and hands it the transfer, spelling 0 write of its own.
    expect(count(editorTransferSource, 'sendToAssistant(')).toBe(1);
    expect(count(markdownEditorSource, 'sendToAssistant(')).toBe(0);
  });

  it('the assistant half: the composer reads the slot through its own appendDraft, and sends nothing', () => {
    expect(composerSource).toContain("import { useTransferStore } from '../../../stores/transferStore';");
    expect(composerSource).toContain('() => transferStore.pendingDraft,');
    expect(composerSource).toContain('const pending = transferStore.consumePendingDraft();');
    expect(composerSource).toContain('appendDraft(pending);');
    // the draft rule is REUSED, not re-spelled: still exactly one newline-join in this footer ...
    expect(count(composerSource, "emit('update:msgInput',")).toBe(2); // appendDraft + the VEditor forwarding
    expect(count(composerSource, 'function appendDraft(text: string): void {')).toBe(1);
    expect(count(composerSource, 'const pending = transferStore.consumePendingDraft();')).toBe(1);
    // ... and nothing here sends: the Send guard stands as the drop act left it
    expect(composerSource).toContain('if (props.busy || !props.msgInput.trim()) return;');
    expect(composerSource).toContain('{ immediate: true },');
  });

  /* NEW PINS 2026-12-19 (THE VISIBLE-HALF GATE -- the owner's ordered fix on the editor toolbar AI button, his report
     VERBATIM "the success toast fires ... but the text NEVER appears in the visible Message composer"). THE BREAK, as
     source text: `BrowseView.vue` mounts BOTH layout halves, so TWO composer footers watch the one slot, and the half
     mounted FIRST -- the mobile one, mounted from page load behind `v-show` and hidden from 1024 px up by the `lt-md`
     root class -- took it with its own consume and filled a draft behind a `display:none` ancestor. THE FIX, as source
     text: a footer whose own element answers 0 client rects declines BEFORE the consume and writes nothing, so the slot
     stands for the half the owner is looking at. 0 store line moved: the one-shot rule this file owns is UNMOVED. */
  it('the visible-half gate: a footer under the hidden layout half declines the slot (2026-12-19)', () => {
    // THE PREMISE, pinned on the files that mount it: one view, two halves, and the mobile assistant panel mounted
    // (`v-show` at `MobileLayout.vue:119`, never `v-if`) whatever the mode chip answers.
    expect(browseViewSource).toContain('<DesktopLayout');
    expect(browseViewSource).toContain('<MobileLayout');
    expect(count(browseViewSource, ':show-assistant="showAssistant"')).toBe(2);
    expect(count(mobileLayoutSource, '<AssistantChat />')).toBe(1);
    expect(mobileLayoutSource).toContain('v-show="mobileMode');
    expect(mobileLayoutSource).toContain('class="row q-pa-none q-ma-none lt-md"');
    // THE GATE: its own element read, asked ONCE, and asked BEFORE the consume -- a declining half writes nothing.
    expect(composerSource).toContain('const composerEl = ref<HTMLElement | null>(null);');
    expect(composerSource).toContain('function isComposerVisible(): boolean {');
    expect(composerSource).toContain('return el === null || el.getClientRects().length > 0;');
    expect(composerSource).toContain('if (!isComposerVisible()) return;');
    expect(count(composerSource, 'isComposerVisible()')).toBe(2); // the declaration + the one ask
    expect(
      composerSource.indexOf('if (!isComposerVisible()) return;') <
        composerSource.indexOf('const pending = transferStore.consumePendingDraft();'),
      'the decline lands before the consume, not after it',
    ).toBe(true);
    // the ref sits on the footer this footer owns: ONE attribute added, 0 element added, 0 element moved
    expect(count(composerSource, 'ref="composerEl"')).toBe(1);
    // and the three rules this act must not have touched still stand: one consume, one newline-join, one immediate wake
    expect(count(composerSource, 'const pending = transferStore.consumePendingDraft();')).toBe(1);
    expect(count(composerSource, "emit('update:msgInput',")).toBe(2);
    expect(composerSource).toContain('{ immediate: true },');
  });

  it('the wake pair as source text: watch source [slot, tick], decline-before-consume UNMOVED, wake at the mobile assistant switch (2026-12-19)', () => {
    // THE COMPOSER HALF: the watch source is the pair, spelled ONCE each; the old single-slot source line is gone.
    expect(composerSource).toContain('[() => transferStore.pendingDraft, () => transferStore.wakeTick],');
    expect(count(composerSource, '() => transferStore.pendingDraft,')).toBe(1);
    expect(count(composerSource, '() => transferStore.wakeTick')).toBe(1);
    // THE GATE ACT OF THE SAME DAY STANDS UNMOVED beside the pair: the decline still lands BEFORE the consume,
    // and the consume is still the only way the slot empties (one call, one immediate wake).
    expect(composerSource).toContain('if (!isComposerVisible()) return;');
    expect(
      composerSource.indexOf('if (!isComposerVisible()) return;') <
        composerSource.indexOf('const pending = transferStore.consumePendingDraft();'),
      'the decline lands before the consume, not after it',
    ).toBe(true);
    expect(count(composerSource, 'const pending = transferStore.consumePendingDraft();')).toBe(1);
    expect(composerSource).toContain('{ immediate: true },');

    // THE STORE HALF: the tick is state, initialised at 0, bumped by ONE action line that writes 0 slot.
    expect(transferStoreSource).toContain('wakeTick: number;');
    expect(transferStoreSource).toContain('wakeTick: 0,');
    expect(count(codeOnly(transferStoreSource), 'this.wakeTick += 1;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'this.pendingDraft = null;')).toBe(1); // consume-only, unmoved

    // THE WAKE POINT: the mobile branch of the mode-chip handler in its owner file -- after the desktop branch
    // returns (desktop stays wake-free) and after the chip's mode lands. The ONE wake call of the whole owner.
    expect(layoutPanelsSource).toContain("import { useTransferStore } from '../../stores/transferStore';");
    expect(layoutPanelsSource).toContain("if (mobileMode.value === 'assistant') {");
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wake();')).toBe(1);
    expect(layoutPanelsSource.indexOf('if (!isMobile) {')).toBeLessThan(
      layoutPanelsSource.indexOf('useTransferStore().wake();'),
    );
    expect(layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);')).toBeLessThan(
      layoutPanelsSource.indexOf('useTransferStore().wake();'),
    );
  });

  /* THE DEFERRAL, 2026-12-19 (second act of the same mobile wake row, at the owner's ordered word "not working IN
     MOBILE MODE"). MEASURED LIVE (chromium Pixel 7 emulation 412 x 839, 0 login: every `/api/**` answered by a
     scratch stub; scratch runners under `~/Downloads/nn_mobile_repro_20261219/`): the chip press called the wake
     while the mobile assistant wrapper still answered `display: none` -- the composer footer answered 0 client
     rects, `consumePendingDraft` was asked 0 time and the slot stayed filled at 102 chars; the SAME wake re-run
     one render later (9 ms later, footer 95 px tall) made the app's own composer consume it, with 0 line of
     `Composer.vue` touched. So the claim this row pins is not only WHERE the wake is called but WHEN: after the
     render the mode write queues. */
  it('the wake runs AFTER the render the mode write queues -- 0 synchronous wake (2026-12-19)', () => {
    // the one wake call of the whole owner is still ONE, and it now sits inside a named callback
    // (2026-12-19 THIRD ACT: `useTransferStore().wake();` is still exactly ONE -- the forward wake stands UNMOVED; the
    // reverse direction added its own action `wakeEditor()`, counted in `transferStoreReverse.test.ts`.)
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wake();')).toBe(1);
    expect(count(codeOnly(layoutPanelsSource), 'const wakeTheTransfer = () => {')).toBe(1);
    // that callback is handed to Vue's own render queue: ONE `nextTick` call in the file, and it carries the name
    // RE-POINTED 2026-12-19 THIRD ACT (the reverse wake, the REMAINS fix of the "Copy to Editor" transfer): ONE became
    // TWO -- the forward deferral below and the new `nextTick(wakeTheEditorHalf)` of the reverse watcher, in the ratio
    // 1:1 with the two wake callbacks. The 1 above stands as the measurement of the tree it was written on.
    expect(count(codeOnly(layoutPanelsSource), 'nextTick(')).toBe(2);
    expect(codeOnly(layoutPanelsSource)).toContain('nextTick(wakeTheTransfer);');
    // the order the older row pinned stands UNMOVED, now measured against the callback rather than the call
    expect(layoutPanelsSource.indexOf('if (!isMobile) {')).toBeLessThan(
      layoutPanelsSource.indexOf('const wakeTheTransfer = () => {'),
    );
    expect(layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);')).toBeLessThan(
      layoutPanelsSource.indexOf('const wakeTheTransfer = () => {'),
    );
    // and the deferral was bought with 0 timer, 0 poll, 0 observer and 0 watcher added to that file
    // RE-POINTED 2026-12-19 THIRD ACT: 0 `watch(` became ONE, the reverse wake watcher that consumes the store's
    // `editorWakeTick` and lands the mobile mode on the editor half -- the forward deferral above is still bought with
    // 0 timer, 0 poll and 0 observer, and the reverse one is bought the same way. The 0 above stands as the measurement
    // of the tree it was written on.
    expect(count(codeOnly(layoutPanelsSource), 'setTimeout(')).toBe(0);
    expect(count(codeOnly(layoutPanelsSource), 'setInterval(')).toBe(0);
    expect(count(codeOnly(layoutPanelsSource), 'watch(')).toBe(1);
  });

  it('the bridge keeps its property: neither feature imports the other (0 site, both ways)', () => {
    expect(codeOnly(markdownEditorSource)).not.toContain('/assistant/');
    expect(codeOnly(composerSource)).not.toContain('/editor/');
    // and both reach the middle, which is the only shared name between them
    expect(markdownEditorSource).toContain('stores/transferStore');
    expect(composerSource).toContain('stores/transferStore');
  });
});

/** Built from pieces (gotcha **G36**), like `editorStore.test.ts`: a needle spelled as one literal can match the
 *  assertion that spells it. */
function count(source: string, needle: string): number {
  let n = 0;
  let at = source.indexOf(needle);
  while (at !== -1) {
    n++;
    at = source.indexOf(needle, at + needle.length);
  }
  return n;
}
