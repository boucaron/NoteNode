<template>
  <q-layout view="hHh lpR fFf">

    <!-- Global session timeout dialog -->
    <SessionTimeoutDialog />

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
import { defineComponent, onMounted } from "vue";
import Footer from "./components/Footer.vue";
import SessionTimeoutDialog from "./components/SessionTimeoutDialog.vue";
import { useSessionStore } from "./stores/session";


export default defineComponent({
  name: "App",
  components: {
    Footer,
    SessionTimeoutDialog,
  },
  setup() {
    const sessionStore = useSessionStore();

    onMounted(() => {
      sessionStore.startSessionTimer(30 * 60 * 1000);
    });

    return {};
  },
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
