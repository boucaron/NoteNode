import { describe, it, expect } from 'vitest';
/* FOOTER SCROLLER PIN (2026-12-18, the owner's ordered word, verbatim: "add a vertical scroller in
   the assistant panel when the footer is too long"): the bars the FOOTER SCROLLER block of
   `./assistant.css` added are CSS facts, and this harness pins CSS facts as source text only --
   the `?raw` door `BrowseChrome.test.ts` set for `style.css`, widened to `assistant.css` the same
   day in `vitest.config.ts`. 0 mount here: this project has 0 jsdom and 0 @vue/test-utils
   (`src/api/client.test.ts` names why), so the second test below pins the footer's element ORDER
   as markup text, the way the suites' textarea selector actually depends on it. G50 governs every
   count: the CSS block's own comments quote the rules it names WITHOUT their semicolons or braces,
   so no needle below is spelled inside prose; the template needle is taken on the `<template>`
   slice only, because `Composer.vue`'s header comments spell `<VEditor>` three times. */
import assistantCssSource from '/src/features/assistant/styles/assistant.css?raw';
import composerSource from '../components/Composer.vue?raw';

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** `Composer.vue`'s `<template> ... </template>` block only (G50). */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

describe('the composer footer carries a scroller bound (2026-12-18)', () => {
  it('the committed cap stands, and BOTH bars the FOOTER SCROLLER block added stand with it', () => {
    // The cap that was already there (committed block opened at assistant.css:636, rule at :651).
    expect(count(assistantCssSource, 'max-height: 50vh;'), 'the committed footer cap, once').toBe(1);
    // The appended block's two rules: the footer bar and the capped mount node.
    expect(
      count(assistantCssSource, '.assistant-chat .native-composer {'),
      'committed block + appended bar block',
    ).toBe(2);
    expect(
      count(assistantCssSource, '.assistant-chat .native-composer .vditor-composer-vditor {'),
      'the capped mount node',
    ).toBe(1);
    expect(
      count(assistantCssSource, 'max-height: calc(50vh - 12px);'),
      'the mount ceiling: footer cap minus --sc-pad 12 px',
    ).toBe(1);
    // Bar census across the whole sheet: list scroller (:269) + footer bar + mount bar.
    expect(count(assistantCssSource, 'overflow-y: auto;'), 'the three bars this sheet spells').toBe(3);
  });

  it('the footer markup the suites type into keeps its order -- 0 element moved', () => {
    const markup = templateBlock(composerSource);
    expect(count(markup, 'class="q-footer native-composer"'), 'one footer').toBe(1);
    // The suites resolve the composer by its last-in-document-order textarea; the editor mount and
    // the Send control must keep the order they were found in (Composer.vue:10 test-contract note).
    const editorAt = markup.indexOf('<VEditor :value="msgInput"');
    const sendAt = markup.indexOf('class="q-btn send-btn"');
    expect(editorAt, 'the editor mount is spelled in the footer template').toBeGreaterThanOrEqual(0);
    expect(sendAt, 'the Send button is spelled in the footer template').toBeGreaterThanOrEqual(0);
    expect(sendAt, 'Send stands AFTER the editor, as found').toBeGreaterThan(editorAt);
  });
});
