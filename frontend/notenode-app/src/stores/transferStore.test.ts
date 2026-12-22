import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, watch } from 'vue';

import { useTransferStore } from './transferStore';
/* The pins below are SOURCE TEXT, the `editorStore.test.ts` idiom (Vite `?raw`, no `node:fs`, 0 jsdom, 0 mount --
   `vitest.config.ts` runs `environment: 'node'`, and neither jsdom nor @vue/test-utils is installed): the chord and the
   composer wiring are claims about what the two features DO with the slot, and this suite mounts neither. `?raw` works
   on a `.ts` and on a `.vue` here, so the scoped stylesheet door in `vitest.config.ts` is UNMOVED -- 0 stylesheet read. */
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (the editor split): the editor half of this seam -- the chord, the containment range, the copy
   trick -- stands in `../features/editor/editorTransfer.ts`, the save's `instance.getValue()` site in
   `../features/editor/noteSave.ts`. The composable is still read here: it registers the chord and owns the instance the
   transfer's guards ask about. */
import editorTransferSource from '../features/editor/editorTransfer?raw';
import noteSaveSource from '../features/editor/noteSave?raw';
/* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the width-crossing rebuild --
   and with it the ONE `instance.getValue()` read the composable held -- travelled to `../features/editor/editorBuild.ts`
   with the rebuild routes that pay them. The composable is still read here: it registers the chord and owns the
   instance the transfer's guards ask about. */
import editorBuildSource from '../features/editor/editorBuild?raw';
// the `.vue` suffix is load-bearing on a `?raw` import -- `BrowseView.vue?raw` in `editorStore.test.ts` spells it so
import composerSource from '../features/assistant/components/Composer.vue?raw';
// NEW 2026-12-19 (the visible-half gate): the two files that mount the two footers the one slot has to choose between
import browseViewSource from '../views/BrowseView.vue?raw';
import mobileLayoutSource from '../components/MobileLayout.vue?raw';
import transferStoreSource from './transferStore?raw';
// NEW 2026-12-19 (the mobile wake): the file that owns `mobileMode` is the ONE call site of the store's wake
import layoutPanelsSource from '../features/navigation/useLayoutPanels?raw';

/*
 * 2026-12-18 -- the transfer store (option A MVP: cross-panel selection transfer, editor -> assistant draft).
 *
 * The store is the ONE seam between `src/features/editor/**` and `src/features/assistant/**`, which import 0 from
 * each other: the editor composable writes the selected markdown, the assistant composer reads it out into its draft.
 * The harness mounts nothing, so what this file can pin is:
 *  - the initial value and the shared instance (the two features ask for the same slot);
 *  - the ONE-SHOT rule: `consumePendingDraft` returns the text and empties the slot in the same act, so a press lands
 *    once -- proved on the watcher the composer actually uses, not on a hand-written second read;
 *  - that an empty selection stores nothing (the silent no-op has two halves: the chord's and this store's);
 *  - 0 request and 0 storage from the store: state only, like `editorStore.ts` and `notesStore.ts`;
 *  - the two seams as source text (the chord handler exists and takes its text from the vendor's copy event; the
 *    composer reads the slot through its own `appendDraft`) and the cross-feature import property the bridge keeps.
 *
 * What this file is NOT: a proof that a real Ctrl+Shift+K press carries a real selection (a browser reading, the
 * owner's) or of the draft after the append -- the newline-join is `Composer.vue`'s `appendDraft`'s, owned by the
 * drop/paste act of 17 Dec 2026.
 */

beforeEach(() => {
  setActivePinia(createPinia());
});

