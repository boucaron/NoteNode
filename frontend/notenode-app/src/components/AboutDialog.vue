<template>
  <q-dialog v-model="model">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.about.title.label') }}</q-card-section>

      <q-card-section>
        <div class="text-center">
          <img alt="NoteNode Logo" src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg" class="about-logo" />
        </div>
        <p>{{ msg('dialog.about.user.label') }} {{ user }}</p>
        <p>{{ msg('dialog.about.body.copy') }}</p>
        <p>{{ msg('dialog.about.version.label') }}</p>
        <p>{{ msg('dialog.about.author.label') }}</p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { msg } from '../i18n/messages';

export default defineComponent({
  name: 'AboutDialog',

  props: {
    modelValue: { type: Boolean, required: true },
    user: { type: String, required: true },
  },

  emits: ['update:modelValue'],

  setup(props, { emit }) {
    const model = computed({
      get: () => props.modelValue,
      set: (v: boolean) => emit('update:modelValue', v),
    });

    // `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the five strings this dialog shows are
    // asked from `src/i18n/messages.ts` at RENDER time, so the drawer's `Language` entry re-draws it. `msg` is exposed
    // for that reason and no other.
    return { model, msg };
  },
});
</script>

<style scoped>
/* Scoped CSS for Home Page */

.about-logo {
  width: 360px; /* Set the desired width */
  height: auto; /* Maintain aspect ratio */
  display: block; /* Prevent any inline display issues */
  margin-bottom: 16px; /* Optional: Add some margin below the image */
}
</style>
