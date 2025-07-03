<script setup lang="ts">
import { useSessionStore } from "../stores/session";
import { watch, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import Dialog from "primevue/dialog";
import Button from "primevue/button";

const sessionStore = useSessionStore();
const router = useRouter();

// ✅ Use storeToRefs to keep reactivity
const { isSessionExpiringSoon, isSessionExpired, countdown } = storeToRefs(sessionStore);
const visible = isSessionExpiringSoon;

// Watch for session expiration
watch(isSessionExpired, (expired) => {
  if (expired) {
    visible.value = true;
  }
});

function onExtendSession() {
  visible.value = false;

  const currentUrl = window.location.href;  // Get the full URL including domain, path, and query params
  sessionStore.refreshToken(currentUrl); 

  sessionStore.resetSession();
}

function onReLogin() {
  visible.value = false;
  
    // Get the current route and pass it to the redirect function
    // const currentUrl = router.currentRoute.value.fullPath;
    // Get the full URL of the current page from the window object
    const currentUrl = window.location.href;  // Get the full URL including domain, path, and query params

    sessionStore.redirectToLogin(currentUrl); // Pass current URL for redirection

}

// Cleanup on unmount
onUnmounted(() => {
  sessionStore.resetSession();
});
</script>

<template>
  <Dialog v-model:visible="visible" header="Session Expiring Soon" modal>
    <p v-if="!isSessionExpired">
      Your session will expire in <strong>{{ countdown }}</strong> seconds.
    </p>
    <p v-else>Your session has expired. Please log in again.</p>

    <template #footer>
      <Button
        v-if="!isSessionExpired"
        label="Extend Session"
        icon="pi pi-refresh"
        @click="onExtendSession"
      />
      <Button v-else label="Re-login" icon="pi pi-sign-in" @click="onReLogin" />
    </template>
  </Dialog>
</template>
