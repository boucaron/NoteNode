<template>
  <div class="row q-mt-sm">
    <q-select
      ref="searchSelect"
      v-model="picked"
      filled
      dense
      use-input
      hide-selected
      input-debounce="300"
      option-label="label"
      :options="filteredSuggestions"
      @filter="onFilter"
      :placeholder="msg('search.bar.placeholder.copy')"
      class="col"
      @update:model-value="onPick"
      @blur="onBlur"
    >
      <template v-slot:prepend>
        <q-icon size="xs" name="search" />
      </template>

      <!-- scope.itemProps is Quasar's own row contract (QSelect.js:406-439): clickable / active / focused /
           role="option" / tabindex -1 and the onClick that reaches toggleOption; skipping any of it silently
           loses the keyboard. No `dense` and no icon `size`: neither the old rows nor Quasar's own had them
           (optionsDense defaults to false, :111). -->
      <template v-slot:option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section avatar>
            <q-icon
              :name="getIcon(asSuggestion(scope.opt))"
              :color="asSuggestion(scope.opt).loaded ? 'positive' : ''"
            />
          </q-item-section>

          <q-item-section>
            {{ scope.label }}

            <!-- P5.5 (2026-10-29): `snippetParts` is `useSearch.splitSnippet`, which cuts the window into plain
                 parts and flags which matched - so this renders TEXT styled by a Quasar class, never HTML from
                 the note's content. A row with no window (a tree row, a note already on screen) answers no
                 parts and the v-for renders nothing. This file is rendered by no test; the popup's look is a
                 browser question. -->
            <span class="text-caption text-grey-7">
              <span
                v-for="(part, index) in snippetParts(asSuggestion(scope.opt).snippet)"
                :key="index"
                :class="part.matched ? 'text-weight-bold' : ''"
                >{{ part.text }}</span
              >
            </span>
          </q-item-section>
        </q-item>
      </template>
    </q-select>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, nextTick, ref } from 'vue';

/* P4.search-1 (2026-10-20, the answer to the open P4 decision "keyboard selection of the search dropdown"):
   the q-input + q-menu pair is replaced by q-select, so keyboard selection of the dropdown is Quasar's own.
   The props and emits are UNCHANGED — `modelValue` is still the typed text, `filteredSuggestions` + `getIcon`
   still come from `features/search/useSearch`, and `update:modelValue` / `search` / `select` are still the
   three events the view wires — so BrowseView's chrome keeps the same five search bindings and the collapse
   arithmetic (D25 / D26) is untouched.

   Quasar line numbers below were measured on the installed version (quasar 2.36.0, package.json:25,
   node_modules/quasar/src/components/select/QSelect.js) and re-read unchanged on 2.36.0 except the dated
   corrections beside the rows that name them.

   WHAT QUASAR OWNS
   - ArrowDown / ArrowUp move the highlight (:851-859 opens the popup when closed, :911-913 moves it), Enter
     confirms it (:986-1009 -> toggleOption). Esc closes WITHOUT clearing the text (:831-835, `prevent(e)`).
   - Tab selects the highlighted row unless `disable-tab-selection` (:824-829 `tabShouldSelect`; :837-840
     closes when there is no highlight). The highlight starts at -1 (`updateMenu` :1752-1767 finds one only
     from the model, and this component keeps its select model empty on purpose), so Tab acts only after an
     arrow: the Tab the user asked for, as Quasar's default rather than a mapping of ours.
   - The debounce is the component's own `input-debounce` (:147-150), kept at 300; the keystroke path is
     :1220-1231 (`filterTimer = setTimeout(…, props.inputDebounce)`), the same rate as the old q-input.
   - A pick closes the dropdown and puts the caret back: `toggleOption` :627-634 (`updateInputValue(…, true,
     true)` then `hidePopup()`) and :641 (`if (!closesDialog) targetRef.value?.focus()`). Both halves of D-15
     therefore survive — as Quasar's — and the retired manual refocus pair is recorded in docs/P4-LOG.md §4.
     QSelect builds its own menu with `noRefocus: true` + `noFocus: true` (:1399-1400): the D-15 bug class
     has no door left here.
   - With `on-filter` present Quasar does not filter `options` itself: `filter()` (:1275-1279) hands the
     value to the handler and renders `props.options` verbatim, keeping `useSearch` in charge of the data.
   - THE FILTER HANDLER IS ATTACHED AS AN EVENT, NOT AS A KEBAB PROP — a measured reason, not taste. Vue's
     `emit()` looks a handler up in the RAW vnode props (@vue/runtime-core :4570-4572), and the prop form of
     this binding compiles to the kebab key, so QSelect's own `emit('filter', value, done, abort)`
     (QSelect.js:1307-1361 -- corrected 19 Dec 2026 against the installed 2.36.0; :1295-1343 was the range
     of the 2.35.1 of the day) finds nothing: `filter()` still starts (QSelect declares the camelCase prop, so
     its `props.onFilter === void 0` guard at :1277 passes), the loading indicator is set at :1283-1288 and
     is never cleared, and `menu.value = true` — inside the done callback at :1325-1334 — is never reached.
     Measured in the browser on 2026-10-20 with the prop form: the served module carried the kebab key, no
     search request was issued, no popup entered the DOM, the handler was never called once.

   THE THREE PLACES THE FILTER IS CALLED FROM, and why one emit guard is load-bearing: `showPopup()` calls
   `filter(inputValue)` too (:1724-1726), and a popup opens on a click in the control (:1926-1955) and on the
   first ArrowDown/ArrowUp while it is closed (:851-859). Emitting on every call would add a full search —
   an FTS request with an empty query on a mere click into an empty box — which the q-input never did. The
   parent's own text is the receipt of the last emit, so an unchanged text is not a new query.

   THE ORDER OF THE TWO EMITS is load-bearing: `onAutocompleteSearch()` takes NO argument (useSearch.ts:216)
   and reads `searchQuery.value` itself, so the text must land in the parent before the search event fires,
   or the request searches the previous query.

   WHAT QUASAR DOES ON BLUR, and why this file restores the text: `onFocusout` (:1921-1925) runs
   `resetInputValue()` (:1742-1751), which writes an EMPTY display text (a label is kept only with
   `fill-input`, and this select keeps its model empty). The focusout is deferred by `setTimeout(…, 0)` in
   use-field (:508-530) and `emit('blur')` happens there (:525) BEFORE that reset runs (:528), so the restore
   is a `nextTick` behind the blur handler, not the handler itself. Without it the box would empty itself
   when focus left while the suggestions still belonged to the old text; the q-input kept its text, so this
   restores shipped behaviour rather than inventing new.

   WHAT THIS FILE CANNOT PROVE: the above reads Quasar's source. The no-match popup (Quasar adds no row —
   `getAllOptions` returns void 0 at :1107-1121, this component sets neither a no-option slot nor label —
   but the popup still opens), a pick, and Tab with no highlight are browser questions. */
