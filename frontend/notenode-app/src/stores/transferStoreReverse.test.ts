import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, watch } from 'vue';

import { useTransferStore } from './transferStore';
/* The reverse-transfer pins are SOURCE TEXT, the `transferStore.test.ts` idiom (Vite `?raw`, no `node:fs`, 0 jsdom,
   0 mount -- `vitest.config.ts` runs `environment: 'node'`, and neither jsdom nor @vue/test-utils is installed): the
   files below are claims about what the two features DO with the new slot, and this suite mounts neither. */
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (the editor split): the CONSUME half of this bridge (the two declines, the one insert call, the
   landing report, the watcher that re-runs them) stands in `../features/editor/editorTransfer.ts`, which the composable
   hands the insert hook and a yes/no read of the instance (0 `Vditor` import there). The ANNOUNCEMENT and the four
   withdrawals stay with the owner of the instance; the save's asks are read from `noteSave.ts` below. */
import editorTransferSource from '../features/editor/editorTransfer?raw';
import noteSaveSource from '../features/editor/noteSave?raw';
/* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the ANNOUNCEMENT and the three
   rebuild withdrawals travelled to `../features/editor/editorBuild.ts` with the code that builds and re-builds the
   instance, and the insert refusal with the hooks that spell them to `../features/editor/editorInsertHooks.ts`. The
   composable is still read here: it owns the instance, registers the chord, and holds the ONE unmount withdrawal. */
import editorBuildSource from '../features/editor/editorBuild?raw';
import editorInsertHooksSource from '../features/editor/editorInsertHooks?raw';
// the `.vue` suffix is load-bearing on a `?raw` import -- `BrowseView.vue?raw` in `editorStore.test.ts` spells it so
import sendToEditorSource from '../features/assistant/composables/useSendToEditor?raw';
import chatListSource from '../features/assistant/components/ChatList.vue?raw';
import composerSource from '../features/assistant/components/Composer.vue?raw';
import layoutPanelsSource from '../features/navigation/useLayoutPanels?raw';
import transferStoreSource from './transferStore?raw';

/*
 * 2026-12-19 SECOND HALF -- the REVERSE of the same day's cross-panel transfer (the owner's ordered "Copy to Editor"
 * affordance). The store is the ONE seam between `src/features/editor/**` and `src/features/assistant/**` in BOTH
 * directions: the assistant's press (`../features/assistant/composables/useSendToEditor.ts`, called by `ChatList.vue`
 * three times and by `Composer.vue` once) writes a text, the editor composable reads it out ONCE and hands it to
 * Vditor's `insertValue`. The harness mounts nothing, so what this file can pin is:
 *  - the new fields and their initial values (a page that never saw the button has nothing waiting, no panel name and
 *    no live instance);
 *  - the ONE-SHOT rule of the new slot, on the watcher the editor really mounts: the read and the clear are one act, so
 *    a press lands once;
 *  - an empty text storing nothing and a refusal wiping 0 transfer -- the two silent halves the forward slot has too;
 *  - 0 storage and 0 request with the new fields in it (the 2026-12-18 pin, re-asked of the file as it stands, not
 *    inherited);
 *  - the four seams as source text: the press gates on `editorReady` and the panel's client rects before it writes, the
 *    editor declines before it consumes, the four buttons exist in the two components, 0 feature imports the other;
 *  - the rules this act must NOT have touched: the forward slot, the forward wake tick and its single call site.
 *
 * What this file is NOT: a proof that a real press inserts real text in a real Vditor (a browser reading, the owner's),
 * nor of the caret `insertValue` lands on (the composable's own dated note cites the vendor for it).
 */

/* THE THIRD ACT OF THIS ROW, 2026-12-19 (the REMAINS fix, on the owner's report that "Copy to Editor" is "really
   annoying" on mobile): the client-rect read is no longer a gate BEFORE 0 write but the branch SELECTOR -- 0 published
   panel writes 0 slot, a published panel with 0 client rects writes the slot AND bumps the new `editorWakeTick`, a
   published panel with rects writes as before. WHAT JOINED: a second tick, a second wake call site (the layout's), a
   second decline (the editor's visibility one), 0 new import between the features -- the (slot, tick) pair is still the
   whole seam both ways. THE STORE RULES THIS ACT HAD TO LEAVE ALONE are re-asked below and hold: 0 storage, 0 request,
   the one-shot slots, the forward wake tick and its single call site. */

const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

