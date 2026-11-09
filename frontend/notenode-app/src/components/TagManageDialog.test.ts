import { describe, it, expect } from 'vitest';

// Vite `?raw` (the `src/api/client.test.ts` pattern). `TagManageDialog.vue` CANNOT be mounted: `vitest.config.ts` runs
// `environment: 'node'` and this project installs no mount harness (no `@vue/test-utils`) - the honest line
// `TagPickerBar.test.ts`, `BrowseChrome.test.ts`, `RestoreRefusalDialog.test.ts` and `PropertiesDialog.test.ts` each write
// about themselves. So every claim below is a SOURCE-SHAPE claim (G50), and it is the claim this component can answer: what
// it draws, what it reads, what it never asks, and where the one boolean that opens it lives.
import tagManageSource from './TagManageDialog.vue?raw';
import tagPickerSource from './TagPickerBar.vue?raw';
import browseViewSource from '../views/BrowseView.vue?raw';
import browseChromeSource from './BrowseChrome.vue?raw';
import tagPanelSource from '../features/tags/useTagPanel?raw';
import tagsStoreSource from '../stores/tagsStore?raw';

/*
 * P8 line 899 (2026-11-09, `P8` working session 35): THE TAG MANAGER - the one surface that renames a tag, chooses its
 * day/night pair from the eight, and marks it inactive. It exists because the owner reported, verbatim, "There is nothing
 * to edit a tag, or set the colors of tag", and it was built on his word on this hand's proposal, verbatim "ok implement
 * it". The three addresses it reaches (`PATCH /tags/{tagId}/name`, `PATCH /tags/{tagId}/colour`, `DELETE /tags/{id}`) were
 * built, tested and gated at `9674fac` and carried no control until this file.
 *
 * THE FOUR CLAIMS THIS FILE EXISTS TO KEEP.
 *  1. IT ISSUES NOTHING ITSELF. It reaches every write through `../features/tags/useTagPanel.ts` and no other route: no
 *     request module, no URL, no axios, no `fetch`. Pinned as absences, because "it goes through the panel" is otherwise a
 *     sentence and not a measurement.
 *  2. THE OPEN BOOLEAN HAS ONE OWNER. `../stores/tagsStore.ts` holds it, `../features/tags/useTagPanel.ts` is the only
 *     writer, and this file reads it and asks for the close - which is the rule `PropertiesDialog.vue` writes at length
 *     about its own visibility: a store boolean beside a component boolean is two names for one fact.
 *  3. IT IS MOUNTED ONCE. `BrowseView.vue` mounts `BrowseChrome` ONCE and `DesktopLayout` AND `MobileLayout`, each of which
 *     mounts its own tree panel and notes panel, while Quasar teleports a dialog beside `body` where a hidden ancestor
 *     cannot hide it (`quasar/src/composables/private.use-portal/use-portal.js:129,197`, the finding
 *     `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` record). This dialog's host is the chrome, so one click answers
 *     one dialog - and that is pinned from the mount sites rather than asserted.
 *  4. A COLOUR IS OFFERED AS A SWATCH AND NOT AS A WORD. `docs/P8-PLAN.md` section 40's ruling, honoured exactly: the eight
 *     pairs are drawn from `../features/tags/tagColourPairs.ts` and each swatch's accessible name is the pair's two stored
 *     spellings, which are data the backend wrote. The ninth control is the ABSENCE of a pair, and it does carry a word.
 *
 * WHAT THIS FILE CANNOT PROVE, said in its own words: what a split swatch looks like, whether these eight pairs READ on the
 * day panel and on the night one, whether a rename and its filter-follow feel right to a person, and what the dialog does
 * at a narrow width inside the mobile drawer (docs/P8-PLAN.md section 40's open item 3, still unmeasured at a real width).
 * Only a mounted component answers those and this project has no harness that mounts one.
 *
 * HOW THE MARKUP IS CUT, and why the two numbers under some needles differ (the same G50 split `TagPickerBar.test.ts`
 * spells out): `templateBlock` is the `<template>` slice with comments KEPT, and this component's own template comment
 * spells `v-close-popup` once, which is why that needle answers 2 across the file and 1 in the markup. `markupOf` cuts the
 * comments out of that slice, and every markup pin below uses it.
 */

const count = (source: string, needle: string): number => source.split(needle).length - 1;

const templateBlock = (source: string): string => {
  const start = source.indexOf('<template>');
  const end = source.lastIndexOf('</template>');

  if (start < 0 || end < start) {
    throw new Error('no <template> block found');
  }

  return source.slice(start, end);
};

const markupOf = (source: string): string => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

