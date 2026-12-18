import { describe, it, expect } from 'vitest';

// THE MOBILE LAYOUT SHAPE, pinned 2026-11-09 on the owner's word, verbatim: "in the smallest width mode for mobile,
// the editor does not take the full width fix it" (docs/P8-PLAN.md section 53).
//
// THIS COMPONENT CANNOT BE MOUNTED: `vitest.config.ts` runs `environment: 'node'` and the project installs no mount
// harness (no `@vue/test-utils`) -- the same honest line `DesktopLayout.test.ts`, `BrowseChrome.test.ts` and
// `TagPickerBar.test.ts` write about themselves. So every claim below is a SOURCE-SHAPE claim (G50).
//
// AND ONE CLAIM IS NOT MADE HERE AT ALL, said rather than hidden: not one number below is a PIXEL. The mobile half is
// hidden from 1024 px up (root class `lt-md`, `node_modules/quasar/dist/quasar.css:12129-12133`), the only Firefox this
// suite's author can reach stands at 1268 / 1280 px, and reaching a narrow width is a WINDOW ACT THE OWNER TAKES. What
// these rows pin is the SHAPE that makes the fix a fix and not a number: the editor wrapper is now a column the row can
// hand a width to, and everything else in this file stands where it stood. His narrow window is what pins the pixels.
//
// WHY A MARKUP VIEW AND NOT THE WHOLE FILE (the `TagPickerBar.test.ts` / `DesktopLayout.test.ts` lesson, applied here
// because THIS file's own fix comment quotes the needles it counts): the fix comment in `MobileLayout.vue` spells
// `col-12`, `100vh`, `128px` and `height:` to explain the mechanism and the untouched halves, so a count over the whole
// file answers a RECORD and not a RENDERING. `templateBlock` is the `<template>` slice, comments INCLUDED; `markupOf`
// cuts the HTML comments out of it. Both measurements are pinned in one row below, because "a count taken through a
// file's own prose" and "a count of what it renders" are different measurements (G50).
import mobileLayoutSource from './MobileLayout.vue?raw';
import desktopLayoutSource from './DesktopLayout.vue?raw';

const count = (source: string, needle: string): number => source.split(needle).length - 1;

const templateBlock = (source: string): string => {
  const start = source.indexOf('<template>');
  const end = source.indexOf('</template>');
  return source.slice(start, end);
};
const markupOf = (source: string): string => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

const mobileMarkup = markupOf(mobileLayoutSource);
const mobileTemplate = templateBlock(mobileLayoutSource);
const desktopMarkup = markupOf(desktopLayoutSource);

