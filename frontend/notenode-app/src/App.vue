<template>
  <!-- Top-level container -->
  <div id="app" class="q-pa-md column fit">

    <!-- Global session timeout dialog -->
    <SessionTimeoutDialog />

    <!-- Route content -->
    <router-view />

    <!-- Global footer -->
    <Footer />
  </div>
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
</style>
