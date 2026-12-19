<template>
  <q-layout view="hHh lpR fFf">
    <!-- Main page content -->
    <q-page-container class="column">
      <!-- router-view will render your page (home, notes, etc.) -->
      <router-view class="fit" />
    </q-page-container>

    <!-- NEW 2026-10-25 - the refusal dialog, rendered here and not inside a view because the refusal it answers is
         not a view's problem: every address of the backend except the login path now refuses a signed-in caller who
         does not hold the role the gate asks for, whatever screen the caller was on when it happened. The open flag
         is written by the one axios instance (`src/api/client.ts` -> `src/api/permissionRefusal.ts`) and read here.
         The two buttons are your ruling of 2026-10-25, and this file is where they are handed to the session store:
         log out, or try to log in again. -->
    <NotAuthorizedDialog
      :model-value="permissionRefusalVisible"
      :detail="permissionRefusalDetail"
      @update:model-value="closeWhenHidden"
      @logout="logOutFromRefusal"
      @log-in-again="logInAgainFromRefusal"
    />

    <!-- P3.1 (decision D7): the footer is deleted, not restored.
         src/components/Footer.vue was unreferenced dead code (this template line was commented
         out, so its import was dead and eslint flagged it), and its GitHub button used
         icon="mdi-github" - an icon from @quasar/extras/material-design-icons, which main.ts
         does not import (only material-icons), so the glyph would not have rendered.
         It is recoverable from git history (deleted in the P3.1 commit). -->
  </q-layout>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

import NotAuthorizedDialog from './components/NotAuthorizedDialog.vue';
import { useSessionStore } from './stores/session';
import { closePermissionRefusal, permissionRefusalDetail, permissionRefusalVisible } from './api/permissionRefusal';

export default defineComponent({
  name: 'App',
  components: { NotAuthorizedDialog },
  setup() {
    // The session store is kept as the one owner of both backend navigations a refused caller can take: it already
    // holds the backend base read from the local env file, and it already holds the login path, so this file adds no
    // URL of its own - which is what the test pin in NotAuthorizedDialog.test.ts checks by name.
    const sessionStore = useSessionStore();

    return {
      permissionRefusalVisible,
      permissionRefusalDetail,
      // The dialog is persistent, so this is the only path that ever closes it: Quasar telling us it is gone.
      closeWhenHidden: (visible: boolean) => {
        if (!visible) {
          closePermissionRefusal();
        }
      },
      logOutFromRefusal: () => {
        closePermissionRefusal();
        sessionStore.logout();
      },
      logInAgainFromRefusal: () => {
        closePermissionRefusal();
        sessionStore.redirectToLogin(window.location.href);
      },
    };
  },
});
</script>

<style>
:root {
  --app-font-size: 1rem;
  font-size: var(--app-font-size);
}
/* 1️⃣ Global root */
html,
body {
  height: 100%;
  margin: 0;
  overflow: hidden; /* 🚨 remove global scroll */
}

/* 2️⃣ App container fills viewport and uses column flex */
#app {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0; /* allow nested flex scrolling */
}

/* 3️⃣ Quasar layout & page container also column + full height */
.q-layout,
.q-page-container {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-height: 0; /* critical for nested scrolls */
}

/* 4️⃣ router-view or fit class: fill remaining space & allow scroll inside children */
.router-view,
.fit {
  flex: 1 1 auto;
  min-height: 0; /* allow children to scroll */
  display: flex;
  flex-direction: column;
  overflow: hidden; /* prevent outer scroll */
}

/* 5️⃣ Main content scrollable area */
.main-content {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto; /* scroll only inside main content */
}

/* 6️⃣ The assistant placeholder (D-4, found by the P4.2 browser pass and reported as "white on white").
   It used to carry Quasar's near-white background utility class (measured in the built CSS as
   `background:#f5f5f5 !important`) while its two <p> tags carried no colour of their own - so their colour
   came from the mode, and Quasar's dark mode says `body.body--dark { color: #fff }`. Dark mode therefore
   rendered white text on a near-white panel.
   The panel now declares BOTH sides of the contrast, once, in both modes. Here rather than inside each
   layout component's own <style scoped>: both layouts render the same placeholder, and two scoped copies
   are two rules that can drift apart - the exact mistake P3.1 removed with MenuList. This block is NOT
   scoped, which is also why it can key on the class Quasar's Dark plugin puts on <body>; the day/night
   rules that sit inside Browse.vue's scoped block cannot match the document element at all. */
