<template>
  <!-- THE TAG MANAGER (P8 line 899). Every account of why this dialog exists, why it is mounted where it is
       mounted, what it reads and what it writes is in this file's own `script` block - written there and not here
       because a comment inside a template block is counted as markup by the test that pins this component's shape
       (gotcha G50, the same rule `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` follow). -->
  <q-dialog :model-value="open" @update:model-value="onVisibility">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('tags.manage.title.copy') }}</q-card-section>

      <!-- THE TICK (P8 stage C): reuses the label the other two panels already ask
           (`common.tick.showDeleted.label`, `TreePanel.vue` and `NotesPanel.vue`) and adds the act's ONE new row
           (`tags.manage.showDeleted.tip`); the ruled terminology keeps "inactive" for a deleted tag. IT SITS ABOVE
           BOTH LISTS because it decides whether the marked list is drawn at all. -->
      <q-card-section class="q-pb-none">
        <q-checkbox
          :model-value="showDeletedTags"
          dense
          size="xs"
          :label="msg('common.tick.showDeleted.label')"
          @update:model-value="onShowDeleted"
        >
          <q-tooltip>{{ msg('tags.manage.showDeleted.tip') }}</q-tooltip>
        </q-checkbox>
      </q-card-section>

      <q-card-section v-if="tags.length === 0">
        <p>{{ msg('tags.manage.empty.copy') }}</p>
      </q-card-section>

      <q-card-section v-else style="max-height: 60vh; overflow-y: auto">
        <div v-for="tag in tags" :key="tag.id" class="q-pb-md">
          <q-separator class="q-pb-sm" />

          <div class="row items-center q-col-gutter-x-sm">
            <div class="col-auto">
              <q-chip dense outline size="md" class="tag-chip" :style="facesOf(tag)">{{ tag.name }}</q-chip>
            </div>

            <div class="col">
              <q-input
                dense
                filled
                size="sm"
                hide-bottom-space
                class="full-width"
                :model-value="draftFor(tag)"
                :placeholder="msg('tags.manage.newName.copy')"
                :aria-label="msg('tags.manage.newName.copy')"
                @update:model-value="onDraft(tag, $event)"
              />
            </div>

            <div class="col-auto">
              <q-btn
                dense
                flat
                no-caps
                size="sm"
                :label="msg('tags.manage.rename.copy')"
                :disable="renameIsBlocked(tag)"
                @click="saveName(tag)"
              />
            </div>
          </div>

          <div class="row items-center q-gutter-x-xs q-mt-sm">
            <span class="text-caption text-grey-7">{{ msg('tags.manage.colour.copy') }}</span>

            <q-btn
              v-for="pair in TAG_COLOUR_PAIRS"
              :key="pair.day"
              dense
              unelevated
              round
              size="sm"
              :style="swatchOf(pair, wears(tag, pair))"
              :aria-label="pair.day + ' / ' + pair.night"
              @click="choose(tag, pair)"
            />

            <q-btn
              dense
              flat
              no-caps
              size="sm"
              :label="msg('tags.manage.colourNone.copy')"
              :outline="wearsNoPair(tag)"
              @click="choose(tag, null)"
            />
          </div>

          <div class="row justify-end q-mt-sm">
            <q-btn
              dense
              flat
              no-caps
              size="sm"
              color="negative"
              :label="msg('tags.manage.markInactive.copy')"
              @click="markInactive(tag)"
            />
          </div>
        </div>
      </q-card-section>

      <!-- THE MARKED LIST, drawn BENEATH the live one (P8 stage C). TWO READS, NOT ONE FILTERED LIST:
           `findActiveTagsOfCaller` (active = TRUE) and `findInactiveTagsOfCaller` (active = FALSE) - no page of
           either filters locally into the other. A marked row carries the shared word and control
           (`common.state.deleted.label`, `common.button.restore.label`) and NOTHING ELSE: no rename input or button,
           no swatch, no clear, no mark, because a marked row is not editable here - the ruling both trash panels
           keep. WHY THE CONTROL IS HERE: a Restore is a guarded write, and this list is the only place the counter
           a marked row carries can be read. -->
      <q-card-section v-if="showDeletedTags && inactiveTags.length > 0">
        <div v-for="tag in inactiveTags" :key="tag.id" class="q-pb-md">
          <q-separator class="q-pb-sm" />

          <div class="row items-center q-col-gutter-x-sm">
            <div class="col-auto">
              <q-chip dense outline size="md" class="tag-chip" :style="facesOf(tag)">{{ tag.name }}</q-chip>
            </div>

            <div class="col text-caption text-grey-7">{{ msg('common.state.deleted.label') }}</div>

            <div class="col-auto">
              <q-btn dense flat no-caps size="sm" :label="msg('common.button.restore.label')" @click="restore(tag)" />
            </div>
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup @click="close" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
/**
 * THE TAG MANAGER: the one surface that renames, recolours and marks tags inactive (P8 line 899). Its three
 * addresses (`PATCH /tags/{tagId}/name`, `PATCH /tags/{tagId}/colour`, `DELETE /tags/{tagId}`) were built, tested
 * and gated at P8 stage 2 with no control on any screen: P8 section 40 left WHICH eight day/night pairs to offer
 * undecided, and a colour control without a pair list is a raw-colour input, which the same ruling refuses. The
 * eight are spelled in `../features/tags/tagColourPairs.ts`; that ruling opened the three doors.
 *
 * ONE LIST, NO REQUEST, NO STALE COPY: the rows are `tagsStore.tags`, the page the picker already asked through
 * `GET /tags` (`useTagPanel.loadTags`). Asking again here would be one fact with a second moment to go stale, and
 * nothing this file writes is kept from the store - a rename, a recolour or a mark lands through `applyTagWrite` /
 * `dropTag`, so the picker's options, these rows and the notes-table chips move on one store write (decision D26
 * rule 2) that three readers share.
 *
 * MOUNTED ONCE, WHICH IS WHY IT IS HERE AND NOT IN A PANEL - measured on this tree. `BrowseView.vue` renders
 * `BrowseChrome` once and BOTH `DesktopLayout` and `MobileLayout`, each mounting its own tree and notes panel while
 * Quasar hides one half with CSS alone, and Quasar teleports a dialog beside `body`, where a hidden ancestor cannot
 * hide it (`use-portal.js:129,197`, the finding `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` record). The
 * host `TagPickerBar.vue` lives in that chrome, so one click answers one dialog; `TagManageDialog.test.ts` pins the
 * mount count rather than asserting it.
 *
 * THE BOOLEAN HAS ONE OWNER, IN THE STORE: `tagsStore.manageOpen` is the fact and `useTagPanel.ts` is the only
 * writer of it; this file reads it through the panel and asks for the close. A component-held boolean beside a
 * store-held boolean is two names for one fact, and two names is how they drift (the rule `PropertiesDialog.vue`
 * writes about its own visibility).
 *
 * THE NAME FIELD IS SEEDED FROM THE ROW AND NOT FROM A REQUEST: an untouched row shows the word the backend wrote
 * and a draft exists only for a row someone is typing on. The rename is a WRITE only when the typed word is neither
 * blank nor the stored word (`renameIsBlocked`) - a rename that changes nothing is a request that changes nothing.
 * The typed word is USER data: sent as typed, the backend's own normalisation decides the spelling.
 *
 * A COLOUR IS OFFERED AS A SWATCH AND NOT AS A WORD - P8 section 40's ruling (a swatch carries no word, so a
 * day/night pair costs 0 dictionary rows), not taste: one split swatch per pair, inline and on no stylesheet rule,
 * plus a ninth control that is the absence of a pair. The preview chip reuses the one class (`tag-chip`, painted by
 * the two `body`-keyed rules of `src/style.css`) that `NotesPanel.vue` already paints with, and this file adds no
 * rule anywhere. A swatch's accessible label is its two spellings: colour spellings are data the backend wrote, not
 * sentences this application translates - the same reason a tag name prints untranslated in all nine locales.
 *
 * AFTER A RENAME OR A MARK the filter follows the row, because a filter naming a row the row no longer is would
 * be a page of nothing: `useTagPanel.ts` moves `tagsStore.filterTag` to the new word when the renamed tag IS the
 * filter, and clears it when the marked tag is (an inactive tag answers no notes). `TagPickerBar.vue` draws that
 * same store value, so no control on this screen can keep a word the store has moved.
 *
 * THE TICK AND THE MARKED LIST (P8 section 63): the tick asks `common.tick.showDeleted.label`, the row
 * `TreePanel.vue` and `NotesPanel.vue` ask, plus ONE new row of its own (`tags.manage.showDeleted.tip`), and the
 * marked list asks the two shared rows of a marked row (`common.state.deleted.label`,
 * `common.button.restore.label`) and no control of this screen's own. The mark control's WORD moved to the panels'
 * "Delete" in all nine locales while its KEY stayed (`tags.manage.markInactive.copy`): the test pins the key and its
 * address, not the word, which is why a re-word moves no pin. No list copy, request, flag read, second boolean or
 * counter of its own lives here: each write's counter is read off the STORED row in `useTagPanel.ts`.
 *
 * WHAT THIS FILE DOES NOT DO, named rather than left to be discovered. (1) NO BUSY LOCK: two clicks in a row reach
 * two writes and a tag row carries no revision counter, so last write wins (P8 section 45); no ruling authorises a
 * lock. (2) NO NEW FLAG READ: `VITE_FEATURE_TAGS` is read in `useTagPanel.ts` and nowhere else, and this dialog is
 * unreachable when it is off because its host row is not rendered. (3) NO CAP PANEL and no editing of the
 * 5-per-note or 50-name caps: a cap refusal arrives from the tag service or the applied `p8_31` guards and
 * `useTagPanel`'s notice prints it verbatim. (4) NO BRING-BACK ROUTE BESIDE THE RULED ONE: a marked tag comes back
 * by typing its name again (the tag service answers the revived row and `applyTagWrite` puts it back), and the
 * marked list's restore control is the ruled exception to that, not a second route opened here. (5) NO VISUAL
 * CLAIM: whether these eight pairs READ on the day panel and on the night one is the owner's eye - this suite
 * mounts nothing (`environment: 'node'`) and holds no visual test; `tagColourPairs.test.ts` pins the arithmetic.
 */
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';