describe('THE MOBILE LAYOUT AFTER THE 2026-11-09 WIDTH FIX (the owner: "the editor does not take the full width")', () => {
  it('THE EDITOR IS NOW HANDED THE WIDTH: its wrapper joins the column vocabulary, and no other column class joined', () => {
    // The defect was a MISSING WIDTH RULE, not a wrong number: Quasar hands a row child a width only through a column
    // class (`quasar.css:10019-10022` and `:10173-10176`, inside `@media (min-width: 0)` at `:10018`); a child with no
    // column class carries no `flex` rule either and answers the browser default `flex: 0 1 auto` -- content-sized, and
    // grown by nothing. This wrapper had none, so its width was the content's width.
    expect(count(mobileMarkup, 'v-show="mobileMode === \'editor\'" class="col-12"')).toBe(1);
    /* RE-POINTED 2026-11-09 IN PLACE (docs/P8-PLAN.md section 54, the owner's next two words, verbatim: "in the mobile
       version the tree panel should be larger too" and "i dont see the ai panel even if not done"): these TWO numbers
       moved 1 -> 3 because the tree wrapper and the assistant wrapper joined the SAME class in this same file. This row's
       TITLE is the record of the FIRST order alone -- "no other column class joined" was true then -- and the row below is
       the newer record beside it, which is why the old sentence stands here rather than being edited away. */
    expect(count(mobileMarkup, 'col-12'), 'the class, on what the file RENDERS -- RE-POINTED 1 -> 3').toBe(3);
    expect(count(mobileMarkup, 'col-'), 'RE-POINTED 1 -> 3: every mode wrapper of this row now carries one').toBe(3);
    expect(
      count(mobileMarkup, 'v-show="mobileMode === \'editor\'">'),
      'the pre-fix wrapper, a bare div with no class at all, is gone',
    ).toBe(0);
  });

  it('RE-POINTED 2026-11-09 (the owner: "the tree panel should be larger too" / "i dont see the ai panel"): ALL THREE MODE WRAPPERS ARE HANDED THE WIDTH, AND THE AI PANEL NO LONGER NEEDS A SWITCH MOBILE CANNOT REACH', () => {
    expect(count(mobileMarkup, 'v-show="mobileMode === \'tree\'" class="col-12"'), 'the tree + notes wrapper').toBe(1);
    expect(count(mobileMarkup, 'v-show="mobileMode === \'assistant\'" class="col-12"'), 'the assistant wrapper').toBe(
      1,
    );
    // WHY THE AI PANEL WAS INVISIBLE, pinned as a shape. On the mobile half `showAssistant` can NEVER become true: it is
    // declared `ref(false)` at `useLayoutPanels.ts:133`, its only writer is `toggleAssistant` at `:177-179`, and that name
    // reaches the screen at exactly one place -- the `lightbulb` q-btn of `BrowseChrome.vue:38-47`, which carries `gt-sm`
    // at `:39` and is hidden below 1024 px (`quasar.css:12120-12127`). The panel therefore needed `mobileMode ===
    // 'assistant'` AND an unreachable flag: `v-show` opened the wrapper and `v-if` refused the panel, while the chip read
    // out `AI` (`nextMobileMode` `:58`, `modeLabelFor` `:75`, pinned at `useLayoutPanels.test.ts:100`). The mobile `v-if`
    // is GONE; the desktop one stands, because on that half the button really is on screen.
    expect(count(mobileMarkup, 'v-if="showAssistant"'), 'the mobile markup reads the flag NOWHERE').toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of 'v-if="showAssistant"' on `mobileTemplate` (1) is
       OUT. Its only match is the component's own comment at `MobileLayout.vue:99` naming what was removed, so it tested
       wording. The behavior half stands on the two neighbours: `count(mobileMarkup, 'v-if="showAssistant"')` answering 0
       (comments stripped -- the mobile markup reads the flag nowhere) and `count(desktopMarkup,
       'v-if="showAssistant"')` answering 1 (the desktop half unchanged). The component's comment stands untouched; 0
       behavior changed. */
    expect(count(desktopMarkup, 'v-if="showAssistant"'), 'and UNCHANGED on the desktop half').toBe(1);
    expect(count(mobileMarkup, 'assistant-panel'), 'the panel itself is rendered, not gated').toBe(1);
    expect(
      count(mobileMarkup, 'showAssistant'),
      'the prop this file still receives is read by nothing in its markup',
    ).toBe(0);
  });

  it('THE ROW ITSELF AND ITS THREE MODES STAND AS THEY WERE: one mobile row, three modes, one visible at a time', () => {
    expect(count(mobileMarkup, 'class="row q-pa-none q-ma-none lt-md"'), 'the root row is unmoved').toBe(1);
    expect(count(mobileMarkup, 'lt-md'), 'the desktop / mobile split is decided nowhere else').toBe(1);
    expect(count(mobileMarkup, 'v-show="mobileMode'), 'the three modes are the three wrappers, unchanged').toBe(3);
    expect(count(mobileMarkup, 'v-show="mobileMode === \'tree\'"')).toBe(1);
    expect(count(mobileMarkup, 'v-show="mobileMode === \'assistant\'"')).toBe(1);
  });

  it('WHAT THIS ACT LEFT ALONE IS PINNED AS A MEASUREMENT AND NOT A CLAIM', () => {
    // The two hardcoded VIEWPORT HEIGHTS are the open item docs/P8-PLAN.md sections 51 and 52 carry as the OWNER'S
    // ruling (his hand, his word); this act named them and did not touch them. The tree wrapper and the assistant
    // wrapper are the same content-sized shape and his word named the editor, so they are named in section 53 and not
    // changed here. Pinned, so "untouched" is a number a later hand can re-take.
    /* RE-POINTED 2026-12-18 (the owner's ordered word, verbatim: "there is no vertical scroller in the assistant
       panel, and the assistant panel is not taking the full width, there is a gap, fix that"): the assistant wrapper
       took a height, and it took the ONE spelling this half already owns -- the editor's, byte for byte -- so that
       spelling answers 2 now and 0 new viewport number was written. WHAT MOVED, all of it from that one attribute: this
       spelling 1 -> 2, `100vh` 2 -> 3, `128px` 2 -> 3, `calc(` 2 -> 3, `height:` 2 -> 3 (no `min-height:` is spelled in
       this half's markup and none was added), and `overflow-y: auto` 2 -> 3, pinned in the row below. WHAT DID NOT MOVE
       is the ruling: these are still hardcoded VIEWPORT heights, still the open item this file's own blocks name as the
       owner's, and this act made them THREE copies instead of two -- wider by one copy, HIS to rule. */
    expect(count(mobileMarkup, 'height: calc(-128px + 100vh)'), 'the sidebar height, one -- UNMOVED 2026-12-18').toBe(
      1,
    );
    expect(
      count(mobileMarkup, 'height: calc(100vh - 128px)'),
      'the editor height, one -- RE-POINTED 2026-12-18, 1 -> 2: the assistant wrapper spells the same string',
    ).toBe(2);
    expect(count(mobileMarkup, '100vh'), 'both heights together -- RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
    expect(count(mobileMarkup, '128px'), 'RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
    expect(count(mobileMarkup, 'calc('), 'RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
    expect(
      count(mobileMarkup, 'height:'),
      'and they are the only two heights this half spells -- RE-POINTED 2026-12-18, 2 -> 3',
    ).toBe(3);
  });

  it('NOTHING ELSE ABOUT THIS SURFACE MOVED: the panels, the editor surface, the classes they carry', () => {
    expect(count(mobileMarkup, '<TreePanel'), 'the tree panel').toBe(1);
    expect(count(mobileMarkup, '<NotesPanel'), 'the notes panel').toBe(1);
    expect(count(mobileMarkup, '<div id="vditorMobile">'), 'the editor surface Vditor mounts into').toBe(1);
    expect(count(mobileMarkup, 'class="q-pa-sm relative"'), 'the editor panel the wrapper holds').toBe(1);
    expect(count(mobileMarkup, 'assistant-panel'), 'the assistant placeholder').toBe(1);
    expect(count(mobileMarkup, 'q-pa-sm scroll'), 'the sidebar panel class list').toBe(1);
    /* RE-POINTED 2026-12-18 (the same ordered word): THREE scroll panels now -- the assistant wrapper joins the tree
       wrapper and the editor in carrying the `overflow-y: auto` beside its height. On this panel it is a fallback bar
       only; the module's own list scroller is the working one, named in the component's own block. */
    expect(count(mobileMarkup, 'overflow-y: auto'), 'both scroll panels -- RE-POINTED 2026-12-18, 2 -> 3').toBe(3);
  });

  it('G50, BOTH MEASUREMENTS PINNED: the same needles answer a RECORD in the comment and a RENDERING in the markup', () => {
    // `templateBlock` counts the fix comment too, because the comment names the needles it explains: `col-12` three
    // times (twice as `quasar.css`'s own `.row > .col-12` and once in the desktop class list it quotes), `col-` seven
    // times (those three plus `col-3` / `col-5` / `col-7` / `col-9`), `lt-md` once, `100vh` twice, `128px` twice,
    // `height:` three times (the two quoted old heights plus the quoted `height: auto`). The markup view above is what
    // the browser is handed; this view is what the file says about itself. Both numbers, or a later reader cannot tell
    // which one a count came from.
    // RE-POINTED 2026-11-09 IN PLACE (docs/P8-PLAN.md section 54): five of these six moved because the two NEW comment
    // blocks (the tree wrapper's and the assistant wrapper's) quote the same needles; `lt-md` did NOT move, because no new
    // comment spells it. `col-12` answers record 5 + markup 3, `col-` those five plus `col-3` / `col-5` / `col-7` /
    // `col-9`, `100vh` / `128px` / `calc(` the two quoted old heights in THREE comments, `height:` those plus the quoted
    // `height: auto`.
    expect(count(mobileTemplate, 'col-12'), 'record 5 + markup 3').toBe(8);
    expect(count(mobileTemplate, 'col-')).toBe(12);
    expect(count(mobileTemplate, 'lt-md')).toBe(2);
    /* RE-POINTED 2026-12-18 (the same ordered word): the record view moved by TWO on three of these rows -- one copy
       added to what the file RENDERS (the new attribute) and one added to what the file SAYS (the new block quotes the
       editor's height to name it). `col-12`, `col-` and `lt-md` answer UNMOVED: the new block spells none of them. */
    expect(count(mobileTemplate, '100vh'), 'RE-POINTED 2026-12-18, 5 -> 7').toBe(7);
    expect(count(mobileTemplate, '128px'), 'RE-POINTED 2026-12-18, 5 -> 7').toBe(7);
    expect(count(mobileTemplate, 'height:'), 'RE-POINTED 2026-12-18, 6 -> 8').toBe(8);
  });

  it('AND THE COMPARISON THAT SHOWS WHY THE DEFECT WAS MOBILE-ONLY: the desktop half was already handed its widths', () => {
    // `DesktopLayout.vue` puts a column class on every panel it owns -- that is why its sidebar and editor answered 315
    // and 944 px in the 2026-11-09 desktop reading (docs/P8-PLAN.md section 51) while the mobile editor answered the
    // width of its own content. Same row mechanism, one half HANDED a width and the half that was not.
    /* RE-POINTED 2026-12-18 (review row 7, the owner's ordered word): the desktop half's editor stopped spelling its
       four column tokens, because they answered 0 pixel beside its `flex: 1 1 0` binding -- the measurement is spelled
       in that file's own dated block. `col-` answers 3 and not 7: the sidebar's `col-3` in its class list and the
       assistant panel's `'col-4' / 'col-5'` pair, none of which this act touched (both panels carry 0 flex binding,
       so Quasar's `flex: 0 0 auto` is exactly what their inline px widths replace). `col-12` answers 0: the desktop
       markup spelled that token ONLY in the editor ternary, and the mobile `col-12` wrappers pinned above are 0
       touched -- they remain the live case this row compares against, which the mobile counts above still answer at
       3 / 8. */
    expect(
      count(desktopMarkup, 'col-'),
      'the sidebar and the assistant half carry one -- RE-POINTED 2026-12-18, 7 -> 3',
    ).toBe(3);
    expect(count(desktopMarkup, 'col-12'), '0 desktop panel spells it now -- RE-POINTED 2026-12-18, 1 -> 0').toBe(0);
    expect(count(desktopMarkup, '100vh'), 'and no desktop panel carries a viewport height any more').toBe(0);
    expect(count(desktopMarkup, 'calc(')).toBe(0);
  });
});
