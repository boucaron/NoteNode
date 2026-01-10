<template>
  <div class="q-pa-lg flex flex-center" style="min-height: 90vh;">
    <q-card class="q-pa-md" style="width: 100%; max-width: 600px;">
      <q-card-section class="text-h6 text-center">
        Nothing to see here
      </q-card-section>

      <q-card-section class="flex flex-center column">
        <img
          src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg"
          class="nf-image q-mb-md"
          alt="Not found"
        />
        <p class="text-center">
          NoteNode: Sorry, unknown page.
        </p>
      </q-card-section>
    </q-card>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'NotFoundPage'
})
</script>

<style scoped>
.nf-image {
  width: 25vw;
  max-width: 50dvh;
  object-fit: contain;
}
</style>
