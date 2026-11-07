<template>
  <q-dialog v-model="model">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6"> {{ headline }} </q-card-section>

      <q-card-section>
        <p v-if="!refusal">{{ msg('dialog.networkError.body.copy') }}</p>

        <p v-if="!refusal">
          {{ msg('dialog.networkError.messageLabel.label') }}<br />
          {{ message }}
        </p>

        <p v-if="refusal">{{ message }}</p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { failureFrameKind } from '../api/revisionAdoption';
import { msg } from '../i18n/messages';

/**
 * THE TWO FRAMES (2026-10-31, docs/P5-PLAN.md section 2 item 26, your word "Allowed to do variant B").
 *
 * Until this file grew the second frame it drew ONE frame for every failure: the heading `Network Error` and the line
 * "A network error occurred". That is a claim about transport, and since 2026-10-31 nine refusals reached a user under
 * it - item 26's five move refusals (loop, the moved folder marked, the destination marked, a root, the note marked)
 * and the save / rename / delete refusals of P5.7 and item 28, all of them answers carrying a sentence. Measured live
 * on 2026-10-31, in the browser, with the ROOT move refused: the request answered `409` and the screen drew
 * `Network Error` / `A network error occurred` / `Error Message: This folder is a root of the tree and cannot be moved…`.
 * `src/features/trash/useTrashPanel.ts` has said since 2026-10-26 that this dialog "is for a request that got no
 * answer", and `src/components/RestoreRefusalDialog.vue` was built the way it was because of that sentence - a 409 IS an
 * answer. This file is the move that claim asked for.
 *
 * WHICH FRAME IS NOT DECIDED HERE, and that is the point of the design. `src/api/revisionAdoption.ts` owns the question
 * (did the answer carry a sentence, read off `detail` - the same reading `refusalSentence` already does) and
 * `src/api/client.ts`'s one response interceptor writes the answer for every failure this SPA can have, before any
 * `catch` runs. This component reads that value and draws one of two frames. A caller cannot ask for a frame, which is
 * why nine `showNetworkErrorDialog` hand-offs and the five test files that pin their shape did not have to change: the
 * frame is a fact about the answer, not an option of the call site.
 *
 * WHAT THIS FILE INVENTS is exactly one word - the headline `Refused`. Not the sentence under it: a refusal's own words
 * arrive as the `message` prop and are printed verbatim, with nothing added under them (your word of 2026-10-28 on
 * `RestoreRefusalDialog.vue`, "what the fuck is this sentence in the dialog, remove this crap", pinned in
 * `src/components/RestoreRefusalDialog.test.ts` as one `<p>` and not two). The `noAnswer` frame prints the shipped
 * `Network Error` heading and the shipped `A network error occurred` / `Error Message:` lines, byte for byte as they
 * were before this change, so a request that really got no answer reads exactly as it has always read.
 *
 * THE SHAPE IS STILL THE ONE `RestoreRefusalDialog.vue` and `src/components/PropertiesDialog.vue` borrow - one popup,
 * the 600px / 95vw card, the right-aligned actions, one `Close` through Quasar's own `v-close-popup`, no emit, no
 * store, no request. Those borrowed fragments are counted in `src/components/RestoreRefusalDialog.test.ts` and
 * `src/components/PropertiesDialog.test.ts` and they are unchanged here.
 */

// Typed props
const props = defineProps<{
  modelValue: boolean;
  message: string;
}>();

// Typed emit
const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

/** The kind of the failure this dialog is opening for - read, never decided here. `refusal` means an answer arrived and
 *  carried a sentence; anything else, including the initial value, is the frame this file has always drawn. */
const refusal = computed(() => failureFrameKind.value === 'refusal');

/** The only copy this component chooses between. Everything under a headline is either shipped wording or the
 *  backend's own sentence. */
const headline = computed(() =>
  refusal.value ? msg('dialog.networkError.refused.label') : msg('dialog.networkError.title.label'),
);

// v-model proxy
const model = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
});
</script>