.assistant-panel {
  background: #f5f5f5;
  color: #1d1d1d; /* Quasar's own dark surface colour, used as the light-mode text colour */
}

body.body--dark .assistant-panel {
  background: #1d1d1d; /* --q-dark */
  color: #f5f5f5;
}

/* 7️⃣ A selected tree node.
   WHY THIS BLOCK EXISTS (D-9, reported by you as "the selection is no more visible"): Quasar's own cue for a selected
   QTree node is a LABEL colour and nothing else (`QTree.sass:84`, `.q-tree__node--selected .q-tree__node-header-content
   { color: $grey }`), which is too little in a tree you are scanning. So this block adds the row's own WASH. It
   is unscoped for the same reason block 6️⃣ is: both layouts render this tree, and two scoped copies are two rules that
   drift - and being unscoped is also what lets every rule here key on the class Quasar's Dark plugin puts on <body>
   (`Dark.js:38-39`: `body--dark` or `body--light`).

   THE DOM, READ OUT OF QUASAR 2.35.1 RATHER THAN INFERRED FROM THE BUNDLE - this is what the selectors must match:
   `q-tree__node--selected` goes on THE HEADER ELEMENT ITSELF - `QTree.js:1234-1238` builds one class list,
   'q-tree__node-header relative-position row no-wrap items-center q-focusable' + (m.link ? …) + (m.selected
   ? ' q-tree__node--selected' : '') + (m.disabled ? …) - and the wrapper above it (`QTree.js:1399-1408`) carries only
   `q-tree__node q-tree__node--parent|child`. `q-tree__node--selected` occurs ONCE in the whole of `QTree.js`. The label
   div is a CHILD of that header (`QTree.js:1343-1347`), and a parent's children are NOT inside its header at all - they
   hang in `.q-tree__node-collapsible > .q-tree__children` (`QTree.js:1413-1432`), siblings of it.
   (Re-taken 19 Dec 2026, 0 word above rewritten: the installed Quasar is 2.36.0 -- package.json:25 -- and in
   its QTree.js the same class list answers :1256-1259, the parent/child wrapper :1424-1426, the label div
   :1373 and the collapsible/children pair :1437 / :1446; `q-tree__node--selected` still occurs ONCE in the
   whole file. The numbers above stand as the readings of the installed 2.35.1 of the day.)

   THE ERROR THIS ASK FOUND IN THIS APP'S OWN CSS, NAMED IN FULL: the wash was written
   `.q-tree__node--selected > .q-tree__node-header` - a HEADER INSIDE a selected element - and the selected element IS
   the header. That declaration matched NOTHING, in either mode, from D-9 to now. It sat in `dist` the whole time,
   and an earlier session read it back out of the minified bundle and took its PRESENCE for proof that it painted;
   presence in a bundle proves only that a rule was compiled. So the only thing this block has ever changed on screen is
   the label - which is exactly what you kept describing: ask 32's "the selected color for the selected node is blue",
   ask 33's "use a darker blue", and this ask's "the selected item in a list is having a nice highlight". The notes
   table's highlight has worked all along, because QTable paints its wash on the row's own cells. THE FIX: the wash is
   keyed `.q-tree__node-header.q-tree__node--selected` now - the one element that carries both classes - in both modes.
   ASK 35 (2026-10-28), your words: "Remove the blue selector on the left when the element is selected in the tree, it is
   ugly" - THE INSET BAR IS OUT, in both modes. It was written for D-9 on the assumption that a wash alone was not
   enough, and it had never painted, so nobody had ever seen it; seen now, you rejected it. The wash is the marker, which
   is what the notes table has always done, and the label colour is what D-9 actually needed. A live reading is still
   owed: the wash is new to the eye as well as to the file.

   WHERE THE COLOURS COME FROM (ask 34, your words: "The selected item in a list is having a nice highlight and color,
   can you replace the blue used for the tree selection and use that instead ?" then "I mean for the day variant !" -
   and, on the rule itself, "body:not(.body--dark) .q-tree__node--selected .q-tree__node-header-content --> this one to
   update"). THE LIST IS THE NOTES TABLE, measured: Quasar puts an overlay in every body cell (`QTable.sass`: `td:before`
   hover, `td:after` selected) and switches the selected row's on with `q-table tbody tr.selected td:after { content: '' }`;
   the day colour is `$table-selected-background` = `rgba(0, 0, 0, 0.06)` (built CSS: `q-table tbody td:after{background:
   #0000000f}`), the night colour is `$table-dark-selected-background` = `rgba(255, 255, 255, 0.10)` (reached because
   `QTable.js:173` follows the Dark plugin when `dark` is unset). Its ONE colour is the tick: `selection="single"` makes
   QTable draw a `QCheckbox` (`QTable.js:532`) and `.q-checkbox__inner--truthy { color: var(--q-primary) }` = #1976d2.
   The row's text is never recoloured and it has no bar. So a selected note row is a hue-free 6% wash plus this app's own
   blue, and the day half of the tree is now painted with those two and no more.

   THE HISTORY OF THE BLUE, kept because it is the reason the values are what they are: ASK 32 (night) moved the label
   lighter on Quasar's ramp after rejecting neutrals outright ("Revert it is crap, use a lighter blue instead") -
   `#90caf9` label over a 14% wash in that label's hue, `#64b5f6` bar since OUT by ask 35. ASK 33 (day) moved it
   darker, twice, to `#0d47a1` / `#08306b` - ask 34 reversed that back onto the app's blue, so the day wash is hue-free
   while the night wash keeps its hue, and #1976d2 on a light panel is about 4.6:1 where ask 33's label was 8.6:1. The
   day label rule is WRITTEN OUT, in your spelling (`color: var(--q-primary) !important`) rather than left to
   `.text-primary { color: var(--q-primary) !important }`, which `TreePanel.vue`'s `selected-color="primary"` hands the
   selected node's label (`QTree.js:184` gives `color` no default, `:302-305` turns it into the class).

   HOW THE TWO LABEL RULES WIN: an `!important` against an `!important` falls to specificity - three classes plus an
   element here against `.text-primary`'s one - and both outrank Quasar's non-`!important` label colours (`#000` light
   tree, `$grey` = #9e9e9e for a selected node's content, `#fff` under `q-tree--dark`, `QTree.js:276`). Day and night
   never compete: `body:not(.body--dark)` matches in exactly one mode, `body.body--dark` in the other, including the
   moment before the Dark plugin puts a mode class on <body>, so no fallback rule is needed.

   WHAT ELSE THIS REACHES, because the block is unscoped: every `q-tree` in the app. `TreePanel.vue`'s is the one you
   look at. `src/features/note/MoveNoteDialog.vue:13` carries neither `selected-color` nor `color`, so until ask 34 its
   selected label was Quasar's grey and its wash had never painted at all; it now gets the same wash and the same label
   rule as the browse tree.

   CSS IS INVISIBLE to typecheck / lint / format / test / build and to the backend capture pair. What proves this landed:
   the rules verbatim in `dist/assets/index-*.css` AND your reading of the tree in the browser - and, after this ask, the
   distinction between those two. */

