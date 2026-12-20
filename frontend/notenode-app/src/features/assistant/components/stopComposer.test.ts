import { describe, it, expect } from 'vitest';
/* THE STOP CONTROL PINS (2026-12-20, the owner's ordered Stop act, the row 11 finding): what the footer spells,
   asked as SOURCE TEXT -- the `./../../styles/composerScroller.test.ts` idiom (a `?raw` read, 0 mount, 0 jsdom,
   `src/api/client.test.ts` names why). The live behavior of the abort itself is NOT here; it runs against a
   stubbed `fetch` in `src/stores/assistantSessionStore.test.ts` (THE STOP ACT block) and on the live page in the
   scratch proof (`~/Downloads/nn_stop_20261220/`). WHAT THIS FILE OWNS: the Send slot really swaps, the idle
   markup really stands byte-unchanged, the press really reaches the shared store, and the reply machinery really
   keeps a stopped slot while it still drops a superseded orphan. */
import composerSource from './Composer.vue?raw';
import chatListSource from './ChatList.vue?raw';
import useSendSource from '../composables/useSend?raw';
import assistantSessionStoreSource from '../../../stores/assistantSessionStore?raw';
/* THE SKIN DOOR (2026-12-20, house 10 of the owner's ordered 1-6 Stop list): `../styles/assistant.css` mirrors every
   `.send-btn` rule onto `.stop-btn` -- a control that swaps INTO the Send slot must wear the skin that slot always
   had. The census is asked OFF THE SHEET, the `../styles/composerScroller.test.ts` `?raw` door (the two stylesheets
   `vitest.config.ts` inlines), and 0 rule count is hardcoded: the heads each class wears are collected and the two
   lists compared, so a rule added on one half and not the other answers red. G50 stands -- the sheet's own comments
   quote its selectors WITHOUT a brace, so a head needle below reads a rule and never prose. */
import assistantCssSource from '../styles/assistant.css?raw';

const count = (source: string, needle: string) => source.split(needle).length - 1;
const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

/** `Composer.vue`'s `<template> ... </template>` block only (the `composerScroller.test.ts` G50 habit: comments
 *  spell things the markup does not). */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** Every rule ONE class wears in the sheet: each head spelling a button head takes here, EVERY occurrence of it, and
 *  the declarations under it -- the class name normalized to `<cls>` so the two halves compare head for head. */
const rulesOf = (cls: string): { head: string; body: string }[] => {
  const out: { head: string; body: string }[] = [];
  for (const head of [
    `.assistant-chat .${cls} {`,
    `body.body--dark .assistant-chat .${cls} {`,
    `.assistant-chat .${cls}:hover {`,
    `body.body--dark .assistant-chat .${cls}:hover {`,
  ]) {
    let at = assistantCssSource.indexOf(head);
    while (at >= 0) {
      const open = assistantCssSource.indexOf('{', at);
      const close = assistantCssSource.indexOf('}', open);
      out.push({
        head: head.replace(cls, '<cls>'),
        body: assistantCssSource
          .slice(open + 1, close)
          .replace(/\s+/g, ' ')
          .trim(),
      });
      at = assistantCssSource.indexOf(head, at + 1);
    }
  }
  return out.sort((a, b) => `${a.head} ${a.body}`.localeCompare(`${b.head} ${b.body}`));
};