import { msg } from '../i18n/messages';
import { TAG_COLOUR_PAIRS } from '../features/tags/tagColourPairs';
import type { TagColourPair } from '../features/tags/tagColourPairs';
import { useTagPanel } from '../features/tags/useTagPanel';
import { useNotesStore } from '../stores/notesStore';
import { useTagsStore } from '../stores/tagsStore';
import type { Tag } from '../models/Tag';

const tagsStore = useTagsStore();
const notesStore = useNotesStore();
const tagPanel = useTagPanel({ tagsStore, notesStore });

const { tags } = storeToRefs(tagsStore);

/** The dialog is open exactly while the store's one boolean is true. No second boolean lives here. */
const open = computed<boolean>(() => tagPanel.tagManagerOpen.value);

/** THE TICK AND THE MARKED LIST arrive through the panel and are not re-held here (P8 stage C). WHY THROUGH THE
 *  PANEL and not out of the tags store the way the LIVE list is read: turning the tick ON asks `GET /tags/inactive`
 *  and turning it OFF drops the marked list, and that pairing is `useTagPanel.ts`'s act (decision D26 rule 2, the
 *  split `useTrashPanel.ts` and `useBrowseTreeWiring.ts` follow), not a dialog's. The drafts are all this file
 *  holds of its own. */
