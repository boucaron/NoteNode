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
// ADDED 2026-12-18 (Option A, the owner's ordered word VERBATIM: 'Go for recommendation delegate the work, delegate
// after the review/tests'): the file that owns the two widths and the clamp they are dragged inside. Read here because
// the markup below is the half that would WRAP without that clamp, and a reader of this test should be able to find the
// number that stops it without leaving this file.
import layoutPanelsSource from '../features/navigation/useLayoutPanels?raw';

const count = (source: string, needle: string): number => source.split(needle).length - 1;

const templateBlock = (source: string): string => {
  const start = source.indexOf('<template>');
  const end = source.indexOf('</template>');
  return source.slice(start, end);
};
const markupOf = (source: string): string => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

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
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two record counts are OUT -- `count(desktopLayoutSource,
       'calc(100vh - 128px)')` at 1 and `count(layoutTemplate, 'calc(')` at 1. Both needles match ONLY inside the
       component's header comment (`DesktopLayout.vue:11`), so they tested wording, not the rendered layout. The
       behavior half of the claim stands in the `it` above this one: `count(layoutMarkup, '100vh')`, `'calc('` and
       `'128px'` each answer 0 on markup with the comments stripped. The `layoutTemplate` slice these two counts used
       is dropped with them; the component's comment stands untouched, and 0 behavior changed. */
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
    /* 2026-12-18 (review row 6, the prose-pin sweep): the three counts of the component's own correction block are
       OUT -- '2026-11-14 CORRECTION' at 1, 'scrollHeight == clientHeight' at 1 and 'min-height: auto' at 3. Every match
       of each sits inside the `<!-- ... -->` block at `DesktopLayout.vue:20-42`, so these three asserted comment
       wording. The behavior they were written beside is pinned in the first `it` of this describe by
       `count(layoutMarkup, 'min-height: 0')` answering 4 and `count(layoutMarkup, 'height:')` answering 7 -- the flex
       floor and its shares, counted on rendered markup. The component's correction block stands untouched, and 0
       behavior changed. */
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
    /* RE-POINTED 2026-12-18 (review row 7, the owner's ordered word): the four INERT editor tokens came out of
       `DesktopLayout.vue`, and these four counts are the pins that saw it. Each one counted the editor's own `:class`
       ternary, and the `2` above counted its `'col-5'` beside the assistant panel's. The ternary is gone, so the four
       answer 1 / 0 / 0 / 0 -- and the surviving `1` is the assistant half's `'col-5'`, the token this act named and
       left. WHAT PINS THE EDITOR'S WIDTH INSTEAD is already pinned in this file: the flex binding
       `:style="{ flex: '1 1 0' }"` (row `THREE BINDINGS EXIST` below), and what it answers is measured live in the
       dated block of `DesktopLayout.vue` -- 962 / 706 / 534 against the 952.5 / 760.5 / 529.16 the Quasar shares
       would have asked. 0 pin was dropped: each of these four moved to a number the markup answers today. */
    expect(count(layoutMarkup, "'col-5'"), "the assistant panel's half -- RE-POINTED 2026-12-18, 2 -> 1").toBe(1);
    expect(count(layoutMarkup, "'col-9'"), 'the editor ternary is gone -- RE-POINTED 2026-12-18, 1 -> 0').toBe(0);
    expect(count(layoutMarkup, "'col-7'"), 'the editor ternary is gone -- RE-POINTED 2026-12-18, 1 -> 0').toBe(0);
    expect(count(layoutMarkup, "'col-12'"), 'the editor ternary is gone -- RE-POINTED 2026-12-18, 1 -> 0').toBe(0);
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

