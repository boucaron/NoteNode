import { describe, it, expect } from 'vitest';

// THE DESKTOP LAYOUT SHAPE, pinned 2026-11-09 on the owner's word, verbatim: "Fix it" (docs/P8-PLAN.md section 51).
// This component CANNOT be mounted: `vitest.config.ts` runs `environment: 'node'` and the project installs no mount
// harness (no `@vue/test-utils`) - the same honest line `BrowseChrome.test.ts` and `TagPickerBar.test.ts` write about
// themselves. So every claim below is a SOURCE-SHAPE claim (G50), and it is the shape that makes the fix a fix and not
// a number: no viewport arithmetic left in the desktop markup, the height handed to the layout row by flex, and the view
// column that refuses a sideways wrap. A hand that puts `100vh` back here, or drops `no-wrap` there, is refused by these
// rows instead of being remembered by one.
//
// THE 2026-11-14 RE-PIN, on the owner's word verbatim "Ok fixe it": the row's TWO CHILDREN were measured, in the owner's
// own Firefox through the BiDi door and in this hand's own tab, at 2902.68 tall each AGAINST a row of 1131 -- for a flex
// item the floor `min-height: auto` IS its content size, so the flex line took its cross size from the tallest member's
// content and 0 height was ever handed to either panel. `overflow-y: auto` on a box as tall as its own content grows 0
// scrollbar (`scrollHeight == clientHeight`, clip 0), a sweep of the page answered 0 element with overflow auto|scroll AND
// a clip > 0, and 1769 px of note ran below the fold. Both panels now spell `height: 100%; min-height: 0; overflow-y: auto`
// and every number below counts THAT markup. The rule the block above records stands untouched and is re-pinned here for
// that reason: no viewport arithmetic in the desktop markup -- `100%` is a share of the row, 0 `100vh`, 0 `calc(`, 0 `128px`.
//
// WHY A MARKUP VIEW AND NOT THE WHOLE FILE (the `TagPickerBar.test.ts` lesson, applied here because THIS file's own
// header spells the number it removed): the fix's comment quotes `calc(100vh - 128px)` to explain what it replaced, so a
// count over the whole file would answer 1 for a line that is a RECORD and not MARKUP. `templateBlock` is the
// `<template>` slice, comments INCLUDED; `markupOf` cuts the HTML comments out of it. Both measurements are pinned in
// one row below, because "a count taken through a file's own prose" and "a count of what it renders" are different
// measurements (G50).
import desktopLayoutSource from './DesktopLayout.vue?raw';
import mobileLayoutSource from './MobileLayout.vue?raw';
import browseSource from '../views/BrowseView.vue?raw';

const count = (source: string, needle: string): number => source.split(needle).length - 1;

const templateBlock = (source: string): string => {
  const start = source.indexOf('<template>');
  const end = source.indexOf('</template>');
  return source.slice(start, end);
};
const markupOf = (source: string): string => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

const layoutTemplate = templateBlock(desktopLayoutSource);
const layoutMarkup = markupOf(desktopLayoutSource);
const mobileMarkup = markupOf(mobileLayoutSource);