describe('the composer Stop button (2026-12-20, the Stop act)', () => {
  it('the Send slot swaps on a `v-if`/`v-else` pair: busy answers the STOP button, idle answers the Send button UNMOVED', () => {
    const markup = templateBlock(composerSource);
    expect(count(markup, 'class="q-btn stop-btn"'), 'ONE stop control in the footer').toBe(1);
    expect(count(markup, 'class="q-btn send-btn"'), 'ONE Send control in the footer').toBe(1);
    expect(count(markup, 'v-if="busy"'), 'the swap is gated on the busy state alone').toBe(1);
    // the idle half of the pair: the committed Send line, guard and label expression byte-unchanged, now `v-else`
    expect(markup).toContain(
      '<button v-else :disabled="busy || !msgInput.trim()" :aria-label="t(\'send\')" class="q-btn send-btn" @click="send">',
    );
    // the enabled press: the stop button wears 0 `:disabled` -- the footer keeps its TWO guarded buttons (draft,
    // Send), the census `src/stores/transferStoreReverse.test.ts` already counts
    const stopTagAt = markup.indexOf('class="q-btn stop-btn"');
    const stopTag = markup.slice(markup.lastIndexOf('<button', stopTagAt), markup.indexOf('>', stopTagAt));
    expect(count(stopTag, ':disabled'), 'the enabled press: 0 disabled guard on the stop slot').toBe(0);
    expect(count(composerSource, ':disabled="')).toBe(2);
    // house Send idiom kept: a localized aria-label + icon + label span, the word from the dictionary
    expect(markup).toContain(':aria-label="t(\'stop\')"');
    expect(count(markup, "t('stop')"), 'label + aria-label').toBe(2);
    expect(markup).toContain('<q-icon name="stop"');
  });

  it('document order stands: editor mount, draft button, then the busy/idle pair in the Send slot', () => {
    const markup = templateBlock(composerSource);
    const editorAt = markup.indexOf('<VEditor :value="msgInput"');
    const copyAt = markup.indexOf('class="copy-editor-btn"');
    const stopAt = markup.indexOf('class="q-btn stop-btn"');
    const sendAt = markup.indexOf('class="q-btn send-btn"');
    expect(editorAt).toBeGreaterThanOrEqual(0);
    expect(copyAt).toBeGreaterThan(editorAt);
    expect(stopAt).toBeGreaterThan(copyAt);
    expect(sendAt).toBeGreaterThan(stopAt);
  });

  it('the press is the shared store body, reached through the ONE singleton store -- 0 second abort by shape', () => {
    expect(composerSource).toContain(
      "import { useAssistantSessionStore } from '../../../stores/assistantSessionStore';",
    );
    expect(count(codeOnly(composerSource), 'useAssistantSessionStore()')).toBe(1);
    expect(count(codeOnly(composerSource), 'brain.stopReply(')).toBe(1);
    // the Send press still rides the prop, exactly as before -- this act grew 0 new send path. Asked RAW:
    // `Composer.vue`'s committed headers spell a `/*` inside prose, which a comment-stripping pass reads as a real
    // block opening -- the needle below stands 0 in a comment-stripped read and 1 in the file as it stands.
    expect(count(composerSource, 'void props.send();')).toBe(1);
    expect(composerSource).toContain('if (props.busy || !props.msgInput.trim()) return;');
    // the store side: ONE WeakSet of stopped controllers, ONE press body, ONE tell
    expect(count(codeOnly(assistantSessionStoreSource), 'function stopReply(): boolean')).toBe(1);
    expect(count(codeOnly(assistantSessionStoreSource), 'function wasStopped(')).toBe(1);
    // asked on the RAW file here, 0 `codeOnly`: the 0-op line IS its own comment, and stripping comments would
    // strip the fact being asked
    expect(count(assistantSessionStoreSource, 'if (!activeController) return false; // 0 reply in flight')).toBe(1);
  });

  it('ChatList brackets the stopped mark with the house state-word idiom (9 locales, `stateStopped`)', () => {
    expect(count(chatListSource, "state === 'stopped'")).toBe(1);
    expect(chatListSource).toContain("if (state === 'stopped') return t('stateStopped');");
  });

  it('useSend keeps a stopped partial and still drops a superseded orphan -- the two abort answers told apart', () => {
    expect(count(codeOnly(useSendSource), 'brain.wasStopped(controller)')).toBe(1);
    expect(count(codeOnly(useSendSource), "live.state = 'stopped'")).toBe(1);
    expect(count(codeOnly(useSendSource), "live.state = 'error'")).toBe(1); // the error branch stands
    // the superseded drop stands byte-unchanged
    expect(useSendSource).toContain('target.items = target.items.filter((x) => x.__rid !== slot.__rid);');
    // ONE toast answers a stop press, the prefix row + the kept-character count, the `copyToEditorSent` idiom
    expect(count(codeOnly(useSendSource), 'Notify.create(')).toBe(1);
    expect(codeOnly(useSendSource)).toContain("t('stopReplySent')");
  });

  it('the sheet mirrors every .send-btn rule onto .stop-btn -- the same heads and the same body per head, asked off the sheet', () => {
    const send = rulesOf('send-btn');
    const stop = rulesOf('stop-btn');
    expect(send.length, 'the census reads 0 empty list').toBeGreaterThan(0);
    expect(stop.length, '0 Send head stands unmatched on Stop').toBe(send.length);
    expect(
      stop.map((r) => r.head),
      'the same heads, day and night, plain and hover',
    ).toEqual(send.map((r) => r.head));
    expect(
      stop.map((r) => r.body),
      'the same declarations under each head',
    ).toEqual(send.map((r) => r.body));
    expect(stop, 'the whole (head, body) list').toEqual(send);
  });

  it('the mirror is APPENDED and 0 new value entered the sheet: the stop heads stand after the last Send rule', () => {
    expect(
      assistantCssSource.indexOf('.assistant-chat .stop-btn {'),
      'append-only: the stop block stands at the tail, past every Send rule',
    ).toBeGreaterThan(assistantCssSource.lastIndexOf('.assistant-chat .send-btn {'));
    const declCount = (cls: string, decl: string) =>
      rulesOf(cls).reduce((n, r) => n + (r.body.includes(decl) ? 1 : 0), 0);
    // the accent face and the night ink are the send half's measured values (ASK 8, ASK 9-fix / 9-fix-b): the Stop
    // button rides them, it adds none -- every declaration count below is asked off the collected bodies
    for (const decl of ['background: var(--sc-accent);', 'color: #fff;', 'color: #10161f;', 'align-self: stretch;']) {
      expect(declCount('stop-btn', decl), `the declaration ${decl} rides both halves the same number of times`).toBe(
        declCount('send-btn', decl),
      );
    }
  });
});
