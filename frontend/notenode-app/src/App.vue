<template>
  <div id="app" class="grid">
      <!-- Optionally add a global layout here like a Navbar, Footer, or Sidebar -->

      <!-- PrimeVue's Navbar can be added here if needed -->
      <!-- <Navbar /> -->

      <!-- The router view is where the matched route component will be injected -->
      <div class="col-12">
      <SessionTimeoutDialog />
      <router-view></router-view>
      <Toast/>

      <!-- Optionally add a Footer here -->
      <Footer />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted } from "vue";
import Footer from "./components/Footer.vue"; // Assuming you have a Footer component
import SessionTimeoutDialog from "./components/SessionTimeoutDialog.vue";
import { useSessionStore } from "./stores/session";

export default defineComponent({
  name: "App",
  components: {
    Footer,
    SessionTimeoutDialog, // Ensure this component is registered if used
  },
  setup() {
    const sessionStore = useSessionStore();

    // Start session timeout (e.g., 30 min) when component is mounted
    onMounted(() => {
      sessionStore.startSessionTimer(30 * 60 * 1000);
    });

    return { sessionStore };
  },
});
</script>

<style>
/* Add global styles if necessary */
/* Root-level CSS variable */
:root {
  --app-font-size: 1rem; /* Default font size */
  font-size: var(--app-font-size);
}
</style>