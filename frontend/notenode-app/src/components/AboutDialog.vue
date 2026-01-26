<template>
  <q-dialog v-model="model">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">
        About NoteNode
      </q-card-section>

      <q-card-section>
        <div class="text-center">
          <img
            alt="NoteNode Logo"
            src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg"
            class="about-logo"
          />
        </div>
        <p>User: {{ user }}</p>
        <p><strong>NoteNode</strong> is an advanced note-taking application.</p>
        <p>Version: 0.0.0</p>
        <p>Created by: Julien BOUCARON</p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Close" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
    import { defineComponent, computed } from 'vue'

    export default defineComponent({
    name: 'AboutDialog',

    props: {
        modelValue: { type: Boolean, required: true },
        user: { type: String, required: true }
    },

    emits: ['update:modelValue'],

    setup(props, { emit }) {
        const model = computed({
        get: () => props.modelValue,
        set: (v: boolean) => emit('update:modelValue', v)
        })

        return { model }
    }
    })
</script>


<style scoped>
  /* Scoped CSS for Home Page */


    .about-logo {
        width: 360px;      /* Set the desired width */
        height: auto;      /* Maintain aspect ratio */
        display: block;    /* Prevent any inline display issues */
        margin-bottom: 16px; /* Optional: Add some margin below the image */
    }

</style>