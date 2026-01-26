<template>
  <div class="q-pa-md q-mt-xl flex flex-center column">

    <div class="q-pa-sm text-white text-center footer">
      © 2025-2026 NoteNode — All Rights Reserved
    </div>

    <q-btn
      class="q-mt-sm"
      outline
      icon="mdi-github"
      label="GitHub"
      dense size="md"
      @click="goToGitHub"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'Footer',
  setup() {
    const goToGitHub = () => {
      window.open('https://github.com/boucaron/NoteNode', '_blank')
    }

    return { goToGitHub }
  }
})
</script>

<style scoped>
.footer {
  background-color: #333;
  font-size: 0.9rem;
  width: 100%;
}
</style>
