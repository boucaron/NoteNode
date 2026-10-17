<template>
  <q-layout view="hHh lpR fFf">

    <!-- Main page content -->
    <q-page-container class="column">

      <!-- router-view will render your page (home, notes, etc.) -->
      <router-view class="fit" />

    </q-page-container>

    <!-- Footer stays fixed at bottom -->
    <!-- <Footer />-->

  </q-layout>
</template>

<script lang="ts">
import { defineComponent } from "vue";

// Footer is NOT registered: the only place it could render is the template line 13,
// and that is commented out (<!-- <Footer /> -->), so the import was dead code and eslint
// flagged it (vue/no-unused-components). src/components/Footer.vue still exists - decide in
// P3.1 whether to bring the footer back or delete the component.
export default defineComponent({
  name: "App",
});
</script>

<style>
:root {
  --app-font-size: 1rem;
  font-size: var(--app-font-size);
}
/* 1️⃣ Global root */
html, body {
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

</style>
