import { describe, it, expect } from 'vitest';

// Vite `?raw` (the `src/api/client.test.ts` pattern). This component CANNOT be mounted: `vitest.config.ts` runs
// `environment: 'node'` and this project installs no mount harness (no `@vue/test-utils`), which is the honest line
// `BrowseChrome.test.ts` writes about itself and the line `TagPickerBar.vue`'s own header writes about itself. So the claims
// below are SOURCE-SHAPE claims (G50), and they are the claims this component can actually answer: what controls it draws,
// what it is disabled by, what it renders nothing under, and what it holds no state of.
import tagPickerSource from './TagPickerBar.vue?raw';
import chromeSource from './BrowseChrome.vue?raw';
import notesPanelSource from './NotesPanel.vue?raw';
import browseModelSource from '../features/browse/useBrowseModel?raw';
import browseChromeModelSource from '../features/browse/browseChromeModel?raw';

/*
 * P8 LINE 899 STAGE 2 (2026-11-09, the tags, the owner's word "start the job") - THE PICKER ROW, pinned as the SHAPE it is.
 *
 * WHY SHAPE AND NOT BEHAVIOUR. `src/features/tags/useTagPanel.test.ts` drives the asking and `src/stores/tagsStore.test.ts`
 * drives the state; this file's job is the control half, and the control half of a `q-select` row is a set of facts only source
 * text answers. Each pin below is a decision the ruled shape depends on:
 *  - TWO CONTROLS, because they ask two questions (filter by a name this account already has; attach a name it may not have).
 *  - `new-value-mode="add-unique"` on the ATTACH and `use-input` on the ATTACH only: open creation means a typed word becomes a
 *    value without a `@filter` handler, and `add-unique` is the mode that says a duplicate of a stored word is the SAME tag.
 *    Both were measured on the installed `node_modules/quasar/src/components/select/QSelect.js` (quasar 2.35.2) before they
 *    were written - `newValueMode` is a declared prop (:136), Enter on a typed value is `emit('newValue', inputValue, done)`
 *    (:1033) guarded by `newValueModeValid` (:820-822), and `mode` defaults to `props.newValueMode` (:1016).
 *  - NO `@filter` handler on either control, which is the half most likely to be "improved" later. QSelect filters its
 *    `options` itself when no handler is present, and these options are ONE local list of at most 200 names already in the
 *    store. `SearchBar.vue`'s handler exists because ITS options come from a backend search; these do not. THE NEEDLE IS
 *    `@filter=` for the 0 and `@filter` for the measurement beside it, because this component's own header prose mentions
 *    `@filter` FOUR times (gotcha G50: a header that quotes a needle is counted by the needle) while its MARKUP answers ZERO.
 *  - `:disable="selectedNoteId === null"` on the attach: an attach with no picked row is a write with no subject.
 *  - `v-if="tagsScreenEnabled"` on the ROW, once, for the whole tag screen - the switch itself is read in
 *    `../features/tags/useTagPanel.ts` and this file holds no flag read of its own (`flags.test.ts` pins that number).
 *  - NO STATE of its own beyond the two control models, and NO PROP: `BrowseChrome.vue` mounts it with nothing on the tag,
 *    which is what keeps that chrome's own rule (it creates no state and calls no composable) intact and keeps
 *    `ReactiveBrowseChromeModel` at the ten names it already has.
 *
 * HOW THE MARKUP IS CUT, and why the two helpers below are not the same read (the reason this file's first draft answered 3
 * where the honest answer is 1). `templateBlock` is the `<template>` slice, comments INCLUDED - which for this file counts
 * `clearable` THREE times and `v-if="tagsScreenEnabled"` TWICE, because this component's own header paragraph, written inside
 * the template as an HTML comment, spells both. `markupOf` cuts the HTML comments out of that slice and answers 1 and 1, and
 * that is the read every markup pin below uses. Both numbers are named here rather than quietly chosen: a count taken through
 * a file's own prose is not the same measurement as a count taken of what it renders, and G50 is exactly the difference.
 *
 * WHAT THIS FILE CANNOT PROVE, and it is said in this file's own words rather than left to a browser: what the row looks like,
 * what a coloured chip reads like on the day panel, what a disabled select feels like, and what five chips plus a title do on a
 * narrow panel or in the mobile drawer (docs/P8-PLAN.md section 40's open item 3). Only a mounted component answers those, and
 * this project has no harness that mounts one.
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** The `<template>` slice, comments included (the slice `RestoreRefusalDialog.test.ts` cuts). Used only for the counts that
 *  ARE about the prose: the `@filter` measurement below is a whole-file count on purpose, and its number is 4. */
