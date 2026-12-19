import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, watch } from 'vue';

import { useTransferStore } from './transferStore';
/* THE 2026-12-19 SECOND HALF PINS (assistant -> editor, the owner's ordered "Copy to Editor" act) are SOURCE TEXT,
   the `transferStore.test.ts` idiom (Vite `?raw`, no `node:fs`, 0 jsdom -- `vitest.config.ts` runs
   `environment: 'node'` and this project installs neither jsdom nor @vue/test-utils, as `src/api/client.test.ts`
   names). The four files below are claims about what the two features DO with the new slot, and neither feature is
   mounted by this suite. */
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
// the `.vue` suffix is load-bearing on a `?raw` import -- `BrowseView.vue?raw` in `editorStore.test.ts` spells it so
import sendToEditorSource from '../features/assistant/composables/useSendToEditor?raw';
import chatListSource from '../features/assistant/components/ChatList.vue?raw';
import composerSource from '../features/assistant/components/Composer.vue?raw';
import layoutPanelsSource from '../features/navigation/useLayoutPanels?raw';
import transferStoreSource from './transferStore?raw';

/*
 * 2026-12-19 SECOND HALF -- the REVERSE of the same day's cross-panel transfer (the owner's ordered word: a "Copy to
 * Editor" affordance, "in EVERY place it is needed"). What the store now is: the ONE seam between
 * `src/features/editor/**` and `src/features/assistant/**` in BOTH directions. The assistant's press
 * (`../features/assistant/composables/useSendToEditor.ts`, called by `ChatList.vue` three times and by
 * `Composer.vue` once) writes a text; the editor composable reads it out ONCE and hands it to Vditor's `insertValue`.
 * What this file can pin, because the harness mounts nothing:
 *  - the three new fields and their initial values (a page that never saw the button has nothing waiting, no panel
 *    name and no live instance);
 *  - the ONE-SHOT rule of the new slot, asked on the watcher the editor really mounts: the read and the clear are one
 *    act, and a press therefore lands once;
 *  - that an empty text stores nothing, and that a refusal wipes 0 transfer -- the same two silent halves the forward
 *    slot carries;
 *  - that the store still writes 0 storage and issues 0 request with the new fields added (the 2026-12-18 pin, re-asked
 *    of the file as it stands today, not inherited);
 *  - the four seams as source text: the press asks `editorReady` and the panel's own client rects BEFORE it writes, the
 *    editor declines BEFORE it consumes, the four buttons exist in the two components, and 0 feature imports the other;
 *  - the three rules this act must NOT have touched: the forward slot, the wake tick and its single call site.
 *
 * What this file is NOT: a proof that a real press inserts real text in a real Vditor (that needs a browser and is the
 * owner's reading), and a proof of the caret position `insertValue` lands on (named in the composable's own dated note,
 * cited to the vendor there).
 */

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
    // and the forward half stands exactly where the first half of this day left it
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
    /* The shape `useMarkdownEditor.ts` mounts: a watcher on the state field whose handler declines, then consumes, then
       inserts. In the node harness `watch` + `nextTick` runs with 0 component, 0 jsdom. The consume's own null write
       wakes the watcher a SECOND time and the second wake lands nothing -- which is what "it fires once" means. */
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

  it('publishEditorPanel names the container and says an instance lives in it; withdraw flips 0 slot', () => {
    const store = useTransferStore();

    store.publishEditorPanel('vditorMobile');
    expect(store.editorPanelId).toBe('vditorMobile');
    expect(store.editorReady).toBe(true);

    // a withdrawal is a flag write and nothing else: a transfer that is already waiting is not its act to throw away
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
  });

  it('the forward half stands UNMOVED: one draft consume, one clear of that slot, one wake action', () => {
    expect(count(codeOnly(transferStoreSource), 'this.pendingDraft = null;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'this.wakeTick += 1;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'this.pendingEditorText = null;')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'sendToAssistant(')).toBe(1);
    expect(count(codeOnly(transferStoreSource), 'sendToEditor(')).toBe(1);
  });
});