function count(source: string, needle: string): number {
  let n = 0;
  let at = source.indexOf(needle);
  while (at !== -1) {
    n++;
    at = source.indexOf(needle, at + needle.length);
  }
  return n;
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('transferStore, the reverse slot (assistant -> editor, 2026-12-19 SECOND HALF)', () => {
  it('the three new fields start empty: no text waiting, no panel named, no live instance', () => {
    const store = useTransferStore();

    expect(store.pendingEditorText).toBeNull();
    expect(store.editorPanelId).toBe('');
    expect(store.editorReady).toBe(false);
    // 2026-12-19 THIRD ACT: the FOURTH reverse field, the wake tick the press bumps and the layout answers. 0 for the
    // same reason as the three above -- a page that never saw the button never queued a press.
    expect(store.editorWakeTick).toBe(0);
    // 2026-12-19 GAP ACT (gap 2): the FIFTH and SIXTH reverse fields, the landing report and the press's door. Quiet for
    // the same reason -- 0 press took a door, 0 landing waits to be told.
    expect(store.editorLandedCount).toBeNull();
    expect(store.editorPressQueued).toBe(false);
    // and the forward half stands where the first half of this day left it
    expect(store.pendingDraft).toBeNull();
    expect(store.wakeTick).toBe(0);
  });

  it('sendToEditor stores the text it is given, and a later press replaces what is waiting', () => {
    const store = useTransferStore();

    store.sendToEditor('# first reply');
    expect(store.pendingEditorText).toBe('# first reply');

    store.sendToEditor('# second reply');
    expect(store.pendingEditorText).toBe('# second reply');
  });

  it('an empty text stores nothing, and a refusal wipes 0 transfer that is already waiting', () => {
    const store = useTransferStore();

    store.sendToEditor('');
    expect(store.pendingEditorText).toBeNull();

    store.sendToEditor('# waiting');
    store.sendToEditor('');
    expect(store.pendingEditorText).toBe('# waiting');
  });

  it('consumePendingEditorText returns the text ONCE - the read and the clear are one act', () => {
    const store = useTransferStore();

    store.sendToEditor('# one press');

    expect(store.consumePendingEditorText()).toBe('# one press');
    expect(store.pendingEditorText).toBeNull();
    expect(store.consumePendingEditorText()).toBeNull();
  });

  it('nothing waiting means the reverse consume answers null and writes nothing', () => {
    const store = useTransferStore();

    expect(store.consumePendingEditorText()).toBeNull();
    expect(store.pendingEditorText).toBeNull();
  });

  it('the two slots are apart: a reverse consume leaves a waiting draft transfer standing, and the reverse of that', () => {
    const store = useTransferStore();

    store.sendToAssistant('# editor selection');
    store.sendToEditor('# assistant reply');

    expect(store.consumePendingEditorText()).toBe('# assistant reply');
    expect(store.pendingDraft).toBe('# editor selection');

    store.sendToEditor('# another reply');
    expect(store.consumePendingDraft()).toBe('# editor selection');
    expect(store.pendingEditorText).toBe('# another reply');
  });

  it('a watcher of the reverse slot fires for the write and appends nothing for the consume (the editor path)', () => {
    /* The shape the editor mounts: a watcher on the state field whose handler declines, consumes, inserts. `watch` +
       `nextTick` runs here with 0 component and 0 jsdom. The consume's own null write wakes the watcher a SECOND time
       and lands nothing -- which is what "it fires once" means. */
    const store = useTransferStore();
    const landed: string[] = [];

    watch(
      () => store.pendingEditorText,
      () => {
        const pending = store.consumePendingEditorText();
        if (pending === null) return;
        landed.push(pending);
      },
    );

    store.sendToEditor('# a reply');

    return nextTick().then(() => {
      expect(landed).toEqual(['# a reply']);
      expect(store.pendingEditorText).toBeNull();

      store.pendingEditorText = null;

      return nextTick();
    });
  });

  it('the reverse tick starts at 0, a wakeEditor bump writes 0 slot, and the two ticks stay apart (2026-12-19 THIRD ACT)', () => {
    /* THE SIBLING OF THE FORWARD `wake()` (2026-12-19 THIRD ACT, the REMAINS fix: "Copy to Editor" is "really
       annoying" over the hidden mobile editor half): such a press queues its payload and asks the layout to bring that
       half on screen, and the ask is a counter -- 0 payload, 0 mode read, 0 element. THE TWO TICKS STAY APART: the
       forward wake bumps 0 reverse tick and the reverse wake bumps 0 forward tick, so neither direction can wake the
       other's watcher by accident. */
    const store = useTransferStore();

    expect(store.editorWakeTick).toBe(0);
    store.wakeEditor();
    store.wakeEditor();
    expect(store.editorWakeTick).toBe(2);
    expect(store.pendingEditorText).toBeNull();

    // a wake over a waiting slot leaves the transfer standing for the next read -- a wake is not a consume
    store.sendToEditor('# waiting');
    store.wakeEditor();
    expect(store.pendingEditorText).toBe('# waiting');

    // the pair, asked in both directions
    store.wake();
    expect(store.wakeTick).toBe(1);
    expect(store.editorWakeTick).toBe(3);
    store.wakeEditor();
    expect(store.wakeTick).toBe(1);
    expect(store.editorWakeTick).toBe(4);
    expect(store.pendingEditorText).toBe('# waiting');
  });

  it('a watcher of the reverse PAIR lands a queued transfer ONCE - the two bumps of one press are one copy (2026-12-19 THIRD ACT)', () => {
    /* THE SHAPE THE EDITOR MOUNTS: the (reverse slot, reverse tick) pair and a hand that DECLINES while its panel
       answers 0 client rects. Bump 1 is the press's own ask (the half is still collapsed -- `editorPanelIsOnScreen()`
       reads false, modelled here by `editorHalfIsVisible`); bump 2 is the layout's, deferred one render after the mode
       write (the `8d5b945` deferral, measured in `transferStore.ts`). THE THREE WAKES: the queued slot survives the
       first, lands on the second, and the third -- the consume's own null write -- lands nothing. THE ONE-SHOT RULE
       SURVIVES THE WAKE PATH. */
    const store = useTransferStore();
    const landed: string[] = [];
    let editorHalfIsVisible = false;

    watch([() => store.pendingEditorText, () => store.editorWakeTick], () => {
      if (!editorHalfIsVisible) return; // THE SECOND DECLINE, asked before the consume
      const pending = store.consumePendingEditorText();
      if (pending === null) return;
      landed.push(pending);
    });

    store.sendToEditor('# queued reply'); // THE PRESS WRITE, followed by
    store.wakeEditor(); // THE PRESS ASK -- and the editor half is still `display: none`

    return nextTick()
      .then(() => {
        expect(landed).toEqual([]); // the decline spent 0 slot
        expect(store.pendingEditorText).toBe('# queued reply'); // the payload survived the wake

        editorHalfIsVisible = true; // the layout landed the mode and deferred its own bump
        store.wakeEditor();
        return nextTick();
      })
      .then(() => {
        expect(landed).toEqual(['# queued reply']); // the deferred wake is the one that lands it
        expect(store.pendingEditorText).toBeNull();
        return nextTick(); // the consume's own null write wakes the pair a third time
      })
      .then(() => {
        expect(landed).toEqual(['# queued reply']); // and 0 second copy
      });
  });

  it('publishEditorPanel names the container and says an instance lives in it; withdraw flips 0 slot', () => {
    const store = useTransferStore();

    store.publishEditorPanel('vditorMobile');
    expect(store.editorPanelId).toBe('vditorMobile');
    expect(store.editorReady).toBe(true);

    // a withdrawal is a flag write and nothing else: a transfer already waiting is not its act to throw away
    store.sendToEditor('# waiting');
    store.withdrawEditorPanel();
    expect(store.editorReady).toBe(false);
    expect(store.editorPanelId).toBe('vditorMobile');
    expect(store.pendingEditorText).toBe('# waiting');

    // and the next build re-announces with the container IT was built into
    store.publishEditorPanel('vditor');
    expect(store.editorPanelId).toBe('vditor');
    expect(store.editorReady).toBe(true);
  });

  it('the store still writes 0 storage and issues 0 request with the three new fields in it (the 2026-12-18 pin, re-taken)', () => {
    const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';"; // G36: built from pieces, 0 self-match

    expect(transferStoreSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(transferStoreSource).not.toContain('../api/client');
    expect(transferStoreSource).not.toContain('api/endpoints');
    expect(codeOnly(transferStoreSource)).not.toContain('localStorage');
    expect(codeOnly(transferStoreSource)).not.toContain('sessionStorage');
    expect(count(codeOnly(transferStoreSource), 'setItem(')).toBe(0);
    expect(count(codeOnly(transferStoreSource), 'getItem(')).toBe(0);
    expect(transferStoreSource).toContain("defineStore('transfer'");

    // the three new state lines, as the file spells them
    expect(transferStoreSource).toContain('pendingEditorText: null,');
    expect(transferStoreSource).toContain("editorPanelId: '',");
    expect(transferStoreSource).toContain('editorReady: false,');
    // 2026-12-19 THIRD ACT: the fourth reverse line, state like the three above it and 0 storage like them
    expect(transferStoreSource).toContain('editorWakeTick: number;');
    expect(transferStoreSource).toContain('editorWakeTick: 0,');
    expect(count(codeOnly(transferStoreSource), 'this.editorWakeTick += 1;')).toBe(1);
  });

  it('the forward half stands UNMOVED: one draft consume, one clear of that slot, one wake action', () => {
    expect(count(codeOnly(transferStoreSource), 'this.pendingDraft = null;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'this.wakeTick += 1;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'this.pendingEditorText = null;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'sendToAssistant(')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'sendToEditor(')).toBe(1);
  });

  it('the landing report is one-shot and every press overwrites the door (2026-12-19 GAP Act, gap 2)', () => {
    const store = useTransferStore();
    // the report reads ONCE: `ChatList.vue` and `Composer.vue` each run a watcher of the landing field, and only
    // the first read may speak -- the same consume-once rule the two payload slots above carry
    store.reportEditorLanding(12);
    expect(store.editorLandedCount).toBe(12);
    expect(store.consumeEditorLanding()).toBe(12);
    expect(store.editorLandedCount, 'the read and the clear are one act').toBeNull();
    expect(store.consumeEditorLanding(), 'a second read of an already-read report answers null').toBeNull();
    // the door records per press: a queued press says so, the next press overwrites it -- 0 stale door outlives
    // its own press and suppresses a later landing
    store.recordEditorPress(true);
    expect(store.editorPressQueued).toBe(true);
    store.recordEditorPress(false);
    expect(store.editorPressQueued).toBe(false);
    // and the report rides its own field: 0 landing writes 0 report, and reading the report clears 0 payload slot
    store.sendToEditor('kept standing');
    expect(store.editorLandedCount, '0 landing means 0 report').toBeNull();
    expect(store.consumeEditorLanding()).toBeNull();
    expect(store.pendingEditorText, 'the waiting payload stands through 0 reads of the report').toBe('kept standing');
  });
});

describe('the four seams of the reverse transfer, pinned as source text (2026-12-19 SECOND HALF)', () => {
  it('the assistant press: gate BEFORE the write, an empty text is silent, and both answers are toasts (RE-POINTED 2026-12-19 THIRD ACT: THREE answers, and only the 0-editor refusal still writes 0) (RE-POINTED 2026-12-19 GAP ACT: two of the three answers still stand at press -- the 0-editor refusal and the queue -- and the count sentence left the press for the landing report)', () => {
    expect(sendToEditorSource).toContain("import { useTransferStore } from '../../../stores/transferStore';");
    expect(sendToEditorSource).toContain("import { Notify } from 'quasar';");
    expect(sendToEditorSource).toContain('const value = text.trim();');
    expect(sendToEditorSource).toContain("if (value === '') return;");

    // THE GATE, asked in the order the 19 Dec visible-half lesson demands: instance first, then the panel's own rects
    expect(sendToEditorSource).toContain('if (!transferStore.editorReady) return false;');
    expect(sendToEditorSource).toContain('const el = document.getElementById(transferStore.editorPanelId);');
    expect(sendToEditorSource).toContain('return el !== null && el.getClientRects().length > 0;');
    expect(count(sendToEditorSource, 'getClientRects()')).toBe(1); // 0 new element read bought by the fix
    // THE SPLIT OF THE SAME GATE (2026-12-19 THIRD ACT): "is there an editor on this page" is now asked on its own,
    // because it is the fact that separates the 0-write refusal from the queue
    expect(sendToEditorSource).toContain('function editorPanelIsPublished(): boolean {');
    expect(sendToEditorSource).toContain('return transferStore.editorReady;');

    // THE ORDER of the three branches the 2026-12-19 THIRD ACT landed (the 19 Dec order -- refusal first, then the ONLY
    // write -- stands for the 0-editor case and moved for the hidden-half case, which now writes):
    //  1. 0 published panel -> warning toast -> `return;`, 0 write anywhere in that branch;
    //  2. published but 0 client rects -> write, then the tick ask, then the queued toast;
    //  3. published and on screen -> the 19 Dec write and toast, UNMOVED and LAST.
    const refusalAt = sendToEditorSource.indexOf('if (!editorPanelIsPublished()) {');
    const hiddenAt = sendToEditorSource.indexOf('if (!editorPanelIsOnScreen()) {');
    const firstWriteAt = sendToEditorSource.indexOf('transferStore.sendToEditor(value);');
    const askAt = sendToEditorSource.indexOf('transferStore.wakeEditor();');
    const queuedToastAt = sendToEditorSource.indexOf("t('copyToEditorQueued')");
    const lastWriteAt = sendToEditorSource.lastIndexOf('transferStore.sendToEditor(value);');
    expect(refusalAt).toBeGreaterThan(-1);
    expect(hiddenAt).toBeGreaterThan(refusalAt);
    expect(firstWriteAt).toBeGreaterThan(hiddenAt); // THE WRITE joins the hidden-half branch: 0 refusal-before-write there
    expect(askAt).toBeGreaterThan(firstWriteAt); // the payload is in the slot BEFORE the layout is asked
    expect(queuedToastAt).toBeGreaterThan(askAt); // and the owner is told after both
    // THE REFUSAL BRANCH WRITES 0: its own `return;` follows its toast, so nothing below it can run
    expect(sendToEditorSource.slice(refusalAt, refusalAt + 200)).toContain("message: t('copyToEditorRefused')");
    expect(sendToEditorSource.slice(refusalAt, refusalAt + 200)).toContain('return;');
    expect(sendToEditorSource.indexOf('transferStore.sendToEditor(value);')).toBeGreaterThan(
      sendToEditorSource.indexOf("message: t('copyToEditorRefused'), timeout: 5000"),
    );
    /* THE IMMEDIATE BRANCH (2026-12-19 GAP ACT, gap 2, on the owner's "the toast lies before the insert lands"): the
       count toast left the press for the landing watcher, so the byte order pinned here is the QUEUED toast against the
       last write. The pins below ask the new shape: every press records its door BEFORE its own slot write, and the
       immediate branch ends with 0 word said. */
    expect(lastWriteAt).toBeGreaterThan(queuedToastAt);
    expect(sendToEditorSource.slice(lastWriteAt, lastWriteAt + 160)).not.toContain('Notify'); // the immediate press toasts 0 now
    expect(count(sendToEditorSource, 'transferStore.recordEditorPress(')).toBe(2); // one door per branch, 0 press unrecorded
    expect(sendToEditorSource.indexOf('transferStore.recordEditorPress(true);')).toBeGreaterThan(hiddenAt); // the queued door...
    expect(sendToEditorSource.indexOf('transferStore.recordEditorPress(true);')).toBeLessThan(firstWriteAt); // ...stands BEFORE its write
    expect(sendToEditorSource.indexOf('transferStore.recordEditorPress(false);')).toBeGreaterThan(queuedToastAt); // the immediate door...
    expect(sendToEditorSource.indexOf('transferStore.recordEditorPress(false);')).toBeLessThan(lastWriteAt); // ...stands BEFORE its write
    expect(count(sendToEditorSource, 'transferStore.sendToEditor(value);')).toBe(2); // 19 Dec: 1 -- the queue branch is the second
    expect(count(sendToEditorSource, 'transferStore.wakeEditor();')).toBe(1);

    // THREE ANSWERS, on the forward direction's pattern: 1 warning for the 0-editor refusal, 2 positives carrying a
    // count (19 Dec: 1 positive, 0 warning)
    expect(count(sendToEditorSource, "type: 'warning'")).toBe(1);
    expect(count(sendToEditorSource, "type: 'positive'")).toBe(2);
    expect(sendToEditorSource).toContain("message: t('copyToEditorRefused'), timeout: 5000");
    expect(sendToEditorSource).toContain(
      "t('copyToEditorQueued') + String(transferStore.pendingEditorText?.length ?? 0)",
    );
    /* 2026-12-19 GAP ACT (gap 2): the count sentence kept its prefix idiom and moved off the press -- the count is read
       off the CONSUMED text (the store's landing report) and said by the watcher at the foot of the file. */
    expect(sendToEditorSource).toContain("t('copyToEditorSent') + String(count)");
    expect(count(sendToEditorSource, "t('copyToEditorSent')")).toBe(1); // said ONCE in the file -- by the landing, 0 by the press
    expect(sendToEditorSource).toContain('() => transferStore.editorLandedCount,');
    expect(sendToEditorSource).toContain('const count = transferStore.consumeEditorLanding();');
    expect(sendToEditorSource).toContain('if (count === null) return;'); // 0 landing reported -- 0 word said
    expect(sendToEditorSource).toContain('if (transferStore.editorPressQueued) return;'); // the queued flow keeps its ONE press toast
    expect(count(sendToEditorSource, 'consumeEditorLanding()')).toBe(1);
    expect(count(sendToEditorSource, 'watch(')).toBe(1);
    expect(sendToEditorSource.indexOf('watch(')).toBeGreaterThan(lastWriteAt); // the announce sits AFTER every press

    // 0 request, 0 storage, 0 editor import: the seam is the store and the name it publishes
    expect(codeOnly(sendToEditorSource)).not.toContain('/editor/');
    expect(codeOnly(sendToEditorSource)).not.toContain('features/editor');
    expect(sendToEditorSource).not.toContain('localStorage');
    expect(codeOnly(sendToEditorSource)).not.toContain('document.cookie');
    expect(count(codeOnly(sendToEditorSource), 'document.')).toBe(1); // the one element read, the gate's own
  });

  it('the editor half: decline BEFORE the consume, the ONE insert hook, and the publish / withdraw pair (RE-POINTED 2026-12-21 BY THE EDITOR SPLIT: the consume half stands in `./editorTransfer.ts`, the publish / withdraw pair in the composable that owns the instance -- 0 needle dropped)', () => {
    expect(editorTransferSource).toContain('const takeTextFromAssistant = () => {');
    expect(count(editorTransferSource, 'const takeTextFromAssistant = () => {')).toBe(1);
    expect(editorTransferSource).toContain('() => transferStore.pendingEditorText,');
    expect(count(editorTransferSource, '() => transferStore.pendingEditorText,')).toBe(1);

    /* DECLINE FIRST: 0 live instance reads 0 slot and writes 0 slot, before any read of it. RE-POINTED 2026-12-21 (the
       editor split): the transfer file cannot read the instance -- the composable that owns it hands it `editorIsLive()`
       (the `./noteReadOnly.ts` idiom: 0 `Vditor` import in a file that only asks WHETHER one stands). */
    expect(editorTransferSource).toContain('if (!editorIsLive()) return;');
    expect(editorTransferSource.indexOf('if (!editorIsLive()) return;')).toBeLessThan(
      editorTransferSource.indexOf('const pending = transferStore.consumePendingEditorText();'),
    );

    // THE INSERT IS THE HOOK THIS APP ALREADY HAS -- 0 second insert path, and the read-only refusal it carries
    expect(editorTransferSource).toContain('insertValue(pending, true);');
    expect(count(codeOnly(editorTransferSource), 'consumePendingEditorText()')).toBe(1);

    /* THE LANDING REPORT (2026-12-19 GAP ACT, gap 2): the consume half reports only the landing it REALLY performed --
       after the hook, never on a read-only refusal (that refusal keeps its one voice and 0 word of report).
       `refusedAtHand` asks the same fact the hook asks one line later: 0 new insert path, the hook byte-unchanged. */
    expect(editorTransferSource).toContain('const refusedAtHand = readOnlyNote.isOn();');
    expect(editorTransferSource).toContain('transferStore.reportEditorLanding(pending.length);');
    expect(count(codeOnly(editorTransferSource), 'reportEditorLanding(')).toBe(1);
    expect(editorTransferSource.indexOf('const refusedAtHand = readOnlyNote.isOn();')).toBeLessThan(
      editorTransferSource.indexOf('insertValue(pending, true);'),
    );
    expect(editorTransferSource.indexOf('transferStore.reportEditorLanding(pending.length);')).toBeGreaterThan(
      editorTransferSource.indexOf('insertValue(pending, true);'),
    );

    // THE ANNOUNCEMENT rides the vendor's own ready hook, with the container the instance was built into
    /* RE-POINTED 2026-12-22 (the second split): the announcement stands in `./editorBuild.ts`'s `after()` with the
       build that publishes it; the claim is unmoved -- 1 publish, in the vendor's own ready hook. */
    expect(editorBuildSource).toContain('transferStore.publishEditorPanel(editorContainerId(isMobile));');
    expect(count(codeOnly(editorBuildSource), 'publishEditorPanel(')).toBe(1);
    /* FOUR withdrawals (2026-12-20 iPad narrow-column toolbar, option 2 took it from 3): the layout rebuild, the language
       rebuild, the width-crossing rebuild, the unmount. THE RULE: every route that destroys the instance withdraws the
       panel first, because 0 instance stands between the destroy and the next `after()`. `publishEditorPanel(` above
       still answers 1 -- the new route re-publishes through the same hook, 0 second announcement. */
    /* RE-POINTED 2026-12-22 (the second split): 4 became 1 + 3 -- the three rebuild withdrawals stand in
       `./editorBuild.ts` with the routes that pay them, the unmount withdrawal in the composable that owns the
       instance. THE TOTAL IS THE SAME FOUR. */
    expect(count(codeOnly(markdownEditorSource), 'withdrawEditorPanel();')).toBe(1);
    expect(count(codeOnly(editorBuildSource), 'withdrawEditorPanel();')).toBe(3);

    /* 0 toast and 0 dictionary ask belong to the reverse transfer itself. The counts below sum the whole editor feature
       after the 2026-12-21 split: 1 `Notify` + 1 `msg('` in the composable (the insert refusal, the mount word), 4 + 5
       in `./noteSave.ts` (the save half moved whole), 2 + 2 in `./editorTransfer.ts` -- and both words the transfer file
       asks belong to the FORWARD body, pinned dated in `../features/editor/useMarkdownEditor.test.ts`. */
    /* RE-POINTED 2026-12-22 (the second split): 1 + 1 became 0 + 1 in the composable and 1 + 0 in
       `./editorInsertHooks.ts` (the insert refusal travelled with the hooks that spell it), 0 + 0 in
       `./editorBuild.ts`; the other six are UNMOVED. THE TOTAL IS THE SAME SEVEN. */
    expect(count(markdownEditorSource, 'Notify.create(')).toBe(0);
    expect(count(editorInsertHooksSource, 'Notify.create(')).toBe(1);
    expect(count(noteSaveSource, 'Notify.create(')).toBe(4);
    expect(count(editorTransferSource, 'Notify.create(')).toBe(2);
    expect(count(markdownEditorSource, "msg('")).toBe(1);
    expect(count(noteSaveSource, "msg('")).toBe(5);
    expect(count(editorTransferSource, "msg('")).toBe(2);
    /* `getValue()` after the split: 7 + 2 + 0. The 2 in `./noteSave.ts` are the save's carry read and its own
       `SaveTarget` interface declaring the ONE method the save may ask of an editor (`getValue(): string;`) -- spelling
       the method is how the split imports 0 `Vditor` there, as `./noteReadOnly.ts` spells `disabled()` / `enable()`. The
       one READ site is the `instance.getValue()` pinned 1 in `./transferStore.test.ts`. */
    /* RE-POINTED 2026-12-22 (the second split): 7 + 2 + 0 became 3 + 5 + 2 + 0 -- the seven reads stand in
       `./useMarkdownEditor.ts` (3) and `./editorBuild.ts` (4 reads + its own `RebuildTarget` declaration, the
       `SaveTarget` reading above) now; `./noteSave.ts` 2 and `./editorTransfer.ts` 0 are UNMOVED. THE TOTAL IS THE
       SAME SEVEN READS. */
    expect(count(codeOnly(markdownEditorSource), 'getValue()')).toBe(3);
    expect(count(codeOnly(editorBuildSource), 'getValue()')).toBe(5);
    expect(count(codeOnly(noteSaveSource), 'getValue()')).toBe(2);
    expect(count(codeOnly(noteSaveSource), 'instance.getValue()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'getValue()')).toBe(0);
    // THE ONE forward write stands in `./editorTransfer.ts`; the composable registers the chord and hands it over,
    // spelling 0 write of its own.
    expect(count(codeOnly(editorTransferSource), 'sendToAssistant(')).toBe(1);
    expect(count(codeOnly(markdownEditorSource), 'sendToAssistant(')).toBe(0);

    // the property the bridge exists to keep, asked of all three editor-side files: 0 import of the assistant feature
    expect(codeOnly(markdownEditorSource)).not.toContain('/assistant/');
    expect(codeOnly(editorTransferSource)).not.toContain('/assistant/');
    expect(codeOnly(noteSaveSource)).not.toContain('/assistant/');
  });

  it('the four buttons exist: three in the message list, one in the composer footer (RE-POINTED 2026-12-19 GAP ACT: the three message-list buttons gained the empty-text guard the Composer footer already wore -- `:disabled`, 0 toast, the Composer precedent followed)', () => {
    // `ChatList.vue`: the inline-edit draft, the reasoning body, and every message's action row
    expect(chatListSource).toContain("import { useSendToEditor } from '../composables/useSendToEditor';");
    expect(chatListSource).toContain('const { sendToEditor } = useSendToEditor();');
    expect(count(chatListSource, 'sendToEditor(')).toBe(3);
    expect(count(chatListSource, "t('copyToEditor')")).toBe(3);
    expect(count(chatListSource, 'name="edit_note"')).toBe(3);
    // the reply row keeps the `copy-btn` skin -- 0 new selector, 0 new colour. 2026-12-19 GAP ACT (gap 4): the empty-text
    // guard is written INTO the new spelling rather than folded away.
    expect(
      count(
        chatListSource,
        '<button type="button" class="copy-btn" :disabled="!it.content.trim()" @click="sendToEditor(it.content)">',
      ),
    ).toBe(1);
    expect(count(chatListSource, '@click.stop="sendToEditor(it.reasoning ?? \'\')"')).toBe(1); // the guard joined the attribute list; the click stands byte-unchanged
    expect(chatListSource).toContain(
      '<button type="button" :disabled="!editDraft.trim()" @click="sendToEditor(editDraft)">',
    );
    expect(chatListSource).toContain(':disabled="!it.reasoning?.trim()"'); // asked on the attribute alone: the row is multi-line after prettier
    // the guard census the `:disabled` rows below are for: 3 in the message list (the three Copy-to-Editor buttons, 0
    // older button guarded), the Composer footer's own 2 (its draft button and Send), UNMOVED.
    expect(count(chatListSource, ':disabled="')).toBe(3);
    expect(count(composerSource, ':disabled="')).toBe(2);
    // 0 store import and 0 gate joined this component: the press group owns both
    expect(count(codeOnly(chatListSource), 'transferStore')).toBe(0);
    expect(count(codeOnly(chatListSource), 'getClientRects')).toBe(0);

    // `Composer.vue`: the draft, guarded on the empty half of the Send guard, standing between the editor mount and Send
    expect(composerSource).toContain("import { useSendToEditor } from '../composables/useSendToEditor';");
    expect(composerSource).toContain('const { sendToEditor } = useSendToEditor();');
    expect(count(composerSource, 'sendToEditor(')).toBe(1);
    expect(composerSource).toContain(':disabled="!msgInput.trim()"');
    const markup = composerSource.slice(composerSource.indexOf('<template>'), composerSource.indexOf('</template>'));
    const editorAt = markup.indexOf('<VEditor :value="msgInput"');
    const copyAt = markup.indexOf('class="copy-editor-btn"');
    const sendAt = markup.indexOf('class="q-btn send-btn"');
    expect(editorAt).toBeLessThan(copyAt);
    expect(copyAt).toBeLessThan(sendAt);
    // and the forward half of this footer is UNMOVED: one consume, two draft writes, one decline, one immediate wake
    expect(count(composerSource, 'const pending = transferStore.consumePendingDraft();')).toBe(1);
    expect(count(composerSource, "emit('update:msgInput',")).toBe(2);
    expect(count(composerSource, 'isComposerVisible()')).toBe(2);
    expect(composerSource).toContain('{ immediate: true },');
  });

  it('0 wake joined the reverse direction, and the wake this app already has still stands at one call site (RE-POINTED 2026-12-19 THIRD ACT: a wake DID join the reverse direction -- a tick of its own, and the forward one stands UNMOVED)', () => {
    // the composer needs the tick because its panel hides behind a `v-show`; the editor needed none until the REMAINS
    // fix, because a press can now queue for a hidden editor half and 0 slot change follows that queue until the layout
    // lands the mode
    expect(count(codeOnly(sendToEditorSource), 'wakeTick')).toBe(0); // 0 FORWARD tick: the press bumps the reverse one
    expect(count(codeOnly(sendToEditorSource), 'transferStore.wakeEditor();')).toBe(1); // THE ASK, in the press alone
    expect(count(codeOnly(editorTransferSource), 'wake(')).toBe(0); // the editor half is WOKEN, it never wakes
    expect(count(codeOnly(editorTransferSource), 'wakeEditor(')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'wakeTick')).toBe(0); // 0 forward tick read -- its pair is the REVERSE tick
    expect(count(codeOnly(editorTransferSource), '() => transferStore.editorWakeTick')).toBe(1);
    /* 2026-12-21 (the editor split): the four rows above read `./editorTransfer.ts`, where the watcher of the reverse
       tick moved with the hand it re-runs. 0 wake joined the reverse direction in EITHER file of this feature, and the
       editor side reads the tick exactly once app-wide: 1 there, 0 in the composable. */
    expect(count(codeOnly(markdownEditorSource), 'wake(')).toBe(0); // the editor half is WOKEN, it never wakes
    expect(count(codeOnly(markdownEditorSource), 'wakeEditor(')).toBe(0);
    expect(count(codeOnly(markdownEditorSource), 'wakeTick')).toBe(0);
    expect(count(codeOnly(markdownEditorSource), '() => transferStore.editorWakeTick')).toBe(0);
    expect(count(codeOnly(composerSource), 'wakeEditor(')).toBe(0); // the forward footer joins 0 reverse wake
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wake();')).toBe(1); // THE FORWARD CALL, UNMOVED
  });

  it('THE DEFER, AS SOURCE TEXT (2026-12-19 THIRD ACT): the press writes then asks, the layout lands the mode and defers its own bump one render, the editor declines a hidden half BEFORE it consumes', () => {
    // 2. THE LAYOUT HALF, the only owner of `mobileMode`: ONE watcher of the reverse tick, its desktop guard FIRST (0
    // desktop write, as the forward wake above it), the mode write, and the wake handed to `nextTick` -- the `8d5b945`
    // deferral, re-used for the other direction instead of re-argued as a second mechanism.
    expect(count(codeOnly(layoutPanelsSource), 'watch(')).toBe(1);
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wakeEditor();')).toBe(1);
    expect(count(codeOnly(layoutPanelsSource), 'nextTick(')).toBe(2); // one deferred wake per direction, 0 synchronous
    expect(layoutPanelsSource).toContain('() => useTransferStore().editorWakeTick,');
    const watchAt = layoutPanelsSource.indexOf('() => useTransferStore().editorWakeTick,');
    const guardAt = layoutPanelsSource.indexOf('if (!$q.screen.lt.md) return;', watchAt);
    const echoAt = layoutPanelsSource.indexOf("if (mobileMode.value === 'editor') return;", watchAt);
    const modeAt = layoutPanelsSource.indexOf("mobileMode.value = 'editor';", watchAt);
    const bumpAt = layoutPanelsSource.indexOf('const wakeTheEditorHalf = () => {', watchAt);
    expect(watchAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(watchAt);
    expect(echoAt).toBeGreaterThan(guardAt); // the guard that keeps this handler's own deferred bump from looping
    expect(modeAt).toBeGreaterThan(echoAt);
    expect(bumpAt).toBeGreaterThan(modeAt); // the bump is asked AFTER the mode write queues the render
    expect(layoutPanelsSource).toContain('nextTick(wakeTheEditorHalf);');
    expect(count(codeOnly(layoutPanelsSource), 'setTimeout(')).toBe(0);
    expect(count(codeOnly(layoutPanelsSource), 'setInterval(')).toBe(0);

    // 3. THE EDITOR HALF: the pair it watches and the SECOND decline, asked before the consume -- 0 slot read and 0
    // slot cleared while the published panel answers 0 client rects, so a queued payload waits instead of being pushed
    // into a collapsed Vditor. THE ONE CONSUME AND THE ONE INSERT HOOK STAND UNMOVED. Since the 2026-12-21 split the
    // pair, the visibility helper and both declines stand in `./editorTransfer.ts`, where the two declines and the
    // consume are one file and their order is one claim.
    expect(editorTransferSource).toContain(
      '[() => transferStore.pendingEditorText, () => transferStore.editorWakeTick],',
    );
    expect(editorTransferSource).toContain('const editorPanelIsOnScreen = () => {');
    expect(editorTransferSource).toContain('if (!editorPanelIsOnScreen()) return;');
    expect(editorTransferSource.indexOf('if (!editorIsLive()) return;')).toBeLessThan(
      editorTransferSource.indexOf('if (!editorPanelIsOnScreen()) return;'),
    ); // the instance decline still stands FIRST, the visibility decline is asked next
    expect(editorTransferSource.indexOf('if (!editorPanelIsOnScreen()) return;')).toBeLessThan(
      editorTransferSource.indexOf('const pending = transferStore.consumePendingEditorText();'),
    );
    expect(count(codeOnly(editorTransferSource), 'consumePendingEditorText()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'getClientRects()')).toBe(1); // the one new read, in the helper alone
  });

  it('neither feature imports the other (0 site, both ways), and both reach the middle', () => {
    expect(codeOnly(sendToEditorSource)).not.toContain('/editor/');
    expect(codeOnly(chatListSource)).not.toContain('/editor/');
    expect(codeOnly(composerSource)).not.toContain('/editor/');
    expect(codeOnly(markdownEditorSource)).not.toContain('/assistant/');
    // the editor half is three files since the 2026-12-21 split and the rule is the same for each: 0 import of
    // `../assistant/**`, and each of them reaches the middle
    expect(codeOnly(editorTransferSource)).not.toContain('/assistant/');
    expect(codeOnly(noteSaveSource)).not.toContain('/assistant/');
    for (const [name, source] of [
      ['useSendToEditor', sendToEditorSource],
      ['ChatList', chatListSource],
      ['Composer', composerSource],
      ['useMarkdownEditor', markdownEditorSource],
      ['editorTransfer', editorTransferSource],
      /* RE-POINTED 2026-12-22 (the second split): the build file joins -- it reaches the middle (the publish /
         withdraw pair rides the panel bridge) and imports 0 of the assistant feature, the rule the loop states. */
      ['editorBuild', editorBuildSource],
    ] as const) {
      expect(source, name).toContain('stores/transferStore');
    }
  });
});
