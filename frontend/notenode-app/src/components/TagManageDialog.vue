<template>
  <!-- THE TAG MANAGER (2026-11-09, `P8` working session 35, the owner's word on this hand's proposal, verbatim "ok
       implement it"). Every account of why this dialog exists, why it is mounted where it is mounted, what it reads and
       what it writes is in this file's own `script` block - written there and not here because a comment inside a
       template block is counted as markup by the test that pins this component's shape (gotcha G50, the same rule
       `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` follow). -->
  <q-dialog :model-value="open" @update:model-value="onVisibility">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('tags.manage.title.copy') }}</q-card-section>

      <!-- THE TICK, 2026-11-10 (`P8` STAGE C, the owner's ask, verbatim "I want to see only the active tags and have a
           checkbox to hide/show the 'deleted' ones", and his word on the wording, verbatim "Let's use the same terminology
           'inactive' is 'deleted' so we don't change it"). It REUSES the one label both other panels already ask
           (`common.tick.showDeleted.label`, asked by `TreePanel.vue` and `NotesPanel.vue`) and it carries its own hover word
           (`tags.manage.showDeleted.tip`, the ONE new dictionary row of this act) -- the third of the three tick-and-hover
           pairs of this application, drawn the same way the other two are drawn. WHY IT SITS ABOVE BOTH LISTS AND NOT INSIDE
           ONE OF THEM: it decides whether a SECOND list is drawn at all, so it cannot belong to either of them. -->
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

      <!-- THE MARKED LIST, drawn BENEATH the live one, 2026-11-10 (`P8` STAGE C, the same two words as the tick above).
           It exists because a marked tag was ANSWERED BY NO SCREEN until `GET /tags/inactive` landed at stage B: the live list
           is `findActiveTagsOfCaller` (`active = TRUE`) and this one is `findInactiveTagsOfCaller` (`active = FALSE`), so the
           two are two reads and not one list with a predicate on it. WHAT A MARKED ROW CARRIES is the word the other two
           panels already print for a marked row (`common.state.deleted.label`) and the control the other two panels already
           give it (`common.button.restore.label`) -- and NOTHING ELSE: no rename input, no rename button, no swatch, no clear
           and no mark control, because a marked row is not editable on this screen, which is the same ruling the two trash
           panels follow. WHY THE CONTROL IS HERE AT ALL: a Restore is a GUARDED write, and the only place this screen can read
           the counter a marked row carries is this list. -->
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
 * THE TAG MANAGER: THE ONE SURFACE THAT RENAMES, RECOLOURS AND MARKS INACTIVE (2026-11-09, `P8` working session 35, the
 * owner's word on this hand's proposal, verbatim "ok implement it"). It is the answer to the owner's own report of this
 * stop, in his words: "There is nothing to edit a tag, or set the colors of tag."
 *
 * WHAT IT LANDS. Three addresses were built, tested and gated at `P8` stage 2 (`9674fac`) and carried NO control on any
 * screen: `PATCH /tags/{tagId}/name`, `PATCH /tags/{tagId}/colour`, `DELETE /tags/{tagId}`. `docs/P8-PLAN.md` section 40
 * left one ruling unmade - WHICH EIGHT DAY/NIGHT PAIRS are offered - and `src/features/tags/useTagPanel.ts`'s own header
 * named that ruling as the reason a colour control could not exist ("a colour control with no pair list would be a
 * raw-colour input, which the same ruling refuses"). The owner ruled the eight on this stop and they are spelled in
 * `../features/tags/tagColourPairs.ts`; with a list to offer, the raw-colour objection no longer stands and the three
 * addresses get their door.
 *
 * ONE LIST, NO REQUEST, NO STALE COPY. What this dialog lists is `tagsStore.tags` - the caller's own ACTIVE tags, which
 * the picker already asked through `GET /tags` when the tag screen was built (`useTagPanel.loadTags`). Asking again here
 * would be a second read of one fact with a second moment to go stale, and this file writes nothing it does not also
 * hand to the store through `useTagPanel`. A rename, a recolour or a mark answered by the backend lands through
 * `applyTagWrite` / `dropTag`, so the picker's options, this dialog's rows and the chips on the notes table all move on
 * the same store write - one owner (decision D26 rule 2), three readers.
 *
 * MOUNTED ONCE, WHICH IS WHY IT IS HERE AND NOT IN A PANEL - measured on this tree and not recalled. `BrowseView.vue`
 * renders `BrowseChrome` once (its line 10, `<BrowseChrome :model="model" />`, counted by `BrowseChrome.test.ts` through
 * the view source) and renders `DesktopLayout` AND `MobileLayout` (lines 17 and 40), and each layout half mounts its own
 * tree panel and its own notes panel while Quasar hides one half with CSS alone; `RestoreRefusalDialog.vue` and
 * `PropertiesDialog.vue` each record the consequence for a dialog, which `quasar/src/composables/private.use-portal/
 * use-portal.js:129,197` teleports beside `body` where a hidden ancestor cannot hide it. `TagPickerBar.vue` - this
 * dialog's host - lives in that chrome, so it is mounted once and one click answers one dialog. `TagManageDialog.test.ts`
 * pins that mount count rather than asserting it.
 *
 * THE BOOLEAN HAS ONE OWNER, IN THE STORE, and it is not a ref in this file. `tagsStore.manageOpen` is the fact;
 * `useTagPanel.ts` is the only writer of it (`openTagManager` / `closeTagManager`) and this file only reads it through the
 * panel and asks the panel to clear it when Quasar closes the popup. The reason is the one `PropertiesDialog.vue` writes
 * about its own `visible`: a component-held boolean beside a store-held boolean is two names for one fact, and two names
 * is how they drift.
 *
 * THE NAME FIELD IS SEED FROM THE ROW AND NOT FROM A REQUEST: an untouched row shows the word the backend wrote, and a
 * draft exists only for a row someone has started to type on. A rename is offered as a WRITE only when the typed word is
 * not blank and is not the word the row already carries - `renameIsBlocked` - because a rename that changes nothing is a
 * request that changes nothing, and this application already refuses a tag write with no subject rather than perform it.
 * The word typed here is USER data: it is sent as typed and the backend's own normalisation decides the stored spelling,
 * exactly as the attach control's word does.
 *
 * A COLOUR IS OFFERED AS A SWATCH AND NOT AS A WORD, which is section 40's ruling and not a taste: "A swatch carries no
 * word, so a day/night pair costs 0 rows". Each of the eight is drawn as one split swatch - its day face and its night
 * face, half and half, inline and on no stylesheet rule - so the pair a tag may wear is shown as the pair the row stores,
 * on both surfaces of this dialog at once. `src/components/NotesPanel.vue` already paints a stored pair through the two
 * unscoped rules of `src/style.css` keyed on `body`; this file reuses that one class (`tag-chip`) for its preview chip and
 * adds no rule anywhere. The ninth control is the absence: no pair, and the plain outlined chip section 40 rules. A swatch
 * carries its two spellings as its accessible label - a colour spelling is data the backend wrote, not a sentence this
 * application translates, and it is the same reason a tag name is printed untranslated in all nine locales.
 *
 * WHAT IS WRITTEN AFTER A RENAME OR A MARK, because a filter that names a row the row no longer is would be a page of
 * nothing: `useTagPanel.ts` follows `tagsStore.filterTag` when the tag being renamed IS the tag the notes table is
 * filtered by (the filter moves to the new word) and clears it when the tag being marked inactive is the one being
 * filtered (an inactive tag answers no notes). The picker's own control model is not a copy either - `TagPickerBar.vue`
 * draws the store's `filterTag` directly - so no control on this screen can keep a word the store has moved.
 *
 * NEW BESIDE THAT, 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63; the owner's words, verbatim and in order: "I want
 * to see only the active tags and have a checkbox to hide/show the 'deleted' ones" -- "Let's use the same terminology
 * 'inactive' is 'deleted' so we don't change it" -- "1 Yes 2 one new word row 3 Restore yes, using the revision scheme too,
 * uniform technique"). WHAT THIS DIALOG DRAWS NOW, in the order the card draws it: the tick, the live list, and beneath it
 * the MARKED list. THE TICK REUSES `common.tick.showDeleted.label`, the row `TreePanel.vue` and `NotesPanel.vue` already
 * ask, and asks ONE new row of its own (`tags.manage.showDeleted.tip`) - the checkbox of all three panels speaks in three
 * hover words and one shared label. THE MARKED LIST PRINTS `common.state.deleted.label` on every row and gives every row
 * `common.button.restore.label`; it carries NO rename input, NO rename button, NO swatch, NO clear and NO mark control,
 * because a marked row is not editable on this screen -- the same ruling the two trash panels keep. WHY A SECOND LIST AND
 * NOT A FILTERED FIRST ONE is measured and not stylistic: the live list is `findActiveTagsOfCaller` (`active = TRUE`) and
 * the marked list is `findInactiveTagsOfCaller` (`active = FALSE`); no page of either can be filtered locally into the
 * other without pretending a page is the whole account. WHY THE MARKED LIST EXISTS AT ALL: a Restore is a guarded write and
 * a guarded write names the counter its row carries, and only `GET /tags/inactive` answers that number for a hidden row.
 * THE WORD THE MARK CONTROL CARRIES IS NOW "Delete" and the KEY IT ASKS IS UNCHANGED (`tags.manage.markInactive.copy`, nine
 * values moved, nine locales, the word the notes table and the tree already use for the same act) - which is why this
 * re-word moves no pin of the KEY: `TagManageDialog.test.ts` pins the key and the address behind it, not the word.
 * WHAT THIS FILE STILL DOES NOT HOLD: no second list copy, no request, no flag read, no second boolean, and no counter of
 * its own - the counter of every write of this screen is read off the STORED row inside `useTagPanel.ts` and never handed
 * over from here.
 *
 * WHAT THIS FILE DOES NOT DO, named rather than left to be discovered. (1) NO BUSY LOCK. Two clicks in a row reach two
 * writes, and `docs/P8-PLAN.md` section 45's named cost stands: a tag row carries no revision counter, so last write
 * wins. Nothing here pretends to prevent that, and no ruling authorises a lock. (2) NO NEW FLAG READ. `VITE_FEATURE_TAGS`
 * is read in `useTagPanel.ts` and nowhere else; `flags.test.ts` counts this file at zero and this dialog is unreachable
 * when the flag is off because its host row is not rendered at all. (3) NO CAP PANEL and no editing of the 5-per-note or
 * 50-name caps: a cap refusal arrives from `TagService` or from the applied `p8_31` guards and is printed verbatim by
 * `useTagPanel`'s notice. (4) NO BRING-BACK CONTROL. A marked tag comes back by typing its name again (`TagService`
 * answers the revived row and `applyTagWrite` puts it back in the list); a "restore" button would be a second route to
 * the same write, which `ASK 30`-shaped rulings in this app have consistently declined. (5) NO VISUAL CLAIM. Whether these
 * eight pairs READ on the day panel and on `#1d1f21` is the owner's eye: this project's suite mounts nothing
 * (`vitest.config.ts` runs `environment: 'node'`) and the backend's own `TagService` header counts 0 visual tests. What
 * the gate can answer about the pairs is arithmetic, and `tagColourPairs.test.ts` is where that arithmetic is pinned.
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

/** THE TICK AND THE MARKED LIST, read through the panel and not re-held here (2026-11-10, `P8` STAGE C). WHY THROUGH THE
 *  PANEL and not read out of the tags store the way the LIVE list is read: the tick is not a name this file may take
 *  straight from a store while a second file owns the asking - turning it ON asks `GET /tags/inactive` and turning it OFF
 *  drops the marked list, and that pairing is `useTagPanel.ts`'s act (decision D26 rule 2, the split `useTrashPanel.ts` and
 *  `useBrowseTreeWiring.ts` follow), not a dialog's. WHAT THIS FILE STILL HOLDS of its own is the drafts and nothing else. */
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

/** The drafts, keyed by tag id, and only for a row someone has started to type on. `noUncheckedIndexedAccess` is on, so
 *  the read is written as the possibly-undefined thing it is and falls back to the stored word. */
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

/** THE PAIR, painted on the swatch itself: two halfs, one per face, so the control shows the pair as the row stores it
 *  instead of asking the reader which surface they are looking at. Inline on purpose - `src/style.css` already carries the
 *  two `body`-keyed rules a real chip needs and this dialog adds no rule to any stylesheet.
 *
 *  THE WEAR MARK, 2026-11-10 (`P8` STAGE C, the owner's word on this hand's finding, verbatim: "Fix it"). THE DEFECT THIS
 *  HAND FOUND AT the tag-manager live reading (docs/P8-PLAN.md section 58) and rules here: the swatch marking the pair a tag
 *  ALREADY WEARS was the only swatch drawn WITHOUT its colour. Quasar's own sheet answers `.q-btn--outline { background:
 *  transparent !important }` (`frontend/notenode-app/node_modules/quasar/dist/quasar.css:433-435`), and a `!important` beats
 *  this file's inline gradient - so asking `:outline` for the worn pair painted the swatch transparent and put the mark on the
 *  button's `::before` pseudo-element instead of on the two faces the pair IS. WHAT THE FIX DOES: the worn pair carries its
 *  mark INLINE on the swatch itself - a two-pixel `outline` in `currentColor`, offset two pixels so it rings the circle instead
 *  of covering a face - and Quasar's `:outline` comes OFF the eight, which is what lets the gradient survive on the worn swatch
 *  as it always survived on the seven unworn ones. WHY `currentColor` and not a spelled hex: it is the word the surrounding
 *  text is already painted in, so the ring follows the panel it sits on instead of adding a ninth colour this application has
 *  not been given (section 40's ruling names the eight, and a mark colour would be a ninth). WHY A RING AND NOT A THIRD FACE:
 *  a ring says "this one is the one the row wears" without changing what the swatch shows, and the alternative this hand weighed
 *  (a `boxShadow` ring of the same size) paints the same ring on the same two surfaces - the outline was chosen because it is
 *  the property the defect was about, said rather than left to a later reader to guess. WHAT THIS FIX DOES NOT TOUCH: the ninth
 *  control keeps its `:outline` (it carries a WORD and no gradient, so Quasar's transparent background costs it nothing), the
 *  eight spellings are the eight of `tagColourPairs.ts`, and whether a ring READS at 26 px on a day panel and on the night one
 *  is the owner's eye - this project mounts no component and its suite holds no visual test, the limit this file's own header
 *  already names.
 *
 *  THE SAME MARK, RE-MADE ON HIS WORD, VERBATIM: "Yes fix it and recheck" (2026-11-10, `P8` working session 38, the live
 *  re-reading of the fix written above - docs/P8-PLAN.md section 66). WHAT THE LIVE READING MEASURED, ON THE VERY SWATCH THAT
 *  CARRIED IT: every inline declaration was present (`outline-width 2px`, `outline-style solid`, `outline-color` answered as
 *  the panel's own word for its text colour, `outline-offset 2px`) and the COMPUTED answer was `0px none`. THE MECHANISM, read
 *  off the live card and off the framework's own sheet: Quasar gives EVERY one of its `q-btn` controls the class `no-outline`
 *  (measured live: 144 controls in this card, 144 carrying it), and `node_modules/quasar/dist/quasar.css:11953-11955` is
 *  `.no-outline { outline: 0 !important }` -- an `!important` of the framework's own, which BEATS a plain inline declaration on
 *  the same element. So the paragraph above chose the one property this framework pins to zero on its own buttons, and the ring
 *  was refused while the colour half of the fix measured as PAINTING (`background-image` answered the gradient where section 58
 *  measured `none`). WHAT ELSE THE READING ANSWERED: `boxShadow` computed `none` and the `::before` computed `0px none` on that
 *  swatch, i.e. nothing marked the worn pair at all - which is how four green frontend runs and the 111th gate passed over it:
 *  this suite pins the markup string and cannot read a computed style. WHAT CHANGES IN THIS LINE BELOW: the mark moves to the
 *  property no rule of this framework zeroes on these controls - a `boxShadow` ring of the same 2 px, on the same circle, in the
 *  same colour word the panel already paints its words in, so section 40's eight-pair ruling still introduces no ninth colour -
 *  and the eight swatches stay off Quasar's outline variant exactly as the paragraph above rules them. WHY NOT `!important` ON
 *  THE INLINE OUTLINE, which would also paint: a style attribute that declares war on a framework rule is a line a later reader
 *  cannot undo safely, and the alternative this file already weighed (the same ring as a `boxShadow`) wins on its own merits.
 *  WHAT STILL CANNOT BE PROVEN HERE, SAID RATHER THAN CLAIMED: this project mounts no component, so "the ring computes" is a
 *  browser reading and not a pin; his word asked for that reading and it is recorded beside these lines, in section 66. */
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

/** BRING ONE MARKED ROW BACK, 2026-11-10 (`P8` STAGE C, the owner's word, verbatim: "Restore yes, using the revision scheme
 *  too, uniform technique"). WHAT THIS CONTROL IS AND WHAT IT IS NOT: it is the tag twin of the Restore both trash panels
 *  already give a marked row, drawn with the SAME shared word (`common.button.restore.label`) and asking the tag twin of the
 *  two restore addresses (`PATCH /tags/{id}/restore`). It is NOT the bring-back the paragraph above declined: that one was a
 *  SECOND ROUTE BESIDE a typed name, and on 2026-11-10 the owner ruled the typed name KEPT open ("Keep it open for now"),
 *  so this file's own "no bring-back control" stands as written and is superseded here, not rewritten. WHY THIS FILE SENDS NO
 *  NUMBER: the counter a marked row carries lives with the row in the store, and `useTagPanel.ts` reads it off that row - a
 *  dialog that re-typed a counter would be a second place the same number could drift. WHY A REFUSAL APPEARS SOMEWHERE ELSE:
 *  a refused tag restore is a DIALOG and not a caption line, which is the owner's word of 2026-10-28 (docs/P5-PLAN.md section
 *  0 item 27, "I want a dialog with the message") and is followed by `useTagPanel.ts` writing the sentence into
 *  `tagsStore.tagRestoreRefusal` for the third `RestoreRefusalDialog` of `BrowseOtherDialogs.vue` to open. */
const restore = async (tag: Tag): Promise<void> => {
  await tagPanel.restoreTag(tag.id);
};

/** The preview chip wears the SAME two custom properties the notes table's chips wear, which is what lets one pair of
 *  unscoped `src/style.css` rules paint both surfaces. `inherit` is the fallback a tagless pair needs and it is the same
 *  fallback `src/components/NotesPanel.vue` hands: a row with no pair gets the plain outlined chip section 40 rules, not a
 *  colour of this file's invention.
 *
 *  A ROW THIS LIST CANNOT NAME IS LEFT AS IT IS, and the reason is a comparison and not a guard: every swatch this file
 *  draws comes from the eight, `wears` can only answer true for one of those eight, and `wearsNoPair` can only answer true
 *  for a row carrying two nulls. So a row that came back carrying a legal hex pair that is not one of the eight - which a
 *  database row this application did not write can do, because `p8_30` refuses only a bad spelling and a half pair - is
 *  painted from what it carries and marks NO swatch. That is the honest reading, and it is why no `isOfferedPair`-style
 *  helper is needed here: the eight are the only candidates the marking rule can ever compare against. */
const facesOf = (tag: Tag): Record<string, string> => ({
  '--tag-day': tag.colorDay ?? 'inherit',
  '--tag-night': tag.colorNight ?? 'inherit',
});
</script>