describe('the four seams of the reverse transfer, pinned as source text (2026-12-19 SECOND HALF)', () => {
  it('the assistant press: gate BEFORE the write, an empty text is silent, and both answers are toasts', () => {
    expect(sendToEditorSource).toContain("import { useTransferStore } from '../../../stores/transferStore';");
    expect(sendToEditorSource).toContain("import { Notify } from 'quasar';");
    expect(sendToEditorSource).toContain('const value = text.trim();');
    expect(sendToEditorSource).toContain("if (value === '') return;");

    // THE GATE, asked in the order the 19 Dec visible-half lesson demands: instance first, then the panel's own rects
    expect(sendToEditorSource).toContain('if (!transferStore.editorReady) return false;');
    expect(sendToEditorSource).toContain('const el = document.getElementById(transferStore.editorPanelId);');
    expect(sendToEditorSource).toContain('return el !== null && el.getClientRects().length > 0;');
    expect(count(sendToEditorSource, 'getClientRects()')).toBe(1);

    // THE ORDER: the refusal lands before the store write, so a hidden or absent editor is never handed a payload
    expect(sendToEditorSource.indexOf('if (!editorPanelIsOnScreen()) {')).toBeLessThan(
      sendToEditorSource.indexOf('transferStore.sendToEditor(value);'),
    );
    expect(sendToEditorSource.indexOf('transferStore.sendToEditor(value);')).toBeLessThan(
      sendToEditorSource.indexOf("type: 'positive'"),
    );

    // TWO ANSWERS, on the forward direction's pattern: a warning for the refusal, a positive carrying the count
    expect(count(sendToEditorSource, "type: 'warning'")).toBe(1);
    expect(count(sendToEditorSource, "type: 'positive'")).toBe(1);
    expect(sendToEditorSource).toContain("message: t('copyToEditorRefused'), timeout: 5000");
    expect(sendToEditorSource).toContain(
      "t('copyToEditorSent') + String(transferStore.pendingEditorText?.length ?? 0)",
    );

    // 0 request, 0 storage, 0 editor import: the seam is the store and the name it publishes
    expect(codeOnly(sendToEditorSource)).not.toContain('/editor/');
    expect(codeOnly(sendToEditorSource)).not.toContain('features/editor');
    expect(sendToEditorSource).not.toContain('localStorage');
    expect(codeOnly(sendToEditorSource)).not.toContain('document.cookie');
    expect(count(codeOnly(sendToEditorSource), 'document.')).toBe(1); // the one element read, the gate's own
  });

  it('the editor half: decline BEFORE the consume, the ONE insert hook, and the publish / withdraw pair', () => {
    expect(markdownEditorSource).toContain('const takeTextFromAssistant = () => {');
    expect(count(markdownEditorSource, 'const takeTextFromAssistant = () => {')).toBe(1);
    expect(markdownEditorSource).toContain('() => transferStore.pendingEditorText,');
    expect(count(markdownEditorSource, '() => transferStore.pendingEditorText,')).toBe(1);

    // DECLINE FIRST: 0 live instance reads 0 slot and writes 0 slot
    expect(markdownEditorSource).toContain('if (vditorInstance.value === null) return;');
    expect(markdownEditorSource.indexOf('if (vditorInstance.value === null) return;')).toBeLessThan(
      markdownEditorSource.indexOf('const pending = transferStore.consumePendingEditorText();'),
    );

    // THE INSERT IS THE HOOK THIS APP ALREADY HAS -- 0 second insert path, and the read-only refusal it carries
    expect(markdownEditorSource).toContain('insertValue(pending, true);');
    expect(count(codeOnly(markdownEditorSource), 'consumePendingEditorText()')).toBe(1);

    // THE ANNOUNCEMENT rides the vendor's own ready hook, with the container the instance was built into
    expect(markdownEditorSource).toContain('transferStore.publishEditorPanel(editorContainerId(isMobile));');
    expect(count(codeOnly(markdownEditorSource), 'publishEditorPanel(')).toBe(1);
    // THREE withdrawals: the layout rebuild, the language rebuild, the unmount
    expect(count(codeOnly(markdownEditorSource), 'withdrawEditorPanel();')).toBe(3);

    // WHAT THIS ACT ADDED TO THAT FILE AND NOTHING ELSE: 0 toast, 0 dictionary ask, 0 selection read
    expect(count(markdownEditorSource, 'Notify.create(')).toBe(7);
    expect(count(markdownEditorSource, "msg('")).toBe(8);
    expect(count(codeOnly(markdownEditorSource), 'getValue()')).toBe(7);
    expect(count(codeOnly(markdownEditorSource), 'sendToAssistant(')).toBe(1);

    // and the property the bridge exists to keep, re-asked of the file as it stands today
    expect(codeOnly(markdownEditorSource)).not.toContain('/assistant/');
  });

  it('the four buttons exist: three in the message list, one in the composer footer', () => {
    // `ChatList.vue`: the inline-edit draft, the reasoning body, and every message's action row
    expect(chatListSource).toContain("import { useSendToEditor } from '../composables/useSendToEditor';");
    expect(chatListSource).toContain('const { sendToEditor } = useSendToEditor();');
    expect(count(chatListSource, 'sendToEditor(')).toBe(3);
    expect(count(chatListSource, "t('copyToEditor')")).toBe(3);
    expect(count(chatListSource, 'name="edit_note"')).toBe(3);
    // the reply row keeps the `copy-btn` skin -- 0 new selector, 0 new colour
    expect(count(chatListSource, '<button type="button" class="copy-btn" @click="sendToEditor(it.content)">')).toBe(1);
    expect(count(chatListSource, '@click.stop="sendToEditor(it.reasoning ?? \'\')">')).toBe(1);
    expect(chatListSource).toContain('<button type="button" @click="sendToEditor(editDraft)">');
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

  it('0 wake joined the reverse direction, and the wake this app already has still stands at one call site', () => {
    // the composer still needs the tick (its panel hides behind a `v-show`); the editor watcher does not
    expect(count(codeOnly(sendToEditorSource), 'wakeTick')).toBe(0);
    expect(count(codeOnly(markdownEditorSource), 'wake(')).toBe(0);
    expect(count(codeOnly(markdownEditorSource), 'wakeTick')).toBe(0);
    expect(count(codeOnly(layoutPanelsSource), 'useTransferStore().wake();')).toBe(1);
  });

  it('neither feature imports the other (0 site, both ways), and both reach the middle', () => {
    expect(codeOnly(sendToEditorSource)).not.toContain('/editor/');
    expect(codeOnly(chatListSource)).not.toContain('/editor/');
    expect(codeOnly(composerSource)).not.toContain('/editor/');
    expect(codeOnly(markdownEditorSource)).not.toContain('/assistant/');
    for (const [name, source] of [
      ['useSendToEditor', sendToEditorSource],
      ['ChatList', chatListSource],
      ['Composer', composerSource],
      ['useMarkdownEditor', markdownEditorSource],
    ] as const) {
      expect(source, name).toContain('stores/transferStore');
    }
  });
});
