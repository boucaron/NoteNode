<template>
    <div class="footer p-d-flex p-jc-center p-ai-center p-p-3 p-mt-5">
      <span>&copy; 2025 NoteNode All Rights Reserved.</span>
    </div>
    <div class="p-d-flex p-jc-center ">
      <Button
        label="GitHub"
        icon="pi pi-github"
        class="p-mt-2 p-button-outlined"
        @click="goToGitHub"
      />
    </div>
  </template>
  
<script lang="ts">

import { defineComponent } from 'vue'; // Import Vue's Composition API
import Button from 'primevue/button'; // PrimeVue Button component

export default defineComponent({
  name: 'Footer',
  components: {    
      Button
    },
  setup() {
    // Function to open the GitHub repository in a new tab
    const goToGitHub = () => {
      window.open('https://github.com/boucaron/NoteNode', '_blank'); // Update with your GitHub URL
    };

    return {
      goToGitHub,
    };
  },
});
</script>


  <style scoped>
  .footer {
    background-color: #333;
    color: #fff;
    font-size: 0.9rem;
  }  
  </style>