describe('THE DESKTOP LAYOUT AFTER THE 2026-11-09 FIX (the owner: "Fix it")', () => {
  it('THE MARKUP SPELLS NO VIEWPORT HEIGHT AT ALL: 0 `100vh`, 0 `calc(`, 0 `128px`, and every `height:` is the row or a share of it', () => {
    // The three needles the old markup spelled, counted on what the file RENDERS.
    expect(count(layoutMarkup, '100vh'), '100vh in the markup').toBe(0);
    expect(count(layoutMarkup, 'calc('), 'calc( in the markup').toBe(0);
    expect(count(layoutMarkup, '128px'), '128px in the markup').toBe(0);
    // 2026-11-14: FIVE `height:` now -- the row's flex floor, plus each panel's own PAIR. The pair is the fix and the
    // number is not decoration: `height: 100%` ALONE is clamped straight back to the content by the flex floor
    // `min-height: auto`, which was measured in the owner's Firefox and not reasoned out here.
    /* RE-POINTED 2026-12-18 (the owner's ordered word, verbatim: "there is no vertical scroller in the assistant
       panel, and the assistant panel is not taking the full width, there is a gap, fix that"): the assistant div took
       the PAIR its two siblings already carried, so THREE numbers of this row moved and nothing else in it did.
       `height:` answers 7 now and not 5 because a panel spells the needle TWICE -- `height: 100%` and `min-height: 0`,
       the second containing the first -- so 2026-11-14's FIVE was 1 row floor + 2 panels x 2 and this stop is
       1 + 3 x 2. `min-height: 0` 3 -> 4 and `100%` 2 -> 3 are that same third panel. 0 VIEWPORT number joined the
       markup doing it: the three needles above still answer 0, and the record pin below still answers 1. */
    expect(count(layoutMarkup, 'height:'), 'height: in the markup -- RE-POINTED 2026-12-18, 5 -> 7').toBe(7);
    expect(
      count(layoutMarkup, 'min-height: 0'),
      'three of them are a flex floor -- RE-POINTED 2026-12-18, 3 -> 4',
    ).toBe(4);
    expect(count(layoutMarkup, '100%'), 'two are a share of the row -- RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
  });

  it('AND THE REASON IS WRITTEN BESIDE IT, NOT HIDDEN: the old number survives ONCE, inside the comment that names it', () => {
    // A record and not a rendering: the fix quotes what it replaced. Pinned, because "the number is gone" and "the
    // number is gone and its reason is in the file" are different claims.
    expect(count(desktopLayoutSource, 'calc(100vh - 128px)'), 'the old spelling, in the header comment').toBe(1);
    expect(count(layoutTemplate, 'calc('), 'and it is inside the template comment, not the markup').toBe(1);
  });

  it('THE HEIGHT IS NOW GIVEN, NOT ASSUMED: the row is handed the space by flex and both panels are handed the row', () => {
    expect(
      count(layoutMarkup, 'style="flex: 1 1 auto; min-height: 0"'),
      'the row takes the leftover column space',
    ).toBe(1);
    expect(
      count(layoutMarkup, 'style="height: 100%; min-height: 0; overflow-y: auto"'),
      'both panels are GIVEN the row height AND a floor of 0, which is what makes their overflow scrollable',
    ).toBe(2);
    /* RE-POINTED 2026-12-18 (the same ordered word): this number STANDS at 2 and the reason it does is the shape of
       the fix. The sidebar and the editor carry the trio; the assistant panel carries the PAIR ALONE -- no `overflow-y:
       auto` -- because its own module owns the list scroller (`.native-list` in `src/features/assistant/styles/
       assistant.css`) and a bar on the panel too would be two scrollers over one content. Read 2 as "the two panels
       that scroll themselves", never as "every panel". The spelling the assistant div added is pinned below so a later
       hand cannot drop half of it. */
    expect(
      count(layoutMarkup, 'style="height: 100%; min-height: 0"'),
      'NEW PIN 2026-12-18: the assistant panel carries the PAIR ALONE, and it is the only such spelling',
    ).toBe(1);
    expect(
      count(layoutMarkup, 'style="overflow-y: auto"'),
      'the pre-2026-11-14 spelling, an overflow with nothing to scroll, is gone',
    ).toBe(0);
  });

  it('THE MEASUREMENT THAT MOVED THEM IS WRITTEN IN THE COMPONENT, NOT ONLY IN THIS TEST (G50)', () => {
    // A later hand that "simplifies" `min-height: 0` back out returns the defect exactly, because for a flex item the auto
    // floor IS the content size. So the measurement itself is pinned in the component's own text and counted here.
    expect(count(desktopLayoutSource, '2026-11-14 CORRECTION'), 'the correction block stands in the file').toBe(1);
    expect(
      count(desktopLayoutSource, 'scrollHeight == clientHeight'),
      'and it carries the number that refused the old sentence',
    ).toBe(1);
    expect(
      count(desktopLayoutSource, 'min-height: auto'),
      'including the floor that caused it, named three times',
    ).toBe(3);
  });

  it('THE VIEW COLUMN REFUSES A SIDEWAYS WRAP (`no-wrap`), WHICH IS THE DEFECT ITSELF', () => {
    // `BrowseView.vue` is the parent: `column` + Quasar's own `flex-wrap: wrap` (quasar.css:9763-9765 / :9775) is what
    // moved the tree, the notes table and the editor BESIDE the menu row when their heights stopped fitting.
    expect(
      count(browseSource, 'class="column full-height no-wrap"'),
      'the column is a column and never a second column',
    ).toBe(1);
    expect(count(browseSource, '"column full-height"'), 'the pre-fix spelling is gone').toBe(0);
    expect(count(browseSource, '<DesktopLayout'), 'the view still renders the desktop layout exactly once').toBe(1);
  });

  it('NOTHING ELSE ABOUT THIS LAYOUT MOVED: the three surfaces, their column classes and their mount tags stand as they were', () => {
    expect(count(layoutMarkup, '<TreePanel')).toBe(1);
    expect(count(layoutMarkup, '<NotesPanel')).toBe(1);
    expect(count(layoutMarkup, '<div id="vditor">'), 'the editor surface').toBe(1);
    expect(count(layoutMarkup, 'col-3 q-pa-sm scroll'), 'the sidebar keeps its own class list').toBe(1);
    expect(count(layoutMarkup, 'gt-sm'), 'the desktop / mobile split is decided nowhere else').toBe(1);
    // The assistant-driven column arithmetic is untouched: it is a separate decision and this act did not make it.
    expect(count(layoutMarkup, "'col-5'")).toBe(2);
    expect(count(layoutMarkup, "'col-9'")).toBe(1);
    expect(count(layoutMarkup, "'col-7'")).toBe(1);
    expect(count(layoutMarkup, "'col-12'")).toBe(1);
    // 2026-12-18, the owner's word verbatim "basically the assistant panel is having a col-3
    // instead of a col-4, fix it": the assistant half is 'col-4' now -- the both-open row
    // closes 3 + 5 + 4 = 12 where it stood 11 with one column of gap. RE-POINTED here,
    // 'col-3' -> 'col-4' with the quoted col-3 pinned OUT. The sidebar's OWN col-3 lives
    // unquoted in its class list and is pinned in its own line above -- 0 moved there.
    expect(count(layoutMarkup, "'col-4'"), 'the assistant panel half').toBe(1);
    expect(count(layoutMarkup, "'col-3'"), 'no quoted col-3 is left in the markup').toBe(0);
    expect(count(layoutMarkup, 'assistant-panel')).toBe(1);
    expect(count(layoutMarkup, 'class="relative"')).toBe(1);
  });

  it('THE MOBILE HALF IS UNTOUCHED, SAID AS A DECISION AND NOT LEFT TO BE DISCOVERED', () => {
    // `MobileLayout.vue` carries the same two hardcoded heights at its own two lines. It is hidden at a desktop width
    // (root class `lt-md`), its ruling is the owner's, and this act named it instead of changing it. Pinned so "untouched"
    // is a measurement a later hand can re-take and not a claim.
    /* RE-POINTED 2026-12-18 (the same ordered word, and it reached this file because the mobile half is pinned HERE
       too): the mobile assistant wrapper joined the editor's exact height spelling, so the mobile half now spells its
       own heights THREE times and not two -- `100vh` 2 -> 3, `128px` 2 -> 3, and `MobileLayout.test.ts` carries the
       matching moves on `calc(`, `height:` and `overflow-y: auto`. What stands UNMOVED is the ruling itself: 0 new
       viewport number was written, the string is the mobile editor's byte for byte, and the open item the file's own
       blocks name is wider by one copy -- HIS to rule, not this hand's. */
    expect(
      count(mobileMarkup, '100vh'),
      'the mobile half spells its own heights -- RE-POINTED 2026-12-18, 2 -> 3',
    ).toBe(3);
    expect(count(mobileMarkup, '128px'), 'RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
    expect(count(mobileMarkup, 'lt-md'), 'and it is still the mobile half of the split').toBe(1);
  });
});