/* The block-comment form and the line-comment form, each replaced by a space -- the comment-stripped-slice idiom this
   tree already pins with (`assistantSessionStore.test.ts`, `useLayoutPanels.test.ts`). A negative test reads code,
   never the prose about it, and prose here and in the files under test names a folder
   (`../assistant/components/Composer.vue`) and the fork era's `fcp_*` storage namespace that no code line spells. */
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
    /* THE WAKE (2026-12-19, the owner's ordered fix "in mobile mode it does not work"): the mobile Composer declines
       a transfer while its panel is `v-show`-hidden, and the chip flip that makes it visible changes 0 value in the
       slot -- so a tick the layout bumps is what re-runs the decline-or-consume. */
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
       SECOND time and appends nothing -- which is what "it fires once" means. */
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
    // the fork era's `fcp_*` localStorage namespace belongs to `src/features/assistant/session.ts`; this bridge writes
    // none, and the needle reads the comment-stripped text so a prose mention of it cannot answer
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
    // the scope: the selection's range must sit inside the container the live instance was built into
    expect(editorTransferSource).toContain(
      'const container = document.getElementById(editorContainerId(isMobileLayout.value));',
    );
    /* RE-POINTED 2026-12-19 (the FENCE act): the target gate is GONE because a preview-half selection leaves the keydown
       target outside the editor element, so it refused before any fallback could run. The chord accepts on the
       SELECTION instead: `containedSelectionRange(container)` answers a Range only when BOTH ends sit inside the live
       container. THE SCOPE CLAIM ABOVE STANDS, asked of the range -- the container is still `#vditor` /
       `#vditorMobile`, so the composer's own Vditor (`Composer.vue` -> `VEditor.vue`), a table cell, a tree field, a
       rename input and a dialog are 0 contained node and still refuse. The chord reads the event's KEYS only. */
    expect(count(editorTransferSource, '!(target instanceof Node) || !container.contains(target)')).toBe(0); // the 2026-12-18 target gate, pinned by its own absence
    expect(editorTransferSource).toContain('if (containedSelectionRange(container) === null) return;');
    expect(count(codeOnly(editorTransferSource), 'event.target')).toBe(0);
    // the read, and both silent refusals it answers
    /* THE 2026-12-18 READ AND ITS REFUSAL ARE PINNED 0, both superseded on 2026-12-19 (the preview-half fallback, then
       the copy trick): the body reads 0 selection off the instance and 0 text off the range as PAYLOAD and pushes what
       the vendor wrote into the copy event. The refusal ORDER stands -- no instance, no contained range, no readable
       text, no clipboard data -- and the last of them is asked AFTER the fallback. */
    expect(count(codeOnly(editorTransferSource), 'let selected = instance.getSelection() as string | undefined;')).toBe(
      0,
    );
    expect(count(codeOnly(editorTransferSource), "if (selected === undefined || selected === '') return false;")).toBe(
      0,
    );
    expect(editorTransferSource).toContain('if (range === null) return false;');
    expect(editorTransferSource).toContain("if (range.toString().trim() === '') return false;");
    expect(editorTransferSource).toContain('transferStore.sendToAssistant(captured);');
    /* THE FALLBACK PINS (2026-12-19): the fallback reads the WINDOW selection when the instance read answers nothing;
       the range must be contained at BOTH of its ends in the same editor container (`container.contains` on
       `startContainer` and on `endContainer` -- the container is `#vditor`, so this covers the preview half); and what
       it hands on is the TRIMMED range text, a trim to `''` landing on the refusal pinned above. */
    expect(editorTransferSource).toContain('const sel = window.getSelection();');
    /* 2026-12-19 (the FENCE act): 2 -- the both-ends pair is the ONE implementation of `containedSelectionRange`, shared
       by the chord gate and the fallback: one `getSelection()` read per transfer, one range feeding both. */
    expect(count(codeOnly(editorTransferSource), 'container.contains(range.')).toBe(2);
    /* THE COPY TRICK (2026-12-19 SECOND ACT, superseding the fence act; its helper and the dead DOM walker needles are
       pinned, dated, in `../features/editor/useMarkdownEditor.test.ts`): the seam is the vendor's copy event. The
       transfer asks the vendor for a copy and binds a bubble `copy` listener on the container AND on the vendor's own
       `.vditor-reset` copy nodes -- the vendor's own handler calls `stopPropagation()` before it `setData`s, so the
       container ALONE is deaf for an IR selection -- then pushes what `getData('text/plain')` answers on that event. */
    expect(count(codeOnly(editorTransferSource), 'fenceBlockHolding')).toBe(0);
    expect(count(codeOnly(editorTransferSource), "document.execCommand('copy')")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "addEventListener('copy', grabCopy)")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "getData('text/plain')")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "querySelectorAll('.vditor-reset')")).toBe(1);
    /* RE-POINTED 2026-12-20 (the iPad narrow-column toolbar, option 2) and 2026-12-21 (the editor split): 1 + 1 + 0 --
       the composable's width-crossing rebuild reads the live text out before it destroys (as the two rebuild watches
       do), the save's `liveValue` read moved to `./noteSave.ts` with the save body, and the transfer reads 0 value off
       the editor. */
    /* RE-POINTED 2026-12-22 (the second split): 1 + 1 + 0 became 0 + 1 + 1 + 0 -- the width-crossing rebuild stands
       in `./editorBuild.ts` now; THE CLAIM IS UNMOVED: ONE such read in the editor feature's rebuild routes. */
    expect(count(codeOnly(markdownEditorSource), 'instance.getValue()')).toBe(0);
    expect(count(codeOnly(editorBuildSource), 'instance.getValue()')).toBe(1);
    expect(count(codeOnly(noteSaveSource), 'instance.getValue()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'instance.getValue()')).toBe(0);
    /* RE-POINTED 2026-12-19 (the copy trick, SECOND ACT): 1 -- the containment helper's own `window.getSelection()`, the
       one read per transfer, its range feeding the gate and the fallback text alike. */
    expect(count(codeOnly(editorTransferSource), 'getSelection()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'setSelection')).toBe(0);
    // the registration pair, on the useShortcuts.ts idiom: the same function object both ways
    expect(markdownEditorSource).toContain("window.addEventListener('keydown', sendSelectionToAssistant);");
    expect(markdownEditorSource).toContain("window.removeEventListener('keydown', sendSelectionToAssistant);");
    // and the store write is the ONLY thing the chord does: 0 Notify, 0 dictionary row keyed for it. RE-POINTED
    // 2026-12-21 (the editor split): the write lives in the transfer file; the composable registers the chord and hands
    // it to the transfer, spelling 0 write of its own.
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

  /* THE VISIBLE-HALF GATE (2026-12-19, the owner's ordered fix on the editor toolbar AI button: the toast fired, the
     text never reached the visible composer). THE BREAK: `BrowseView.vue` mounts BOTH layout halves, so two composer
     footers watch the one slot, and the half mounted FIRST -- the mobile one, mounted from page load behind `v-show`,
     hidden from 1024 px up by the `lt-md` root class -- consumed it into a draft behind a `display:none` ancestor. THE
     FIX: a footer whose own element answers 0 client rects declines BEFORE the consume and writes nothing, so the slot
     stands for the visible half. 0 store line moved. */
  it('the visible-half gate: a footer under the hidden layout half declines the slot (2026-12-19)', () => {
    // THE PREMISE, pinned on the files that mount it: one view, two halves, and the mobile assistant panel mounted
    // behind a `v-show` (never `v-if`) whatever the mode chip answers.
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

  /* THE DEFERRAL (2026-12-19, second act of the mobile wake row, on the owner's word "not working IN MOBILE MODE").
     MEASURED LIVE (chromium Pixel 7 emulation 412 x 839, 0 login, `/api/**` answered by a scratch stub, runners
     `~/Downloads/nn_mobile_repro_20261219/`): the chip press called the wake while the mobile assistant wrapper still
     answered `display: none` -- 0 client rects on the footer, `consumePendingDraft` asked 0 time, the slot still filled;
     the SAME wake one render later (footer 95 px tall) made the app's own composer consume it, 0 line of `Composer.vue`
     touched. So this row pins WHEN the wake is called, not only WHERE: after the render the mode write queues. */
  it('the wake runs AFTER the render the mode write queues -- 0 synchronous wake (2026-12-19)', () => {
    // the one wake call of the whole owner is still ONE, and it sits inside a named callback. 2026-12-19 THIRD ACT:
    // the forward wake stands UNMOVED -- the reverse direction added its own `wakeEditor()`, counted in
    // `transferStoreReverse.test.ts`.
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wake();')).toBe(1);
    expect(count(codeOnly(layoutPanelsSource), 'const wakeTheTransfer = () => {')).toBe(1);
    // that callback is handed to Vue's own render queue. RE-POINTED 2026-12-19 THIRD ACT (the reverse wake): 1 became
    // 2, 1:1 with the two wake callbacks -- this deferral and `nextTick(wakeTheEditorHalf)` in the reverse watcher.
    expect(count(codeOnly(layoutPanelsSource), 'nextTick(')).toBe(2);
    expect(codeOnly(layoutPanelsSource)).toContain('nextTick(wakeTheTransfer);');
    // the order the older row pinned stands UNMOVED, now measured against the callback rather than the call
    expect(layoutPanelsSource.indexOf('if (!isMobile) {')).toBeLessThan(
      layoutPanelsSource.indexOf('const wakeTheTransfer = () => {'),
    );
    expect(layoutPanelsSource.indexOf('mobileMode.value = nextMobileMode(mobileMode.value);')).toBeLessThan(
      layoutPanelsSource.indexOf('const wakeTheTransfer = () => {'),
    );
    // and the deferral was bought with 0 timer, 0 poll and 0 observer. RE-POINTED 2026-12-19 THIRD ACT: the file
    // gained ONE `watch(`, the reverse wake watcher over the store's `editorWakeTick` -- bought the same way.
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
