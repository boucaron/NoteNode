<template>
  <q-dialog v-model="model" persistent>
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6"> Not authorized </q-card-section>

      <q-card-section>
        <p>{{ detail }}</p>
        <p>
          You are signed in, but this application turns away every address for a signed-in caller whose login does not
          carry the role it gates on. Nothing you asked for was done. The two buttons below are the ways out of this
          screen: end the session, or sign in again.
        </p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Log out" @click="emit('logout')" />
        <q-btn dense size="md" flat color="primary" label="Log in again" @click="emit('logInAgain')" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * NEW 2026-10-25 - the refusal dialog, in the shape you ruled on 2026-10-25: an error dialog carrying two buttons,
 * one to log out and one to try to log in again.
 *
 * WHY IT IS `persistent`. Quasar's `persistent` refuses the click-outside and the Escape key. A dialog whose only two
 * ways out are the two actions that actually change something is the ruled shape: closing this dialog leaves the
 * caller on a screen whose every request is refused, which is not an exit. If you want the plain dismissible shape
 * instead, dropping the word `persistent` is the whole change.
 *
 * HOW IT IS DRIVEN. Like `src/components/NetworkErrorDialog.vue`, this component renders and reports; it owns no
 * store, reaches no request library and calls no navigation of its own. It emits `logout` and `logInAgain` and the
 * host that renders it (`src/App.vue`) is what hands them to `useSessionStore()`. Keeping the actions outside means
 * the dialog's own surface is two props and the two ruled actions - plus the `update:modelValue` half every Quasar
 * `v-model` binding needs, the same pair `NetworkErrorDialog.vue` declares - which is what
 * `src/components/NotAuthorizedDialog.test.ts` pins from the source, and it keeps the one owner of the backend
 * navigation the session store already is.
 *
 * WHY THE SENTENCE IS A PROP AND NOT WRITTEN HERE. `detail` is what the refused request actually carried - the gate's
 * own "Not authorized". A dialog that writes its own sentence is a second copy of a sentence the backend owns, and
 * this phase's error ruling closed exactly that. The paragraph under it is this application's own plain-English
 * explanation of what happened and what the two buttons do; it is not the backend's words and is not presented as
 * them.
 */

// Typed props
const props = defineProps<{
  modelValue: boolean;
  detail: string;
}>();

// Typed emit
const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'logout'): void;
  (e: 'logInAgain'): void;
}>();

// v-model proxy
const model = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});
</script>
