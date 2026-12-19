import { describe, it, expect } from 'vitest';
/* THE ABC NOTATION PAPER PIN (2026-12-19, the owner's ordered fix, his report VERBATIM quoted inside the
   NIGHT ABC NOTATION PAPER block of `src/style.css`: "I noticed an issue in the ai tab, when using abc music
   notation, there is still style in darkmode, and it is very difficult to read frankly: ..."). The fact is a
   fact OF `src/style.css`, pinned the house way -- the `?raw` door of `vitest.config.ts` (style.css is one of
   the two sheets it inlines), 0 mount, 0 jsdom (`src/api/client.test.ts` names why) -- and it stands beside
   the other CSS-fact pins in this styles folder, as `msgActionsWrap.test.ts` does for assistant.css. WHAT THE
   ACT LANDS: a tail-appended rule that flips ONLY a rendered-notation face (a pre whose DIRECT child is a
   div.language-abc marked data-processed -- the div abcjs v5.10.3 leaves behind, index.js:2813-2815) to light
   paper #ffffff at night, measured live at this stop (chromium, scratch /c/msys64/Downloads/nn_abcfix_20261219):
   chat and Browse editor faces 1.51 -> 21.00 (WCAG, ink rgb(0,0,0)); every ordinary code fence keeps the
   25af7e2 chip. G50 governs every needle below: each is spelled in RULE SHAPE (selector line, indented
   declarations, closing brace on its own line), and the block's own comments spell the owner's quote as ONE
   wrapped line and name the rules in prose only, so 0 needle answers from the prose. The i18n census below
   re-takes the four locale module files at this stop: 0 key joined and 0 key moved by this act. */
import styleCssSource from '/src/style.css?raw';
import appI18nSource from '../i18n/app.ts?raw';
import enUsSource from '../i18n/en_US.ts?raw';
import deDeSource from '../i18n/de_DE.ts?raw';
import esEsSource from '../i18n/es_ES.ts?raw';

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** The 19 Dec committed chip, in RULE SHAPE (style.css:533-536 at this act's opening). */
const CHIP_FACE =
  'body.body--dark .vditor--dark .vditor-reset pre {\n  background: #2c2c32;\n  border: 1px solid #8b949e;\n}';
/** The 19 Dec committed chip for the code element inside the face (:537-539). */
const CHIP_HLJS = 'body.body--dark .vditor--dark .vditor-reset .hljs {\n  background: #3a3a42;\n}';
/** THE APPENDED RULE, in RULE SHAPE -- the file's last block. */
const ABC_PAPER =
  'body.body--dark .vditor--dark .vditor-reset pre:has(> div.language-abc[data-processed]) {\n  background: #ffffff;\n}';

describe("the night ABC notation paper (2026-12-19, the owner's ordered ai-tab readability fix)", () => {
  it('(a) the override rule exists -- spelled ONCE, selector exact, one declaration', () => {
    expect(count(styleCssSource, ABC_PAPER), 'the appended rule, once, in rule shape').toBe(1);
    expect(count(styleCssSource, 'pre:has(> div.language-abc[data-processed])'), 'the guard selector, once').toBe(1);
    expect(count(styleCssSource, 'background: #ffffff;'), 'the paper declaration, once').toBe(1);
  });

  it('(b) it lands AFTER both chip rules -- order pin, the override out-ranks by rank AND position', () => {
    const chipFace = styleCssSource.indexOf(CHIP_FACE);
    const chipHljs = styleCssSource.indexOf(CHIP_HLJS);
    const paper = styleCssSource.indexOf(ABC_PAPER);
    expect(chipFace, 'the committed face chip is spelled').toBeGreaterThanOrEqual(0);
    expect(chipHljs, 'the committed code-chip is spelled').toBeGreaterThanOrEqual(0);
    expect(paper, 'the appended rule stands after the face chip').toBeGreaterThan(chipFace);
    expect(paper, 'the appended rule stands after the code chip').toBeGreaterThan(chipHljs);
    expect(styleCssSource.trimEnd().endsWith(ABC_PAPER), "it is the sheet's last block -- a tail append").toBe(true);
  });

  it('(c) the code-fence chip itself stands UNCHANGED -- one face rule, one code chip, one of each declaration', () => {
    expect(count(styleCssSource, CHIP_FACE), 'the committed face chip, once').toBe(1);
    expect(count(styleCssSource, CHIP_HLJS), 'the committed code chip, once').toBe(1);
    // Declaration censuses in DECL SHAPE (newline + the rule's two-space indent): the block's own comments
    // quote the owner's CSS -- his rule spelled on one line -- so a bare declaration needle would answer
    // from that prose too; the indent keeps every count answering from the rule bodies only (G50).
    expect(count(styleCssSource, '\n  background: #2c2c32;'), 'the fence face hex declaration, once').toBe(1);
    expect(count(styleCssSource, '\n  border: 1px solid #8b949e;'), 'the fence border declaration, once').toBe(1);
    expect(count(styleCssSource, '\n  background: #3a3a42;'), 'the code chip hex declaration, once').toBe(1);
    expect(count(styleCssSource, '\n  background: #ffffff;'), 'the paper declaration, once').toBe(1);
  });

  it('(d) the assistant i18n stands untouched -- 0 key joined, 0 key moved, 0 notation word anywhere', () => {
    expect(count(appI18nSource, 'composerPlaceholder'), 'the composer hint key census as found').toBe(10);
    const localeFiles: Array<[string, string]> = [
      ['app', appI18nSource],
      ['en_US', enUsSource],
      ['de_DE', deDeSource],
      ['es_ES', esEsSource],
    ];
    for (const [name, source] of localeFiles) {
      expect(count(source, 'notation'), `0 notation word in ${name}`).toBe(0);
    }
  });
});
