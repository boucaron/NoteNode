<template>
  <!-- P8 ROW `R8.3` GROUP A (2026-11-07, the owner's letter "B" naming the whole group): the three words this page prints
       are rows of `src/i18n/messages.ts` now. The `alt` is one of them, and it is the unit the scratch census NEVER counted
       -- its attribute rule has no `alt` -- which is named in `src/i18n/messages.ts` and in the commit message rather than
       corrected in that script: an `alt` is the copy a screen reader reads, so this application asks for it like any other
       label. This component is Options-API with no state of its own, so `msg` reaches the template the same way it reaches
       `TreePanel.vue`'s -- through the `setup` return below, and nothing else is returned. -->
  <div class="q-pa-lg flex flex-center" style="min-height: 90vh">
    <q-card class="q-pa-md" style="width: 100%; max-width: 600px">
      <q-card-section class="text-h6 text-center">{{ msg('page.notFound.title.label') }}</q-card-section>

      <q-card-section class="flex flex-center column">
        <img
          src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg"
          class="nf-image q-mb-md"
          :alt="msg('page.notFound.image.label')"
        />
        <p class="text-center">{{ msg('page.notFound.body.copy') }}</p>
      </q-card-section>
    </q-card>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

import { msg } from '../i18n/messages';

export default defineComponent({
  name: 'NotFoundPage',

  /* The one name this component hands its own template, and it is not state: an Options-API template can only reach what
     `setup` returns (`TreePanel.vue` / `HistoryDialog.vue` hand `msg` up the same way). No `ref`, no `computed`, no store,
     no request -- this page still owns nothing. */
  setup() {
    return { msg };
  },
});
</script>

<style scoped>
.nf-image {
  width: 25vw;
  max-width: 50dvh;
  object-fit: contain;
}
</style>