const templateBlock = (source: string): string => {
  const start = source.indexOf('<template>');
  const end = source.lastIndexOf('</template>');

  if (start < 0 || end < start) {
    throw new Error('no <template> block found');
  }

  return source.slice(start, end);
};

/** The `<template>` slice with its HTML comments cut: the MARKUP only. Every markup needle below is counted through this. */
const markupOf = (source: string): string => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

const pickerMarkup = markupOf(tagPickerSource);

describe('src/components/TagPickerBar.vue (P8 line 899 STAGE 2, 2026-11-09) - source shape, G50', () => {
  /* THE TWO HELPERS' OWN NUMBERS, pinned first, because the rest of this file depends on which one a count was taken
     through. The whole-file count of `@filter` (4) and the template-with-comments count of `clearable` (3) are the numbers a
     reader gets from a file that talks about what it does NOT do; the markup counts (0 and 1) are the numbers a screen has. */
  it('the two readings of this file are named, not mixed: 4 `@filter` in the prose, 0 in the markup', () => {
    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of '@filter' (4) is OUT. All four matches
       are comment prose in `TagPickerBar.vue` (`:22`, `:26`, `:28`, `:184`), so the number measured wording. The two
       claims it was written beside are pinned on the markup, where the wording cannot reach them:
       `count(pickerMarkup, '@filter')` answering 0 and `count(pickerMarkup, '@new-value')` answering 1 (see the `it`
       on the `@filter` absence below, which also answers 0 for `@filter=` and `onFilter=`). The component's comments
       stand untouched; 0 behavior changed. */
    expect(count(templateBlock(tagPickerSource), 'clearable')).toBe(3);
    expect(count(pickerMarkup, '@filter')).toBe(0);
    expect(count(pickerMarkup, 'clearable')).toBe(1);
  });

  it('two `q-select` controls on one row: the first FILTERS, the second ATTACHES', () => {
    expect(count(pickerMarkup, '<q-select')).toBe(2);
    // The filter: single-select over the caller's own tags, clearable, and NOT `use-input` - filtering by a name the account
    // does not hold would be a page of nothing.
    /* RE-POINTED 2026-11-09 (P8 TAGS, THE TAG MANAGER ACT, the owner's report "There is nothing to edit a tag, or set the
       colors of tag" then his word "ok implement it"): THE FILTER MODEL STOPPED BEING A COPY. It was a ref initialised from
       the store's own name ONCE, at build time, and nothing moved it when the store moved - so a rename that follows the
       filtered row, or a mark-inactive that clears it, left the control holding a word the store had already left. The
       store's value is drawn directly now: the old model answers 0 here and the one-way binding Quasar is handed answers 1,
       and the write handler below (`@update:model-value` on this control) is the only route back into the store. */
    expect(count(pickerMarkup, 'v-model="pickedFilter"'), 'the model this file no longer holds').toBe(0);
    expect(count(pickerMarkup, ':model-value="filterTag"')).toBe(1);
    expect(count(pickerMarkup, 'clearable')).toBe(1);
    expect(count(pickerMarkup, 'use-input')).toBe(1);
    // The attach: a typed word becomes a value, and it is the ONLY control on this row that accepts typing - the FILTER half
    // is the one that holds `clearable` and no typing at all, and the counts above are what says so.
    expect(count(pickerMarkup, 'v-model="attachName"')).toBe(1);
    expect(count(pickerMarkup, 'use-input')).toBe(1);
    expect(count(pickerMarkup, 'new-value-mode="add-unique"')).toBe(1);
    expect(count(pickerMarkup, '@new-value="onNewAttachName"')).toBe(1);
    // Both controls hand the store a NAME and not an option object (`map-options` + `emit-value`), which is what keeps the
    // filter value the word the backend stored.
    expect(count(pickerMarkup, 'map-options')).toBe(2);
    expect(count(pickerMarkup, 'emit-value')).toBe(2);
    expect(count(pickerMarkup, ':options="tagOptions"')).toBe(2);
  });

  /* THE `@filter` ABSENCE, pinned as the shaped needle this file's own prose would otherwise satisfy. The reason is written in
     the component's header and is worth repeating here because it is the finding `SearchBar.vue` paid for: `@filter` written as
     a template EVENT compiles to a vnode prop Quasar does not look up, while `@new-value` compiles to `onNewValue`, which is
     the camelCase key its `emit` DOES look up. The attach uses the second form; neither control uses the first. */
  it('no `@filter` handler on either control, and the `@new-value` form is the one Quasar answers', () => {
    expect(count(tagPickerSource, '@filter=')).toBe(0);
    expect(count(tagPickerSource, 'onFilter=')).toBe(0);
    expect(count(pickerMarkup, '@filter')).toBe(0);
    expect(count(pickerMarkup, '@new-value')).toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` working session 46, the owner's words verbatim: "Fix the issues !" then "Case: I select a
       note, adding a tag does not work at all !"): the count this row answered was 1, the number it answers now is 2. The
       second is the ATTACH's own route into the write (see the new block below): Quasar's Enter handler takes the
       highlighted-option branch (`node_modules/quasar/src/components/select/QSelect.js:995-1009`) BEFORE the
       `newValueModeValid` branch that emits `newValue` (`:1010-1035`), and this control's options ARE this account's own tags,
       so typing a name the account already has selected the option and never reached `@new-value` at all -- measured live in
       the owner's tab, where his typed word `TEST1` was still standing in a control that was NOT disabled and no write had
       been asked. The filter's handler stands where it was; the attach gained one. */
    expect(count(pickerMarkup, '@update:model-value')).toBe(2);
  });

  /* THE ATTACH'S ONE ROUTE, AND THE ORDER FAULT PINED AS AN ABSENCE, 2026-11-10 (`P8` working session 46). The live measure is
     `C:/msys64/tmp/p8_r1004_read_firefox_state.mjs` + `_expr.mjs` (a DOM and computed-style read of HIS tab: 0 click, 0 key,
     0 `input.*` command, 0 fetch, 0 write, 0 cookie read, his tab neither navigated nor closed) and it answers: attach not
     disabled (`aria-disabled` null, no `disabled` class), `inputValue "TEST1"`, 1 row drawn carrying class `selected`, chips
     COMICS and TEST2, pager `1-1 of 1` -- the word typed, the pick held, and NOTHING written. WHAT THE FIX IS: the model is now
     the single way in, so a word Quasar CREATED (new) and a word Quasar MATCHED to an existing option both land on ONE handler
     that clears the model and asks the write once; and the value Quasar hands to `done` is the typed word, with `add-unique` in
     the MODE slot Quasar reads it from (`:1011-1035`, `mode` defaulting to `props.newValueMode` at `:1016`, the first argument
     going to `add(opt, unique)` at `:578-588`). WHAT IT DOES NOT ADD: no request, no address, no prop, no dictionary row in any
     of the nine locales, no second owner of the write. */
  it('the attach hands Quasar the typed VALUE in the value slot and routes every model change through one handler', () => {
    // The mis-call, pinned as a number that must stay 0. THE SEMICOLON IS PART OF THE NEEDLE on purpose (gotcha G50): the
    // component's own new comment names the fault it corrects and spells `done('add-unique')` without one, and a needle
    // without the semicolon would count the sentence that confesses the bug as if it were the bug.
    expect(count(tagPickerSource, "done('add-unique');"), 'a mode in the value slot').toBe(0);
    expect(count(tagPickerSource, ", 'add-unique');")).toBe(1);
    expect(count(tagPickerSource, 'tagPanel.attachToSelectedNote('), 'the one route to the write').toBe(1);
    expect(count(pickerMarkup, '@update:model-value="onAttachModel"')).toBe(1);
    expect(count(pickerMarkup, '@new-value="onNewAttachName"')).toBe(1);
  });

  it('the attach is DISABLED until the notes table is picking a row, and its hint says why', () => {
    expect(count(pickerMarkup, ':disable="selectedNoteId === null"')).toBe(1);
    // The SAME row of the dictionary the pick-less attach prints (`useTagPanel.test.ts` pins that half): the hint beside the
    // disabled control and the sentence a refused attach says are one wording, so the screen cannot say two things about one
    // missing pick.
    expect(count(pickerMarkup, "msg('tags.attach.noSelection.copy')")).toBe(1);
  });

  it('the whole row renders under ONE flag read, and this file reads no flag itself', () => {
    expect(count(pickerMarkup, 'v-if="tagsScreenEnabled"')).toBe(1);
    expect(count(tagPickerSource, 'featureEnabled')).toBe(0);
    expect(count(tagPickerSource, 'import.meta.env')).toBe(0);
  });

  /* NO STATE OF ITS OWN, measured as the two control models plus the absence of everything else. `ref<string | null>(...)` is
     the spelling prettier keeps and the spelling TypeScript needs here, so the needle is `ref<`: a bare `ref(` answers 0 in
     this file at all, and that 0 is named so a later hand re-measures instead of inheriting a number that would pass for the
     wrong reason. */
  it('it holds two control models and nothing else: no reactive, no computed, no store of its own', () => {
    /* RE-POINTED 2026-11-09 (P8 TAGS, THE TAG MANAGER ACT): 2 became 1, for the reason the row above re-points - one of the
       two typed refs this file held was a COPY of a store name, and the copy is gone. THE TITLE OF THIS ROW STILL SAYS TWO
       and it is left as written (`docs/P8-PLAN.md` section 53's own precedent for a superseded title): what the row now
       measures is ONE typed model, the attach's, because the filter's value has an owner and is drawn from it. The derived
       value count still answers 0 -- no local derived value was added to replace the ref; the store's own is handed through
       the panel. */
    expect(count(tagPickerSource, 'ref<')).toBe(1);
    expect(count(tagPickerSource, 'ref(')).toBe(0);
    expect(count(tagPickerSource, 'reactive(')).toBe(0);
    expect(count(tagPickerSource, 'computed(')).toBe(0);
    expect(count(tagPickerSource, 'defineStore')).toBe(0);
    expect(count(tagPickerSource, 'watch(')).toBe(0);
    // Both control values are written back to the store owners, never kept here: the filter's home is `tagsStore.filterTag`,
    // and the attach's model is cleared after every pick because it is an ACTION and not a state.
    expect(count(tagPickerSource, 'tagPanel.setFilter(')).toBe(1);
    expect(count(tagPickerSource, 'attachName.value = null')).toBe(2);
  });

  /* NO PROP, and the chrome that mounts it hands it nothing. This is the half that keeps `BrowseChrome`'s own rule standing:
     that chrome still creates no state, calls no composable and gained no name for the tag row. THE SHAPED NEEDLE
     `<TagPickerBar :` and not `<TagPickerBar `: the mount tag this pin is about, `<TagPickerBar />`, IS a `<TagPickerBar `
     followed by a space, so the shorter needle counts the very thing it claims is absent - a 1 that would have failed for the
     wrong reason, which is why the needle names the shape a prop would take. */
  it('it takes no prop, and `BrowseChrome.vue` mounts it with an empty tag', () => {
    expect(count(tagPickerSource, 'props:')).toBe(0);
    expect(count(chromeSource, '<TagPickerBar />')).toBe(1);
    expect(count(chromeSource, '<TagPickerBar :')).toBe(0);
    // The chrome's SURFACE type gained nothing for the tag row: the ten names of `browseChromeModel.ts` are still the ten that
    // file spells, and the chrome itself reaches no tag name.
    expect(count(browseChromeModelSource, 'TagPickerBar')).toBe(0);
    expect(count(chromeSource, 'tagsStore')).toBe(0);
    expect(count(chromeSource, 'useTagPanel(')).toBe(0);
  });

  /* THE DECORATION THIS ACT REMOVED, pinned as an absence so it does not come back. The line was a `void` statement that read
     the browse model composable for no name, with its import behind it; the component's own comment names the removal in prose
     without spelling either needle (G50), which is what makes the two 0s below honest rather than self-referential. THE BARE
     NAME answers 1 in this file - the comment that explains the removal - and that 1 is pinned as the measurement it is. */
  it('the dead browse-model import and the `void` statement that kept it alive are both gone', () => {
    expect(count(tagPickerSource, 'import { useBrowseModel }')).toBe(0);
    expect(count(tagPickerSource, "from '../features/browse/useBrowseModel'")).toBe(0);
    expect(count(tagPickerSource, 'void useBrowseModel')).toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of 'useBrowseModel' (1) is OUT. Its only
       match is the header comment at `TagPickerBar.vue:279` that says the word is spelled nowhere else, so the
       assertion tested wording. The removal it records is pinned by the three lines above it -- the import, the
       `from '../features/browse/useBrowseModel'` clause and `void useBrowseModel`, each answering 0. The comment
       stands untouched; 0 behavior changed. */
    // And the module it imported stands unchanged by this act: the browse model gained no tag name.
    expect(count(browseModelSource, 'Tag')).toBe(0);
  });

  it("the empty-list slot is the picker's own honest answer, asked once (a tag screen with no tag yet says so)", () => {
    expect(count(pickerMarkup, 'v-slot:no-option')).toBe(1);
    expect(count(pickerMarkup, "msg('tags.picker.noOptions.copy')")).toBe(1);
    // The two control labels, and only the four rows this component asks.
    expect(count(pickerMarkup, "msg('tags.picker.placeholder.copy')")).toBe(1);
    expect(count(pickerMarkup, "msg('tags.attach.placeholder.copy')")).toBe(1);
    /* RE-POINTED 2026-11-09 (P8 TAGS, THE TAG MANAGER ACT): 4 became 6. The manager's button asks ONE dictionary row TWICE --
       once as its accessible name and once as its tooltip -- because an icon alone says nothing in any of the nine locales.
       No other ask joined this file, and the row the dialog's Close button asks is asked by the dialog and not here:
       `./TagManageDialog.test.ts` pins that one. */
    expect(count(tagPickerSource, "msg('")).toBe(6);
  });

  /* THE CHIP SIDE OF THE SAME RULING, read from the file that draws the chips: a chip joins the cell that already exists, the
     colour is handed to CSS as two custom properties, and the ONE tag write the notes table can make is the detach a `closable`
     chip answers. This project has no `NotesPanel.test.ts`; these are the halves of that panel's tag shape that CAN be pinned
     as text, and they are pinned here because the picker and the chip are one ruling. THE NEEDLES ARE CALL-SHAPED for the same
     reason as above: `NotesPanel.vue`'s new comment block spells `tagsScreenEnabled`, `detachFromNote`, `useTagPanel` and
     `chipsFor` in prose (measured whole-file: 4 / 6 / 6 / 4), and its scoped markup answers none of them - the chip reads them
     through the `setup` return list. */
  it("and the chips join the notes table's EXISTING title cell, painted through CSS custom properties", () => {
    const panelMarkup = markupOf(notesPanelSource);

    expect(count(panelMarkup, 'v-slot:body-cell-title')).toBe(1);
    // ONE cell slot, unchanged: no column joined `noteColumns`, which is what keeps `useBrowseModel.test.ts`'s four-column
    // pins and `../stores/notesStore.test.ts`'s table-shape rows standing.
    expect(count(browseModelSource, 'tag')).toBe(0);
    expect(count(panelMarkup, '<q-chip')).toBe(1);
    expect(count(panelMarkup, 'class="tag-chip q-ml-xs vertical-middle"')).toBe(1);
    expect(count(panelMarkup, ':style="chipColourVars(chip)"')).toBe(1);
    // RE-POINTED 2026-11-10 (`P8` STAGE F, the owner's word, verbatim: "2. ok do it"; docs/P8-PLAN.md section 72 finding 1,
    // landed by section 73). THE TWO STRINGS THESE PINS COUNTED WERE NEVER THIS FRAMEWORK'S CHIP API: the pinned Quasar
    // 2.35.2 declares `removable` and emits `remove`, `closable` / `hide` are not among them, and `q-chip__close` occurs 0
    // times in the installed package -- so the x those two counts implied was never drawn and no press could reach the
    // detach. THE OLD PAIR IS NAMED HERE INSTEAD OF DELETED: `@hide="onChipHide(props.row.id, chip)"` counted 1 and
    // `closable` counted 1. What is counted now is the control the framework actually renders, plus the ABSENCE of the two
    // strings that never worked -- a shape pin cannot prove a control paints (G50, no mount harness), and the live
    // appearance of the glyph is a separate browser read named in docs/P8-PLAN.md section 73.
    expect(count(panelMarkup, '@remove="onChipRemove(props.row.id, chip)"')).toBe(1);
    expect(count(panelMarkup, 'removable')).toBe(1);
    expect(count(panelMarkup, 'closable')).toBe(0);
    expect(count(panelMarkup, '@hide')).toBe(0);
    expect(count(notesPanelSource, 'onChipRemove')).toBe(4);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of 'onChipHide' (1) is OUT. Its only match
       is the comment at `NotesPanel.vue:359` that records the rename, so it tested wording. The behavior half stands
       on the pins above it in this `it`: `count(panelMarkup, '@hide')` 0, `count(panelMarkup, 'closable')` 0,
       `count(panelMarkup, '@remove="onChipRemove(props.row.id, chip)")` 1 and `count(notesPanelSource,
       'onChipRemove')` 4. The comment stands untouched; 0 behavior changed. */
    // The two faces leave this file as the inline custom properties `src/style.css` reads - and this file names NEITHER face,
    // which is the ruling: JS does not ask which mode the screen is in.
    expect(count(notesPanelSource, "{ '--tag-day': chip.colorDay, '--tag-night': chip.colorNight }")).toBe(1);
    expect(count(notesPanelSource, 'body--dark')).toBe(0);
    // The store read and the composable call, each spelled once, in the script.
    expect(count(notesPanelSource, 'storeToRefs(tagsStore)')).toBe(1);
    expect(count(notesPanelSource, 'useTagPanel({ tagsStore, notesStore })')).toBe(1);
    expect(count(notesPanelSource, 'chipsFor.value(noteId)')).toBe(1);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63, the owner's word "Follow
       recommendation" on this hand's named shape): the THREE-argument call this needle pinned is GONE and the FOUR-argument
       one stands, because the chip now hands the number it was drawn with - `TagNoteLink.revision`, the LINK's own counter out
       of `GET /tags/ofNotes` - to `useTagPanel.ts`'s guarded detach. The old spelling is pinned ABSENT rather than dropped,
       which is the point of the row: a chip that stopped naming its counter would quietly be an unguarded write again, and the
       only thing between this table and a 409 is the number travelling with the chip. The comment measurement the prose above
       this row quotes for `detachFromNote` in `NotesPanel.vue` ("measured whole-file: ... 6 ...") now answers 7: the act added
       one naming sentence to that file's own comment block, and no needle below reads that number. */
    expect(count(notesPanelSource, 'detachFromNote(noteId, chip.tagId, chip.name)')).toBe(0);
    expect(count(notesPanelSource, 'detachFromNote(noteId, chip.tagId, chip.name, chip.revision)')).toBe(1);
    // The chip asks for NO dictionary row: a tag name is user data, so this file's dictionary count is the five rows it had
    // before tags existed - the number `src/i18n/messages.test.ts` pins for this file and did not move.
    expect(count(notesPanelSource, "msg('")).toBe(5);
  });

  it("THE ROW'S GUTTER IS THE COLUMN-ONLY CLASS -- the vertical gap the owner ordered reduced, pinned as a class shape", () => {
    /* RE-POINTED 2026-11-09 (P8 TAGS, THE LAYOUT ACTS) on the owner's word, verbatim: "Reduce the gap between the search
       bar and the tag part vertically". MEASURED FIRST, in his Firefox (BiDi door, this hand's own tab, geometry only,
       innerWidth 1280): the search control's box ends at y 93 and this row's two controls began at y 109 -- A 16 px VERTICAL
       GAP, of which 8 px is this row's own top margin and 8 px was the top padding the both-axes gutter class added to
       every child (`quasar.css:9934-9943` pairs `q-col-gutter-sm` with `q-col-gutter-y-sm` for `padding-top: 8px`). The row
       measured 48 tall while both of its controls measured 40. THE CLASS IS NOW THE COLUMN-ONLY ONE, so the row measures 40
       like the toolbar row and the search row above it and the gap is 8 px -- the rhythm those two rows already keep. WHAT
       THIS FILE CAN PROVE IS THE CLASS; the numbers above were proved in the browser and stand in docs/P8-PLAN.md section
       51, because this file has no harness that mounts a component. */
    expect(count(pickerMarkup, 'class="row items-center q-col-gutter-x-sm q-mt-sm"')).toBe(1);
    // The both-axes class renders NOTHING here -- that padding is exactly what this act removed.
    expect(count(pickerMarkup, 'q-col-gutter-sm'), 'the both-axes gutter, in the markup').toBe(0);
    // It survives ONCE, in the comment that records the change and names the sentence it corrects: a record and not a
    // rendering, pinned so a later hand reads the reason instead of rediscovering it.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of 'q-col-gutter-sm' (1) is OUT. Its only
       match is the header comment at `TagPickerBar.vue:61` recording the change, so it tested wording. The behavior
       half stands on the two neighbours: `count(pickerMarkup, 'q-col-gutter-sm')` answering 0 (comments stripped) and
       `count(pickerMarkup, 'class="row items-center q-col-gutter-x-sm q-mt-sm"')` answering 1. The header comment
       stands untouched; 0 behavior changed. */
    // The row keeps its own top margin: that is the 8 px that remains, and it is the spacing every other row of this chrome uses.
    expect(count(pickerMarkup, 'q-mt-sm')).toBe(1);
  });

  /* THE THIRD CONTROL AND THE DIALOG IT OPENS, 2026-11-09 (`P8` working session 35, the owner's report "There is nothing to
     edit a tag, or set the colors of tag" and his word on this hand's proposal, verbatim "ok implement it"). The claim this
     block exists to keep is a SHAPE claim, which is the only claim this project can answer (no mount harness): the door is
     ONE button, it opens exactly ONE dialog, that dialog is mounted INSIDE the flag and OUTSIDE the flex row, and it is
     mounted with nothing on its tag -- so the boolean that opens it has one owner, in `../stores/tagsStore.ts`, and this row
     is not a second one. The glyph is pinned because a glyph the font cannot draw is a blank square: `tune` is spelled by
     the installed icon set itself (`node_modules/quasar/icon-set/material-icons.js:22`, `tune: 'tune'`), the same measurement
     rule `../features/ui/menuGroups.ts` follows for the menu glyphs. */
  it("THE MANAGER'S DOOR: one `col-auto` button in the row, one dialog mounted outside the row, and nothing on its tag", () => {
    expect(count(pickerMarkup, '<q-btn')).toBe(1);
    expect(count(pickerMarkup, 'icon="tune"')).toBe(1);
    expect(count(pickerMarkup, '@click="openTagManager"')).toBe(1);
    expect(count(pickerMarkup, 'col-auto')).toBe(1);
    expect(count(pickerMarkup, "msg('tags.manage.open.copy')")).toBe(2);

    // The mount: exactly one, inside the flag's block, and it hands the dialog no prop and no handler -- the dialog reads the
    // one open boolean through `useTagPanel`, exactly as this row does.
    expect(count(pickerMarkup, '<TagManageDialog />')).toBe(1);
    expect(count(pickerMarkup, '<TagManageDialog :'), 'a dialog handed a prop').toBe(0);

    // Imported and registered once here, and mounted nowhere else under `src`: one mount per dialog, which is the measured
    // reason `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` give for living outside the two layout halves.
    expect(count(tagPickerSource, "import TagManageDialog from './TagManageDialog.vue'")).toBe(1);
    expect(count(tagPickerSource, 'components: { TagManageDialog }')).toBe(1);

    // This row opens the dialog and never writes its boolean: the only writer of that flag is `useTagPanel.ts`, and the only
    // holder is `tagsStore.ts`. Pinned as absences in the two files that could have taken a copy.
    expect(count(tagPickerSource, 'setManageOpen')).toBe(0);
    expect(count(tagPickerSource, 'manageOpen')).toBe(0);
    expect(count(tagPickerSource, 'featureEnabled')).toBe(0);
  });
});