import { msg } from '../i18n/messages';
import type { SuggestionItem } from '../models/SuggestionItem';
import { splitSnippet } from '../features/search/snippet';

/* P8 ROW `R8.3` GROUP A (2026-11-07, the owner's report "There is still a 'Search notes...' place holder that is not
   translated for french"): the box's own hint is a row of `src/i18n/messages.ts` now -- `search.bar.placeholder.copy`,
   `R2`'s suffix, asked as the box is drawn -- and it is the ONLY word this component prints: everything else comes
   from the props it is handed or from Quasar's language pack, which `src/i18n/locale.ts` swaps on a press.
   `msg` joins the setup return below because an Options-API template reaches a function only through that list. */

/** The half of QSelect's public API this component calls. `updateInputValue` is exposed on the component
 *  proxy at QSelect.js:1857-1873 and defined at :1261-1273; its SECOND argument is the one that matters here
 *  — `if (!noFiltering) filter(val)` (:1271) — calling it with one argument re-fires the filter, which re-opens
 *  the popup the pick has just closed (:1317-1338) and fires a second search. Named structurally rather than
 *  as `any`: `no-explicit-any` has been `error` since `P4.7` (D9). */
type QSelectApi = {
  updateInputValue: (val: string, noFiltering?: boolean) => void;
};

/** The `doneFn` of Quasar's `on-filter` (its declared type is `(inputValue, doneFn, abortFn)`; matching it is
 *  what the TS2322 in typecheck was). Quasar renders what the handler leaves in `options`, so `update` must
 *  always be called: not calling it leaves `innerLoading` true. The callback is where a caller would rewrite
 *  its OWN options — ours belong to `useSearch`, so this component hands back a function with nothing to
 *  rewrite, which also clears TS2554: Quasar's declared `callbackFn` is not optional, so a bare `update()`
 *  is a type error even though Quasar treats a missing callback as fine (`if (typeof fn === 'function') fn()`,
 *  :1317). */
type FilterDone = (callbackFn: () => void, afterFn?: (ref: unknown) => void) => void;

const NO_OPTIONS_TO_SET = () => undefined;

export default defineComponent({
  name: 'SearchBar',

  props: {
    modelValue: {
      type: String,
      required: true,
    },

    filteredSuggestions: {
      type: Array as PropType<SuggestionItem[]>,
      default: () => [],
    },

    getIcon: {
      type: Function as PropType<(item: SuggestionItem) => string>,
      required: true,
    },
  },

  emits: ['update:modelValue', 'search', 'select'],

  setup(props, { emit }) {
    const searchSelect = ref<QSelectApi | null>(null);

    /* The q-select model, NOT the search text: `modelValue` (the typed text) stays the parent's. It is written
       by v-model and cleared again in `onPick`, so the field never keeps a chip and no row stays highlighted
       from one pick to the next. `hide-selected` is belt-and-braces on top of it (getSelection :1061). */
    const picked = ref<SuggestionItem | null>(null);

    const asSuggestion = (opt: unknown): SuggestionItem => opt as SuggestionItem;

    const onFilter = (val: string, update: FilterDone) => {
      // the emit guard is load-bearing, see the note above: a popup opened by a click is not a new query
      if (val !== props.modelValue) {
        // order is load-bearing too
        emit('update:modelValue', val);
        emit('search', val);
      }
      update(NO_OPTIONS_TO_SET);
    };

    /** Put the parent's text back into the field Quasar owns. `noFiltering = true` for the same reason as
     *  above: this is a display repair, not a new query. */
    const restoreText = () => {
      if (props.modelValue !== '') {
        searchSelect.value?.updateInputValue(props.modelValue, true);
      }
    };

    const onPick = (item: SuggestionItem | null) => {
      if (item === null) return; // Esc and an empty payload must not emit a select
      emit('select', item);
      picked.value = null;
      // Quasar cleared the display text on the pick (:627-631); the typed text survives, as it did with the
      // q-input. nextTick lands after Quasar's own write and after the popup close.
      nextTick(restoreText);
    };

    const onBlur = () => {
      // nextTick, not the handler itself: use-field emits 'blur' before the reset it then runs (:525 / :528)
      nextTick(restoreText);
    };

    return {
      msg, // `R8.3` GROUP A: the one ask this file's template makes
      searchSelect,
      picked,
      asSuggestion,
      onFilter,
      onPick,
      onBlur,
      /** The template renders a snippet as plain parts; the one that reads the markers is `useSearch`'s (see above). */
      snippetParts: splitSnippet,
    };
  },
});
</script>