/* THE DAY PAIR (ask 34, then ask 35 took the bar out): the notes table's own selected-row colour, byte for byte, for the
   wash, and the notes table's own selection colour - `var(--q-primary)` = #1976d2, the blue its tick carries - for the
   label. "Remove the blue selector on the left when the element is selected in the tree, it is ugly" - the 3px inset bar
   is GONE here and in night mode. A selected note row and a selected tree node now paint the same two things. */
body:not(.body--dark) .q-tree__node-header.q-tree__node--selected {
  background: rgba(0, 0, 0, 0.06);
}

body:not(.body--dark) .q-tree__node--selected .q-tree__node-header-content {
  color: var(--q-primary) !important;
}

/* THE NIGHT PAIR (ask 32's colours, kept; its selector fixed and its bar taken out by ask 35, same as day). */
body.body--dark .q-tree__node-header.q-tree__node--selected {
  background: rgba(144, 202, 249, 0.14);
}

/* The label. `!important` here is not a styling choice: it is what it takes to answer an `!important`
   (`.text-primary { color: var(--q-primary) !important }`), and Quasar puts that class on the selected node's
   header content because of the `selected-color` prop this app hands the tree. Blue-3 (`#90caf9`) rather than the
   `var(--q-primary)` = #1976d2 the day mode uses since ask 34 - ask 32's lighter pair, kept. */
body.body--dark .q-tree__node--selected .q-tree__node-header-content {
  color: #90caf9 !important;
}
</style>