const showDeletedTags = computed<boolean>(() => tagPanel.showDeletedTags.value);
const inactiveTags = computed<Tag[]>(() => tagPanel.inactiveTags.value);

const onShowDeleted = (value: unknown): void => {
  tagPanel.setShowDeletedTags(value === true);
};

const close = (): void => {
  tagPanel.closeTagManager();
};

/** Quasar closes this popup on its own (Escape, the backdrop, `v-close-popup`); the store's boolean follows that answer
 *  and never keeps a `true` the screen has already left. */
const onVisibility = (value: unknown): void => {
  if (value !== true) {
    close();
  }
};

/** The drafts, keyed by tag id, and only for a row someone has started to type on. `noUncheckedIndexedAccess` is
 *  on, so the read is the possibly-undefined thing it is and falls back to the stored word. */
const drafts = ref<Record<string, string>>({});

const draftFor = (tag: Tag): string => drafts.value[tag.id] ?? tag.name;

const onDraft = (tag: Tag, value: unknown): void => {
  drafts.value[tag.id] = typeof value === 'string' ? value : '';
};

const renameIsBlocked = (tag: Tag): boolean => {
  const typed = draftFor(tag).trim();
  return typed === '' || typed === tag.name;
};

const saveName = async (tag: Tag): Promise<void> => {
  const typed = draftFor(tag).trim();
  if (typed === tag.name) {
    return;
  }

  const saved = await tagPanel.renameTag(tag.id, typed);
  if (saved !== null) {
    delete drafts.value[saved.id];
  }
};

