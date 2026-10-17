<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

async function onLogin() {
  // Simulated login delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // No session reset here: src/stores/session.ts on this branch exposes only redirectToLogin.
  // The session-timeout/reset story lives on branch wip/auth-session (SessionTimeoutDialog.vue,
  // cookieTools.ts) and is decided in P3.2 - calling a method the store does not have (TS2339)
  // was never a working feature, it was a compile error waiting to happen.

  // Redirect to last URL or home
  const redirectUrl = (route.query.redirect as string) || "/";
  router.push(redirectUrl);
}
</script>

<template>
  <div class="q-pa-lg column items-center">
    <h2>Login Page</h2>

    <q-btn
      class="q-mt-md"
      label="Login"
      icon="login"
      color="primary"
      @click="onLogin"
    />
  </div>
</template>
