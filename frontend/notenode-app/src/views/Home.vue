<script setup lang="ts">
import { useRouter } from 'vue-router';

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
  <div class="column items-center q-pa-md q-mt-md" style="min-height: 90vh">
    <q-card flat bordered class="full-width">
      <q-card-section>
        <div class="text-h5 text-center">Welcome to NoteNode</div>
      </q-card-section>

      <q-card-section class="column items-center">
        <img
          src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg"
          class="login-image"
        />

        <p class="q-mt-md">
          This is a simple app where you can edit, preview, and export markdown
          content.
        </p>

        <q-btn
          class="q-mt-md"
          label="Login"
          icon="login"
          color="primary"
          @click="goLogin"
        />

        <q-btn
          class="q-mt-sm"
          label="Help"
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
