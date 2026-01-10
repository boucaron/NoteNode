<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import { useSessionStore } from "../stores/session";

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

async function onLogin() {
  // Simulated login delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Reset session timer
  sessionStore.resetSession();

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
