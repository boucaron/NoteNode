<template>
  <q-layout view="hHh lpR fFf">
    <!-- Main page content -->
    <q-page-container class="column">
      <!-- router-view will render your page (home, notes, etc.) -->
      <router-view class="fit" />
    </q-page-container>

    <!-- The refusal dialog is rendered here, not inside a view: every backend address except the login path refuses a
         signed-in caller missing the required role, whatever screen they were on. The open flag is written by the
         axios instance (`src/api/client.ts` -> `src/api/permissionRefusal.ts`) and read here; the two ruled buttons
         (log out / log in again) are handed to the session store. -->
    <NotAuthorizedDialog
      :model-value="permissionRefusalVisible"
      :detail="permissionRefusalDetail"
      @update:model-value="closeWhenHidden"
      @logout="logOutFromRefusal"
      @log-in-again="logInAgainFromRefusal"
    />

    <!-- P3.1 (decision D7): the footer is deleted, not restored. Footer.vue was unreferenced dead code and its
         icon="mdi-github" glyph could never render (main.ts imports only material-icons). Recoverable from git
         history. -->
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
    // The session store owns both backend navigations a refused caller can take (it holds the backend base and the
    // login path), so this file adds no URL of its own - pinned by NotAuthorizedDialog.test.ts.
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

/* 6️⃣ The assistant placeholder (D-4, white-on-white fix): the panel declares BOTH sides of the contrast, once, in
   both modes. Unscoped because both layouts render the same placeholder (scoped copies drift) and only an
   unscoped block can key on the Dark plugin's class on <body>. */
.assistant-panel {
  background: #f5f5f5;
  color: #1d1d1d; /* Quasar's own dark surface colour, used as the light-mode text colour */
}

body.body--dark .assistant-panel {
  background: #1d1d1d; /* --q-dark */
  color: #f5f5f5;
}

/* 7️⃣ A selected tree node (D-9). Quasar's only selection cue is a label colour (`QTree.sass:84`), so this block adds
   the row's own wash, keyed `.q-tree__node-header.q-tree__node--selected`: in Quasar's DOM the selected class sits on
   the header element itself, so the old descendant selector `.q-tree__node--selected > .q-tree__node-header` matched
   nothing. Unscoped like block 6️⃣: it reaches every q-tree and keys on the Dark plugin's body class. Colours copy
   the notes table's selected row (ask 34: hue-free wash + `var(--q-primary)` label); ask 35 removed the inset bar in
   both modes. Day/night never compete: each rule matches in exactly one mode. */

/* THE DAY PAIR (ask 34; ask 35 removed the bar): the notes table's exact selected-row wash colour, and its
   selection colour `var(--q-primary)` = #1976d2 for the label. A selected note row and tree node now paint the
   same two things. */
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

/* The label. `!important` answers Quasar's own `!important` `.text-primary`, which the `selected-color` prop puts
   on the header content. Blue-3 `#90caf9`: ask 32's lighter night pair, kept. */
body.body--dark .q-tree__node--selected .q-tree__node-header-content {
  color: #90caf9 !important;
}
</style>
