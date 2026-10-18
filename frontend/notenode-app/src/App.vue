<template>
  <q-layout view="hHh lpR fFf">
    <!-- Main page content -->
    <q-page-container class="column">
      <!-- router-view will render your page (home, notes, etc.) -->
      <router-view class="fit" />
    </q-page-container>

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

export default defineComponent({
  name: 'App',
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
</style>