describe('src/components/TagManageDialog.vue (P8 line 899, 2026-11-09, the tag manager)', () => {
  const markup = markupOf(tagManageSource);

  it('ONE Quasar dialog, on the store-owned boolean and not on a boolean of its own', () => {
    expect(count(markup, '<q-dialog')).toBe(1);
    // One-way in, one answer out: the component is handed the value and reports the close, and Quasar's own ways of closing
    // (Escape, the backdrop, `v-close-popup`) all land on the same writer.
    expect(count(markup, ':model-value="open"')).toBe(1);
    expect(count(markup, '@update:model-value="onVisibility"')).toBe(1);
    expect(count(markup, 'v-model="open"'), 'a local copy of the flag').toBe(0);
    expect(count(tagManageSource, 'ref<boolean')).toBe(0);
    // The close goes through the panel, which is the only writer of the store's field.
    expect(count(tagManageSource, 'tagPanel.closeTagManager')).toBe(1);
    expect(count(tagManageSource, 'setManageOpen')).toBe(0);
    // `manageOpen` answers ONCE across the whole file and it is the header paragraph naming who owns the flag - a record,
    // not a read. The markup answers 0, and both numbers are named here rather than one of them chosen.
    expect(count(tagManageSource, 'manageOpen')).toBe(1);
    expect(count(markup, 'manageOpen')).toBe(0);
  });

  it("the card is this app's OWN dialog shape, and Close is the row six other dialogs already ask", () => {
    // `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` spell the same card size; this file reuses their frame rather
    // than inventing a fourth dialog shape.
    expect(count(markup, '<q-card style="width: 600px; max-width: 95vw"')).toBe(1);
    expect(count(markup, '<q-card-actions align="right"')).toBe(1);
    expect(count(markup, "msg('common.button.close.label')")).toBe(1);
    // The two readings of the directive, named as two measurements (G50): once in what this component renders, once in the
    // file's prose about it.
    expect(count(markup, 'v-close-popup')).toBe(1);
    expect(count(templateBlock(tagManageSource), 'v-close-popup')).toBe(1);
    expect(count(tagManageSource, 'v-close-popup')).toBe(2);
  });

  it('an empty tag list says so, and a full one draws ONE block per tag of the caller', () => {
    expect(count(markup, 'v-if="tags.length === 0"')).toBe(1);
    expect(count(markup, "msg('tags.manage.empty.copy')")).toBe(1);
    expect(count(markup, 'v-for="tag in tags"')).toBe(1);
    expect(count(markup, ':key="tag.id"')).toBe(1);
    // The list is the picker's own list -- `tagsStore.tags`, the page `GET /tags` already answered -- and not a second read.
    expect(count(tagManageSource, 'storeToRefs(tagsStore)')).toBe(1);
    expect(count(markup, 'v-for="tag in tagsStore.tags"'), 'a second copy of the list').toBe(0);
  });

  it('the rename is an input seeded FROM the row and a button that is blocked when nothing changed', () => {
    expect(count(markup, '<q-input')).toBe(1);
    expect(count(markup, ':model-value="draftFor(tag)"')).toBe(1);
    expect(count(markup, '@update:model-value="onDraft(tag, $event)"')).toBe(1);
    expect(count(markup, ':disable="renameIsBlocked(tag)"')).toBe(1);
    expect(count(markup, "msg('tags.manage.rename.copy')")).toBe(1);
    expect(count(markup, "msg('tags.manage.newName.copy')")).toBe(2);
    // The drafts are the only state this file holds, they are keyed by tag id, and a row nobody typed on has no entry at
    // all -- the stored word is what the input shows (`noUncheckedIndexedAccess` is why `draftFor` is a function and not an
    // index read).
    expect(count(tagManageSource, 'ref<Record<string, string>>')).toBe(1);
    expect(count(tagManageSource, 'drafts.value[tag.id]')).toBe(2);
  });

  it('THE COLOUR HALF: the eight swatches drawn from the one list, plus the control that is the ABSENCE of a pair', () => {
    expect(count(markup, 'v-for="pair in TAG_COLOUR_PAIRS"')).toBe(1);
    expect(count(markup, ':key="pair.day"')).toBe(1);
    expect(count(markup, ':style="swatchOf(pair)"')).toBe(1);
    // Both faces on one swatch, inline, so the control shows the pair as the row stores it and adds no stylesheet rule.
    expect(count(tagManageSource, 'linear-gradient')).toBe(1);
    expect(count(markup, ':outline="wears(tag, pair)"')).toBe(1);
    // The ninth control is not a ninth colour.
    expect(count(markup, ':outline="wearsNoPair(tag)"')).toBe(1);
    expect(count(markup, "msg('tags.manage.colourNone.copy')")).toBe(1);
    expect(count(markup, "msg('tags.manage.colour.copy')")).toBe(1);
    // A swatch carries its two spellings as its accessible name and no translated word - section 40's "a swatch carries no
    // word", pinned as the two `aria-label` sites this file actually renders (the rename input is the other one).
    expect(count(markup, ':aria-label="pair.day + \' / \' + pair.night"')).toBe(1);
    expect(count(markup, 'aria-label')).toBe(2);
  });

  it("the preview chip wears the SAME two custom properties the notes table's chips wear, so one pair of CSS rules paints both", () => {
    expect(count(markup, '<q-chip')).toBe(1);
    expect(count(markup, 'class="tag-chip"')).toBe(1);
    expect(count(markup, ':style="facesOf(tag)"')).toBe(1);
    // This file adds NO rule to any stylesheet and names NO dark-mode class: the two `body`-keyed rules of
    // `src/style.css` already exist for the chips, and JS never asks which surface the screen is on.
    expect(count(tagManageSource, 'body--dark')).toBe(0);
    expect(count(markup, 'style="')).toBe(4);
  });

  it('mark-inactive is the only tag removal this surface offers, and there is NO bring-back control', () => {
    expect(count(markup, "msg('tags.manage.markInactive.copy')")).toBe(1);
    expect(count(tagManageSource, 'tagPanel.markTagInactive(')).toBe(1);
    // The bring-back is typing the same word into the attach again - `TagService` answers the revived row and
    // `applyTagWrite` puts it back. A second route to the same write is the shape this app's rulings keep declining.
    expect(count(markup, 'restore'), 'a restore control, in what this file renders').toBe(0);
    // The word survives ONCE, in this file's own header paragraph explaining why there is no restore control -- a record
    // and not a rendering, pinned so the absence is read as a decision (G50, and the same rule `TagPickerBar.test.ts` uses
    // for the decoration it removed).
    expect(count(tagManageSource, 'restore'), 'the word, in the header prose only').toBe(1);
    expect(count(tagManageSource, 'reactivate')).toBe(0);
    // And the eight rows this surface asks are eight, with no ninth row hiding in the group.
    expect(count(markup, "msg('tags.manage")).toBe(8);
  });

  it('IT ISSUES NOTHING ITSELF: no request module, no URL, no axios, no fetch, no flag read, no store write of its own', () => {
    expect(count(tagManageSource, 'TagService.')).toBe(0);
    expect(count(tagManageSource, 'apiClient')).toBe(0);
    expect(count(tagManageSource, 'axios')).toBe(0);
    expect(count(tagManageSource, 'fetch(')).toBe(0);
    expect(count(tagManageSource, '/api')).toBe(0);
    expect(count(tagManageSource, 'featureEnabled')).toBe(0);
    expect(count(tagManageSource, 'import.meta.env')).toBe(0);
    expect(count(tagManageSource, 'defineStore')).toBe(0);
    expect(count(tagManageSource, 'watch(')).toBe(0);
    // And every write it does make goes through the panel, one call each.
    expect(count(tagManageSource, 'useTagPanel({ tagsStore, notesStore })')).toBe(1);
    expect(count(tagManageSource, 'tagPanel.renameTag(')).toBe(1);
    expect(count(tagManageSource, 'tagPanel.recolourTag(')).toBe(1);
    expect(count(tagManageSource, 'tagPanel.markTagInactive(')).toBe(1);
  });

  it('MOUNTED ONCE, which is the measured reason it sits in the chrome and not in a panel', () => {
    // `BrowseView.vue`: one chrome, two layout halves, and no dialog of this act mounted there.
    expect(count(browseViewSource, '<BrowseChrome')).toBe(1);
    expect(count(browseViewSource, '<DesktopLayout')).toBe(1);
    expect(count(browseViewSource, '<MobileLayout')).toBe(1);
    expect(count(browseViewSource, 'TagManageDialog'), 'a second mount site').toBe(0);
    // The host: the picker row, mounted by the chrome with nothing on its tag.
    expect(count(browseChromeSource, '<TagPickerBar />')).toBe(1);
    expect(count(tagPickerSource, '<TagManageDialog />')).toBe(1);
    // Inside the flag's block and OUTSIDE the flex row: OFF renders no dialog it could open, and a portal anchor is not a
    // fourth child of a row whose gutter pads every child.
    expect(count(tagPickerSource, '<template v-if="tagsScreenEnabled">')).toBe(1);
  });

  it('the boolean has ONE holder and ONE writer, pinned from the two files that could each have taken a copy', () => {
    expect(count(tagsStoreSource, 'manageOpen')).toBe(3);
    expect(count(tagsStoreSource, 'setManageOpen')).toBe(1);
    expect(count(tagPanelSource, 'setManageOpen(')).toBe(2);
    expect(count(tagPanelSource, 'tagsStore.manageOpen')).toBe(1);
  });
});
