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

/* 7️⃣ A selected tree node (D-9, reported by the user as "the selection is no more visible").
   The root cause was the prop shape (see the comment on `selectedKey` in Browse.vue), and fixing that makes
   Quasar mark the node selected again - but Quasar's own cue for a selected QTree node is only a label
   colour change (`.text-primary` on the header content), which is a mid-blue on a dark panel and nothing
   at all on a leaf row you are scanning for. So the row itself gets a marker here: the same reason the
   assistant panel is declared once and unscoped - both layouts render this tree, and two scoped copies
   would be two rules that drift. `box-shadow` is used instead of `outline` because Quasar sets `outline:0`
   on `.q-tree__node-header` and owns the focus ring through `.q-focus-helper`.
   CSS is invisible to typecheck / lint / build / format and to the backend capture pair, so the proof this
   landed is the two rule pairs verbatim in dist/assets/index-*.css, plus the user's browser check.

   ASK 32 (2026-10-28), NIGHT MODE: your words were "For the night mode, the selected color for the selected node is
   blue ... I don't want something that hurt my [eyes], the blue used hurts"; my first answer - neutrals, no hue at all -
   was rejected outright ("Revert it is crap, use a lighter blue instead"), so the blue stayed and moved LIGHTER on
   Quasar's own blue ramp: label `#90caf9` (`text-blue-3`), bar `#64b5f6` (`text-blue-4`), wash that label's hue at 14%.
   ASK 33 (2026-10-28), DAY MODE: "use a darker blue and keep the blue you put for the night mode", then one more turn
   of the same dial - "Make it a bit darker" - so the night half below is STILL untouched and the day half moved DOWN the
   ramp twice: this app's blue is `--q-primary: #1976d2` (`text-blue-8`); the day marker first went to `#1565c0`
   (`text-blue-9`) / `#0d47a1` (`text-blue-10`) and now sits at **`#0d47a1` for the label and `#08306b` for the bar**, with
   the wash in the label's hue at 14%. Two steps below the primary on the label, three on the bar, and the bar is still
   the deeper of the two - the same relationship night mode uses (`#64b5f6` deeper than the `#90caf9` it marks). Night
   keeps its lighter pair. Symmetry by hue, not by value: the day pair sits BELOW the app's blue, the night pair above it.
   WHY ALL THREE HAD TO MOVE TOGETHER - the blue was in three places, not one:
   (1) The label: `TreePanel.vue`'s `selected-color="primary"` reaches `QTree.js:1342-1348`, which puts the colour class
   on the header content of the SELECTED node alone, spelled in the built CSS as `.text-primary { color: var(--q-primary)
   !important }`. In night mode every other label is white (`QTree.js:276` puts `q-tree--dark` on the tree, `.q-tree--dark
   .q-tree__node-header-content { color: #fff }`), so the mid-blue was the only coloured text in that tree.
   (2) and (3), THE WASH AND THE BAR: they are THIS FILE'S OWN, not the framework's. `node_modules/quasar/src/components/
   tree/QTree.sass` (Quasar 2.35.1) carries no `background` and no `box-shadow` anywhere in it - the framework's whole
   contribution to a selected tree row is three label colours (`#000` for the light tree, `$grey` = `#9e9e9e` for a selected
   node's content, `#fff` when `q-tree--dark` is on the tree) plus the `text-primary` class the `selected-color` prop brings.
   The wash and the inset bar were invented in THIS block, for D-9, which is why moving them needs nothing but this file.
   OWNED SLIP, THIS ASK: an earlier reading of this block told you the day pair and the dark override restated rules Quasar
   ships. They do not. What the built CSS actually held was `#1976d224` and `box-shadow:inset 3px 0 0 var(--q-primary)`
   exactly ONCE, plus a line reading `.body--dark … { background: #7dc8ff29 }` - and every one of those was THIS file's own
   text, seen after the bundler: `#1976d224` IS `rgba(25, 118, 210, 0.14)`, `#7dc8ff29` IS `rgba(125, 200, 255, 0.16)`, the
   declaration pair gets reordered and `inset 3px 0 0` becomes `inset 3px 0`. No file under `node_modules/quasar/` contains
   `7dc8ff` at all - measured with a recursive grep, 0 files. The count of ONE was this app's own copy, minified into a form
   that looked borrowed, and a framework rule was inferred from it. Nothing about the visual result changed - the day wash,
   the day bar and the night wash have been this app's markers since D-9 - but the claim about where they came from was wrong
   and is corrected here rather than left in the record.
   `body:not(.body--dark)` on the day pair and `body.body--dark` on the night pair is what keeps this block's own two label
   rules from ever competing with each other: each matches in exactly one mode. `!important` is needed on both labels for a
   different reason - `.text-primary` carries one (put there by `selected-color`), and Quasar's two label rules
   (`.q-tree__node--selected .q-tree__node-header-content { color: #9e9e9e }` and `.q-tree--dark
   .q-tree__node-header-content { color: #fff }`) do not; answering an `!important` takes an `!important`. The unkeyed pair
   this block used to open with is GONE rather than left behind: `body:not(.body--dark)` matches whenever `body--dark` is
   absent, including the moment before the Dark plugin (`Dark.js:38-39`) puts a mode class on `<body>`, so no fallback rule
   is needed. */

/* THE DAY PAIR (ask 33, then "Make it a bit darker"): one more step down, label and bar keeping their one-step
   gap. Label = Quasar `text-blue-10` #0d47a1; the bar is a step past the end of Quasar's blue ramp (its blue-11 to
   blue-14 are LIGHTER blues, not darker), so it is the widely used blue-1000 #08306b - named here rather than
   hidden: it is the one value in this block that is not Quasar's own. `#0d47a1` on a light panel is about 8.6:1, the
   bar about 12.8:1. */
body:not(.body--dark) .q-tree__node--selected > .q-tree__node-header {
  background: rgba(13, 71, 161, 0.14);
  box-shadow: inset 3px 0 0 #08306b;
}

body:not(.body--dark) .q-tree__node--selected .q-tree__node-header-content {
  color: #0d47a1 !important;
}

/* THE NIGHT PAIR (ask 32), kept exactly as ask 32 left it. */
body.body--dark .q-tree__node--selected > .q-tree__node-header {
  background: rgba(144, 202, 249, 0.14);
  box-shadow: inset 3px 0 0 #64b5f6;
}

/* The label. `!important` here is not a styling choice: it is what it takes to answer an `!important`
   (`.text-primary { color: var(--q-primary) !important }`), and Quasar puts that class on the selected node's
   header content because of the `selected-color` prop this app hands the tree. Blue-200 rather than the
   blue-500 the day mode uses. */
body.body--dark .q-tree__node--selected .q-tree__node-header-content {
  color: #90caf9 !important;
}
</style>