/* --------------------------------------------------------------------------------------------- *
 * THE TWO HANDLES AND THE THREE BINDINGS -- 2026-12-18 (Option A: user-resizable desktop panels), on
 * the owner's ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'.
 *
 * NEW PINS, added beside the rows above and not inside them: every count those rows carry was RE-TAKEN at this stop
 * and every one of them answered the number it already expects -- `height:` 7, `min-height: 0` 4, `100%` 3, the two
 * static `style=""` spellings at 2 and 1, `col-` 7 (pinned in `MobileLayout.test.ts:160`), `gt-sm` 1,
 * `class="relative"` 1, `100vh` / `calc(` / `128px` 0. 0 of them moved, because the act added attributes and a style
 * block and changed 0 existing byte of a pinned string. The rows below pin what JOINED.
 *
 * WHAT THESE ROWS CANNOT PROVE, said the way the header of this file says it: not one number here is a pixel. A handle
 * that renders, a drag that moves a panel and a row that refuses to wrap are a live reading -- taken in the scratch
 * proof beside this commit, on the real DOM at 1280 x 900, and reported there.
 * --------------------------------------------------------------------------------------------- */
describe('THE RESIZE SHAPE JOINED THIS MARKUP AND NOTHING ABOVE IT MOVED (2026-12-18, Option A)', () => {
  it('TWO HANDLES EXIST, one per side panel, each handing its pointerdown up (RE-POINTED 2026-12-20 BY THE OWNER-ORDERED iPad POINTER SWAP, option 1: the two rows below read `@pointerdown`, and the `@mousedown` spelling they used to count is pinned as GONE in the two rows beside them -- 0 claim of the handle COUNT moved, the two handles and their two `v-show` partners answer the same numbers as 18 Dec)', () => {
    expect(count(layoutMarkup, 'class="resize-handle"'), 'the two handles').toBe(2);
    expect(count(layoutMarkup, '@pointerdown="onSidebarHandleDown"'), 'the sidebar handle').toBe(1);
    expect(count(layoutMarkup, '@pointerdown="onAssistantHandleDown"'), 'the assistant handle').toBe(1);
    // The old spelling is pinned as a 0 and not left to drift: a handle that answers BOTH would double-start a drag.
    expect(count(layoutMarkup, '@mousedown'), '0 mouse-bound handle left in this markup').toBe(0);
    expect(count(desktopLayoutSource, '@mousedown'), '0 mouse-bound handle in the whole file, comments included').toBe(
      0,
    );
    // Each hides with the panel it resizes, and 0 of them is a `v-if` -- the panel's own `v-if` count stands at 1 above.
    expect(count(layoutMarkup, 'v-show="showSidebar"'), 'the sidebar div and its handle').toBe(2);
    expect(
      count(layoutMarkup, 'v-show="showAssistant"'),
      'the assistant handle alone (the panel keeps its own `v-if`)',
    ).toBe(1);
  });

  it('THREE BINDINGS EXIST: a width on each side panel and the editor absorbing the rest', () => {
    expect(count(layoutMarkup, ':style='), 'three dynamic style bindings in the markup').toBe(3);
    expect(count(layoutMarkup, ':style="{ width: sidebarWidth + \'px\' }"'), 'the sidebar width').toBe(1);
    expect(count(layoutMarkup, ':style="{ width: assistantWidth + \'px\' }"'), 'the assistant width').toBe(1);
    expect(count(layoutMarkup, ':style="{ flex: \'1 1 0\' }"'), 'the editor absorbs the remainder').toBe(1);
    // And every STATIC attribute they sit beside is byte-intact: the same spellings the rows above count.
    expect(
      count(layoutMarkup, 'style="height: 100%; min-height: 0; overflow-y: auto"'),
      'the two scrolling panels, unmoved',
    ).toBe(2);
    expect(count(layoutMarkup, 'style="height: 100%; min-height: 0"'), 'the assistant panel, unmoved').toBe(1);
    expect(count(layoutMarkup, 'style="flex: 1 1 auto; min-height: 0"'), 'the row itself, unmoved').toBe(1);
  });

  it('THE MAX THAT KEEPS THIS ROW FROM WRAPPING IS IN THE OWNER OF THE WIDTHS, not in this markup', () => {
    // The clamp this layout depends on lives one folder away; pinned here because the markup is the half that would
    // wrap, and a reader of this file should be able to find the number that stops it.
    expect(count(layoutPanelsSource, 'export const MIN_EDITOR_WIDTH')).toBe(1);
    expect(count(layoutPanelsSource, 'export const ASSISTANT_MIN_WIDTH')).toBe(1);
    expect(count(layoutPanelsSource, 'export const RESIZE_HANDLE_WIDTH')).toBe(1);
    expect(count(layoutPanelsSource, 'export function maxSidebarWidth')).toBe(1);
    expect(count(layoutPanelsSource, 'export function maxAssistantWidth')).toBe(1);
    // The handle width this file's own style block spells is the number those maxima budget for.
    expect(count(desktopLayoutSource, 'width: 8px'), 'one handle width, spelled once').toBe(1);
    expect(count(layoutPanelsSource, 'export const RESIZE_HANDLE_TOTAL = 2 * RESIZE_HANDLE_WIDTH')).toBe(1);
  });

  it('THE HANDLES DRAW NO HEIGHT AND NO VIEWPORT NUMBER OF THEIR OWN (the 2026-11-09 rule still holds)', () => {
    expect(count(layoutMarkup, '100vh'), 'still 0').toBe(0);
    expect(count(layoutMarkup, 'calc('), 'still 0').toBe(0);
    expect(count(layoutMarkup, '128px'), 'still 0').toBe(0);
    // The style block that styles the handles is OUTSIDE `<template>` and spells neither a height nor a share: a handle
    // is stretched by the row that holds it.
    const styleBlock = desktopLayoutSource.slice(desktopLayoutSource.indexOf('<style scoped>'));
    expect(count(styleBlock, 'height:'), '0 height rule in the style block').toBe(0);
    expect(count(styleBlock, '100%'), '0 share either').toBe(0);
    expect(count(styleBlock, 'align-self: stretch;'), 'the handle takes the row cross size').toBe(1);
  });

  /* THE POINTER SWAP'S OWN ROWS -- 2026-12-20 (the owner's ordered iPad fix, option 1). The pixels a touch drag moves
     are a live reading (`/c/msys64/Downloads/nn_ipadfix_20261220/`, beside this commit); what THESE rows can prove is
     the shape that makes the reading possible: the handle is bound to the event a finger fires, and it keeps the finger
     for the drag instead of handing it to the browser's pan. */
  it('THE RELAY TYPES ARE PointerEvent, and 0 handle of this file relays a MouseEvent any more', () => {
    expect(
      count(desktopLayoutSource, 'const onSidebarHandleDown = (event: PointerEvent) => {'),
      'the sidebar relay',
    ).toBe(1);
    expect(
      count(desktopLayoutSource, 'const onAssistantHandleDown = (event: PointerEvent) => {'),
      'the assistant relay',
    ).toBe(1);
    expect(count(desktopLayoutSource, '(event: MouseEvent)'), '0 MouseEvent relay left').toBe(0);
  });

  it('THE HANDLE SPELLS `touch-action: none` EXACTLY ONCE -- the rule a finger drag needs to stay a drag', () => {
    const styleBlock = desktopLayoutSource.slice(desktopLayoutSource.indexOf('<style scoped>'));
    expect(count(styleBlock, 'touch-action: none;'), 'the declaration, semicolon spelled').toBe(1);
    // The same needle counted over the whole style block answers FOUR, and the difference is named rather than hidden:
    // ONE declaration plus THREE mentions in the dated comment that records why it joined (`touch-action: none` once,
    // `touch-action: auto` twice). A count through a file's own prose is a different measurement (G50).
    expect(count(styleBlock, 'touch-action'), 'declaration plus prose').toBe(4);
  });
});
