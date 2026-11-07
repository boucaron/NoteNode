<script setup lang="ts">
import { useRouter } from 'vue-router';

import { msg } from '../i18n/messages';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const sessionStore = useSessionStore();

// P3.1 (decision D14): src/views/Login.vue is deleted - it was orphaned dead code (no /login
// route in src/router/index.ts, no import anywhere in src) and it could not authenticate anyway:
// its onLogin() waited 1s and pushed ?redirect. The only real login entry point is the backend
// session bootstrap - the same call the router guard makes when /api/check-auth fails
// (src/router/index.ts). An anonymous browser GET to ${BACKEND_URL}/check-auth is answered
// 302 -> /oauth2/authorization/keycloak (gotcha G18) and Keycloak returns the browser to the
// 'redirect' target when the OIDC flow completes.
function goLogin() {
  sessionStore.redirectToLogin(`${window.location.origin}/browse`);
}

function goHelp() {
  // Comment-only follow-up (post-P3): the text here used to say "/help has no route yet (the
  // catch-all NotFoundPage answers it) - the real /help page is PR-3.2". That was written in
  // 57f116e (PR-3.1) and superseded two commits later by 02cda91 (PR-3.2): /help IS a real route
  // (src/views/HelpPage.vue, registered in src/router/index.ts), so this push resolves.
  router.push('/help');
}
</script>

<template>
  <!-- P8 ROW `R8.3` GROUP A (2026-11-07, the owner's report "There is still a 'Search notes...' place holder that is not
       translated for french", his letter "B" naming the whole of group A): every word below is asked from
       `src/i18n/messages.ts`. `<script setup>` hands an imported name to the template by itself, which is why this file
       needs no `setup` return list -- unlike the Options-API components this tranche also moved. TWO of the four asks REUSE
       rows the dictionary already held: `help.button.login.label` (the word the Help page's own button asks) and
       `menu.group.help.label` (the `Help` menu group's own heading), because one word printed by two screens is one row
       (`R3`'s ruling). FINDING, not fixed: the picture below carries NO `alt` attribute at all -- adding words here would be
       writing new copy, which is the owner's call. -->
  <div class="column items-center q-pa-md q-mt-md" style="min-height: 90vh">
    <q-card flat bordered class="full-width">
      <q-card-section>
        <div class="text-h5 text-center">{{ msg('home.welcome.title.label') }}</div>
      </q-card-section>

      <q-card-section class="column items-center">
        <img src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg" class="login-image" />

        <p class="q-mt-md">{{ msg('home.body.copy') }}</p>

        <q-btn class="q-mt-md" :label="msg('help.button.login.label')" icon="login" color="primary" @click="goLogin" />

        <q-btn
          class="q-mt-sm"
          :label="msg('menu.group.help.label')"
          icon="help"
          color="secondary"
          flat
          @click="goHelp"
        />
      </q-card-section>
    </q-card>
  </div>
</template>

<style scoped>
.login-image {
  width: 25vw;
  max-width: 50dvh;
  object-fit: contain;
}
</style>