/** THE PAIR, painted on the swatch itself: two halfs, one per face, so the control shows the pair as the row
 *  stores it instead of asking the reader which surface they are looking at. Inline on purpose - `src/style.css`
 *  already carries the two `body`-keyed rules a real chip needs and this dialog adds no rule to any stylesheet.
 *
 *  THE WEAR MARK (the defect P8 section 58 found live, the rule P8 section 66 re-made after the re-reading):
 *  neither outline route can carry it. Quasar's `:outline` answers `.q-btn--outline { background: transparent
 *  !important }` (quasar.css:433-435), which beats the inline gradient and moves the mark to the button's
 *  `::before`; a plain inline outline is beaten too - Quasar gives every `q-btn` the class `no-outline`
 *  (`outline: 0 !important`, quasar.css:11953-11955) - so the first fix was present inline yet computed `0px none`,
 *  and this suite pins markup strings and cannot read a computed style. THE MARK THEREFORE USES the property no
 *  rule of this framework zeroes on these controls: a 2 px ring as a `boxShadow`. `currentColor` is the colour the
 *  panel already paints its text in, so a ring in `currentColor` follows the panel it sits on and joins no ninth
 *  colour value to the eight of P8 section 40. WHY A RING AND NOT A THIRD FACE: it says "this is the pair the row
 *  wears" without changing what the swatch shows. WHY NOT `!important` ON AN INLINE OUTLINE, which would also paint:
 *  a style attribute at war with a framework rule is a line a later reader cannot undo safely. UNTOUCHED BY THIS
 *  FIX: the ninth control keeps its `:outline` - it carries a word and no gradient, so a transparent background
 *  costs it nothing - and the eight spellings stay the eight of `tagColourPairs.ts`. */
const swatchOf = (pair: TagColourPair, worn: boolean): Record<string, string> => ({
  width: '26px',
  height: '26px',
  minWidth: '26px',
  background: `linear-gradient(135deg, ${pair.day} 0%, ${pair.day} 50%, ${pair.night} 50%, ${pair.night} 100%)`,
  ...(worn ? { boxShadow: '0 0 0 2px currentColor' } : {}),
});

const wears = (tag: Tag, pair: TagColourPair): boolean => tag.colorDay === pair.day && tag.colorNight === pair.night;

const wearsNoPair = (tag: Tag): boolean => tag.colorDay === null && tag.colorNight === null;

const choose = async (tag: Tag, pair: TagColourPair | null): Promise<void> => {
  const day = pair === null ? null : pair.day;
  const night = pair === null ? null : pair.night;
  if (tag.colorDay === day && tag.colorNight === night) {
    return;
  }

  await tagPanel.recolourTag(tag.id, day, night);
};

const markInactive = async (tag: Tag): Promise<void> => {
  await tagPanel.markTagInactive(tag.id);
};

/** BRING ONE MARKED ROW BACK (P8 stage C): the tag twin of the Restore both trash panels already give a marked
 *  row - the SAME shared word (`common.button.restore.label`), the tag twin of the two restore addresses
 *  (`PATCH /tags/{id}/restore`), the same guarded revision scheme. It is NOT a second bring-back route opened by
 *  this file: the ruled typed-name bring-back stays open beside it. WHY THIS FILE SENDS NO NUMBER: the counter a
 *  marked row carries lives with the row in the store and `useTagPanel.ts` reads it off that row, so a dialog that
 *  re-typed it would be a second place the same number could drift. WHY A REFUSAL APPEARS SOMEWHERE ELSE: a
 *  refused tag restore is a dialog and not a caption line (the ruled shape, P5 section 0 item 27), and
 *  `useTagPanel.ts` writes it to `tagsStore.tagRestoreRefusal` for the third `RestoreRefusalDialog` of
 *  `BrowseOtherDialogs.vue` to open. */
const restore = async (tag: Tag): Promise<void> => {
  await tagPanel.restoreTag(tag.id);
};

/** The preview chip wears the SAME two custom properties the notes table's chips wear, which is what lets one
 *  pair of unscoped `src/style.css` rules paint both surfaces. `inherit` is the fallback a tagless pair needs and
 *  the same one `src/components/NotesPanel.vue` hands: a row with no pair gets the plain outlined chip P8 section
 *  40 rules, not a colour of this file's invention. A ROW THIS LIST CANNOT NAME IS LEFT AS IT IS, and the reason
 *  is a comparison and not a guard: every swatch this file draws comes from the eight, `wears` answers true only
 *  for one of them and `wearsNoPair` only for a row carrying two nulls - so a row carrying a legal hex pair that
 *  is not one of the eight (possible only for data this application did not write, since the `p8_30` guards refuse
 *  just a bad spelling and a half pair) is painted from what it carries and marks NO swatch. No
 *  `isOfferedPair`-style helper is needed: the eight are all the marking rule can compare against. */
const facesOf = (tag: Tag): Record<string, string> => ({
  '--tag-day': tag.colorDay ?? 'inherit',
  '--tag-night': tag.colorNight ?? 'inherit',
});
</script>
