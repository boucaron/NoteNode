import { describe, it, expect } from 'vitest';

// Vite `?raw` (the `src/api/client.test.ts` pattern). `TagManageDialog.vue` CANNOT be mounted: `vitest.config.ts` runs
// `environment: 'node'` and this project installs no mount harness (no `@vue/test-utils`). So every claim below is a
// SOURCE-SHAPE claim (G50): what this component draws, what it reads, what it never asks, and where the one boolean that
// opens it lives.
import tagManageSource from './TagManageDialog.vue?raw';
import tagPickerSource from './TagPickerBar.vue?raw';
import browseViewSource from '../views/BrowseView.vue?raw';
import browseChromeSource from './BrowseChrome.vue?raw';
import tagPanelSource from '../features/tags/useTagPanel?raw';
import tagsStoreSource from '../stores/tagsStore?raw';

/*
 * THE TAG MANAGER, P8 line 899, 9 Nov: the one surface that renames a tag, picks its day/night pair from the eight and
 * marks it inactive. Built on the owner's report ("There is nothing to edit a tag, or set the colors of tag") and his
 * "ok implement it". Its three addresses (`PATCH /tags/{tagId}/name`, `PATCH /tags/{tagId}/colour`,
 * `DELETE /tags/{id}`) existed since P8 stage 2 with no control on any screen until this file.
 *
 * THE FOUR CLAIMS THIS FILE KEEPS.
 *  1. IT ISSUES NOTHING ITSELF: every write goes through `../features/tags/useTagPanel.ts` and no other route (no request
 *     module, no URL, no axios, no `fetch`) - pinned as absences, since "through the panel" is otherwise a sentence.
 *  2. THE OPEN BOOLEAN HAS ONE OWNER: `../stores/tagsStore.ts` holds it, `useTagPanel.ts` is the only writer, this file
 *     reads it and asks for the close - a store boolean beside a component boolean is two names for one fact (the rule
 *     `PropertiesDialog.vue` states for its own visibility).
 *  3. IT IS MOUNTED ONCE: `BrowseView.vue` mounts `BrowseChrome` once plus both layout halves, each with its own tree
 *     and notes panel, and Quasar teleports a dialog beside `body` where a hidden ancestor cannot hide it
 *     (`use-portal.js:129,197`, the finding `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` record). The chrome is
 *     the host, so one click answers one dialog - pinned from the mount sites, not asserted.
 *  4. A COLOUR IS A SWATCH, NOT A WORD (P8 section 40): the eight pairs come from `../features/tags/tagColourPairs.ts`
 *     and a swatch's accessible name is its pair's two stored spellings - data the backend wrote, not a translation.
 *     The ninth control is the ABSENCE of a pair, and it does carry a word.
 *
 * NOT PROVABLE HERE: what a split swatch looks like, whether the eight pairs READ on the day panel and the night one,
 * whether a rename and its filter-follow feel right, and what the dialog does at a narrow width in the mobile drawer
 * (P8 section 40's open item 3). Only a mounted component answers those and this project mounts nothing.
 *
 * HOW THE MARKUP IS CUT (the G50 split `TagPickerBar.test.ts` spells out): `templateBlock` keeps the `<template>`
 * comments - this component's own template comment spells `v-close-popup` once, so that needle answers 2 across the
 * file and 1 in the markup. `markupOf` cuts them out, and every markup pin below uses it.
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
    /* 18 Dec (review row 6, the prose-pin sweep): the whole-file count of 'manageOpen' (1) is OUT - its only match is
       this component's header paragraph naming who owns the flag, so it measured wording. The behavior pins stand: the
       line below (`manageOpen` 0 in the markup) beside `setManageOpen` 0 and `tagPanel.closeTagManager` 1, which name the
       single writer. The header paragraph stands untouched; 0 behavior changed. */
    expect(count(markup, 'manageOpen')).toBe(0);
  });

  it("the card is this app's OWN dialog shape, and Close is the row six other dialogs already ask", () => {
    // `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` spell the same card size; this file reuses their frame rather
    // than inventing a fourth dialog shape.
    expect(count(markup, '<q-card style="width: 600px; max-width: 95vw"')).toBe(1);
    expect(count(markup, '<q-card-actions align="right"')).toBe(1);
    expect(count(markup, "msg('common.button.close.label')")).toBe(1);
    // Both readings of the directive named rather than chosen between (G50): 1 rendered, 1 in the template's own comment,
    // 2 across the file.
    expect(count(markup, 'v-close-popup')).toBe(1);
    expect(count(templateBlock(tagManageSource), 'v-close-popup')).toBe(1);
    expect(count(tagManageSource, 'v-close-popup')).toBe(2);
  });

  it('an empty tag list says so, and a full one draws ONE block per tag of the caller', () => {
    expect(count(markup, 'v-if="tags.length === 0"')).toBe(1);
    expect(count(markup, "msg('tags.manage.empty.copy')")).toBe(1);
    expect(count(markup, 'v-for="tag in tags"')).toBe(1);
    /* RE-POINTED 10 Nov (P8 STAGE C, P8 section 63; the owner: "I want to see only the active tags and have a checkbox to
       hide/show the 'deleted' ones"): 1 -> 2. The second block is the MARKED list - a SECOND list from a SECOND address
       (`GET /tags/inactive`), not the first one with a predicate on it: `findActiveTagsOfCaller` answers `active = TRUE`
       and `findInactiveTagsOfCaller` `active = FALSE`, and neither page filters locally into the other. The live half is
       unmoved: one `v-for` over `tags`, the marked half its own `v-if`. */
    expect(count(markup, ':key="tag.id"')).toBe(2);
    expect(count(markup, 'v-for="tag in inactiveTags"')).toBe(1);
    expect(count(markup, 'v-if="showDeletedTags && inactiveTags.length > 0"')).toBe(1);
    // THE TICK, asked with the row both other panels already ask and with the ONE new dictionary row of this act.
    expect(count(markup, "msg('common.tick.showDeleted.label')")).toBe(1);
    expect(count(markup, "msg('tags.manage.showDeleted.tip')")).toBe(1);
    expect(count(markup, '<q-checkbox')).toBe(1);
    expect(count(markup, ':model-value="showDeletedTags"')).toBe(1);
    expect(count(markup, '@update:model-value="onShowDeleted"')).toBe(1);
    // No second copy of the tick's state and no second copy of the marked list: both arrive through the panel, whose only
    // writer of the tick is `useTagPanel.ts` and whose list is the store's.
    expect(count(tagManageSource, 'v-model="showDeletedTags"'), 'a local copy of the tick').toBe(0);
    expect(count(tagManageSource, 'ref<boolean')).toBe(0);
    expect(count(tagManageSource, 'setShowDeletedTags(')).toBe(1);
    expect(count(tagManageSource, 'tagPanel.inactiveTags')).toBe(1);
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
    /* RE-POINTED 10 Nov (P8 STAGE C, the swatch wear mark; the owner: "Fix it"): the needle moved and the OLD ONE STAYS
       PINNED ABSENT. `swatchOf` takes the pair AND whether the row wears it so the mark sits on the swatch itself -
       Quasar's `!important` transparent background for an outlined button (`quasar.css:433-435`) beat this file's inline
       gradient on the worn swatch (the defect P8 section 58 found live, section 63 carries). */
    expect(count(markup, ':style="swatchOf(pair)"')).toBe(0);
    expect(count(markup, ':style="swatchOf(pair, wears(tag, pair))"')).toBe(1);
    // Both faces on one swatch, inline, so the control shows the pair as the row stores it and adds no stylesheet rule.
    expect(count(tagManageSource, 'linear-gradient')).toBe(1);
    // THE EIGHT STAY OFF QUASAR'S OUTLINE VARIANT, pinned as an absence: the wear mark is inline on the swatch, so no
    // ninth colour value joins P8 section 40's eight.
    expect(count(markup, ':outline="wears(tag, pair)"')).toBe(0);
    expect(count(markup, 'currentColor'), 'the ring is inline in the helper, so it answers 0 IN THE MARKUP').toBe(0);
    expect(count(tagManageSource, 'currentColor')).toBe(3);
    /* RE-POINTED AGAIN 10 Nov, on his word "Yes fix it and recheck" (the live re-reading of this row's own fix, P8
       section 66). WHAT THE READING MEASURED: every inline declaration of the ring above was present and the COMPUTED
       answer was `0px none` - Quasar gives every `q-btn` it draws the class `no-outline` (`quasar.css:11953-11955`,
       `outline: 0 !important`), and a framework `!important` beats a plain inline declaration on the same element. The
       colour half painted, the mark did not, and four green runs plus the 111th gate passed over an unmarked swatch:
       this suite pins markup strings and cannot read a computed style. WHAT MOVES: the ring goes to the property no rule
       of this framework zeroes on these controls - 2 px of `boxShadow` in `currentColor`, the word the panel already
       paints its text in - the refused `outline` spelling stays pinned ABSENT, and `currentColor` stands UNMOVED at 3
       (twice in this component's prose, once in its helper: both name that colour without spelling it). */
    expect(count(tagManageSource, "boxShadow: '0 0 0 2px currentColor'")).toBe(1);
    expect(
      count(tagManageSource, "outline: '2px solid currentColor'"),
      'the refused spelling is GONE, pinned as an absence',
    ).toBe(0);
    expect(count(tagManageSource, 'outlineOffset')).toBe(0);
    // The ninth control is not a ninth colour, and it KEEPS its `:outline` - it carries a word and no gradient, so Quasar's
    // transparent background costs it nothing and the ruling stops at the eight.
    expect(count(markup, ':outline="wearsNoPair(tag)"')).toBe(1);
    expect(count(markup, "msg('tags.manage.colourNone.copy')")).toBe(1);
    expect(count(markup, "msg('tags.manage.colour.copy')")).toBe(1);
    // A swatch carries its two spellings as its accessible name and no translated word - section 40's "a swatch carries no
    // word", pinned as the two `aria-label` sites this file actually renders (the rename input is the other one).
    expect(count(markup, ':aria-label="pair.day + \' / \' + pair.night"')).toBe(1);
    expect(count(markup, 'aria-label')).toBe(2);
  });

  it("the preview chip wears the SAME two custom properties the notes table's chips wear, so one pair of CSS rules paints both", () => {
    /* RE-POINTED 10 Nov (P8 STAGE C, P8 section 63): 1 -> 2 on each of the three needles, 4 -> 5 on `style="`. WHAT
       JOINED: the MARKED ROW'S chip, same `tag-chip` class and same `facesOf` hand-out as the live row's - a marked tag
       still wears its pair, so no second painting rule and no second helper joined. */
    expect(count(markup, '<q-chip')).toBe(2);
    expect(count(markup, 'class="tag-chip"')).toBe(2);
    expect(count(markup, ':style="facesOf(tag)"')).toBe(2);
    // This file adds NO rule to any stylesheet and names NO dark-mode class: the two `body`-keyed rules of
    // `src/style.css` already exist for the chips, and JS never asks which surface the screen is on.
    expect(count(tagManageSource, 'body--dark')).toBe(0);
    expect(count(markup, 'style="')).toBe(5);
  });

  it('mark-inactive is the only tag removal this surface offers, and there is NO bring-back control', () => {
    /* RE-POINTED 10 Nov (P8 STAGE C, P8 section 63). THE WORD CHANGED, THE KEY DID NOT: `tags.manage.markInactive.copy`
       keeps its key, its address (`DELETE /tags/{id}`) and the fact behind it (a MARK, not a purge this application
       cannot perform); only its nine values moved to the word the notes table and the tree already use for the same act
       ("Delete"), on his word of 10 Nov: "Let's use the same terminology 'inactive' is 'deleted' so we don't change it".
       The pin is on the KEY, which is why a re-word moves no other pin of this file. THE ROW'S NAME IS STALE ON PURPOSE:
       a Restore joined the marked list the same day ("Restore yes, using the revision scheme too, uniform technique"),
       superseding this component's committed "NO BRING-BACK CONTROL" paragraph, which stands as written. WHAT THE NAME
       STILL STATES: the mark is the only tag REMOVAL this surface offers - no purge, no second delete control - and the
       Restore belongs to a MARKED row only, with no rename input, no swatch and no mark control. */
    expect(count(markup, "msg('tags.manage.markInactive.copy')")).toBe(1);
    expect(count(tagManageSource, 'tagPanel.markTagInactive(')).toBe(1);
    // The bring-back is typing the same word into the attach again - `TagService` answers the revived row and
    // `applyTagWrite` puts it back. A second route to the same write is the shape this app's rulings keep declining.
    /* RE-POINTED the same act: 0 -> 2 - the Restore of the marked list (label ask + handler), which ONE reading of the
       needle counts as two of the same six letters. The absence this row first pinned is now the absence of a restore on
       a LIVE row, pinned below the swatches. */
    expect(
      count(markup, 'restore'),
      'the Restore control of the marked list: its shared label ask and its handler',
    ).toBe(2);
    /* THE SAME NEEDLE WHOLE-FILE: 11 - 2 in the markup (label ask + handler) and 9 in this component's prose and script
       (the header paragraphs naming the ruling, the marked-list template comment, the `restoreTag` call, the handler's
       name and its doc paragraph). A comment is not a rendering (G50): markup 2 and file 11, both named. */
    expect(count(tagManageSource, 'restore'), 'the word, in markup AND in the prose that records the ruling').toBe(11);
    expect(count(tagManageSource, 'reactivate')).toBe(0);
    /* THE MARKED ROW IS NOT EDITABLE, pinned as the absence of every control a live row carries - the same ruling the two trash
       panels follow: ONE rename input in the file, ONE rename button ask, ONE mark control ask, and the eight swatches drawn
       from `tags` alone. */
    expect(count(markup, '<q-input')).toBe(1);
    expect(count(markup, 'v-for="pair in TAG_COLOUR_PAIRS"')).toBe(1);
    expect(count(markup, "msg('tags.manage.rename.copy')")).toBe(1);
    expect(count(markup, "msg('common.button.restore.label')")).toBe(1);
    expect(count(markup, "msg('common.state.deleted.label')")).toBe(1);
    // And the rows this surface asks are now NINE, with no tenth hiding in the group: the ninth is the tick's hover word.
    expect(count(markup, "msg('tags.manage")).toBe(9);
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
