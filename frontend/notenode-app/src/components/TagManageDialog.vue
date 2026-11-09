<template>
  <!-- THE TAG MANAGER (2026-11-09, `P8` working session 35, the owner's word on this hand's proposal, verbatim "ok
       implement it"). Every account of why this dialog exists, why it is mounted where it is mounted, what it reads and
       what it writes is in this file's own `script` block - written there and not here because a comment inside a
       template block is counted as markup by the test that pins this component's shape (gotcha G50, the same rule
       `RestoreRefusalDialog.vue` and `PropertiesDialog.vue` follow). -->
  <q-dialog :model-value="open" @update:model-value="onVisibility">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('tags.manage.title.copy') }}</q-card-section>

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
              :style="swatchOf(pair)"
              :outline="wears(tag, pair)"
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
 *  two `body`-keyed rules a real chip needs and this dialog adds no rule to any stylesheet. */
const swatchOf = (pair: TagColourPair): Record<string, string> => ({
  width: '26px',
  height: '26px',
  minWidth: '26px',
  background: `linear-gradient(135deg, ${pair.day} 0%, ${pair.day} 50%, ${pair.night} 50%, ${pair.night} 100%)`,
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
