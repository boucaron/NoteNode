 <script setup lang="ts">
// import HelloWorld from './components/HelloWorld.vue'
</script>


<template>
  <div id="app" class="grid">
      <!-- Optionally add a global layout here like a Navbar, Footer, or Sidebar -->

      <!-- PrimeVue's Navbar can be added here if needed -->
      <!-- <Navbar /> -->

      <!-- The router view is where the matched route component will be injected -->
      <div class="col-12">
      <router-view></router-view>

      <!-- Optionally add a Footer here -->
      <Footer />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
// import Navbar from '@/components/layout/Navbar.vue';  // Assuming you have a Navbar component
import Footer from './components/Footer.vue';  // Assuming you have a Footer component

export default defineComponent({
  name: 'App',
  components: {
    Footer
  }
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