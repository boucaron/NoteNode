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
   landed is the two rule pairs verbatim in dist/assets/index-*.css, plus the user's browser check. */
.q-tree__node--selected > .q-tree__node-header {
  background: rgba(25, 118, 210, 0.14);
  box-shadow: inset 3px 0 0 var(--q-primary);
}

body.body--dark .q-tree__node--selected > .q-tree__node-header {
  background: rgba(125, 200, 255, 0.16);
}
</style>
