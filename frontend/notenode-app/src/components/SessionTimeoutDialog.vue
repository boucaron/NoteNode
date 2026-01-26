<script setup lang="ts">
import { useSessionStore } from "../stores/session";
import { watch, onUnmounted, ref } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { useQuasar } from "quasar";

const $q = useQuasar();
const sessionStore = useSessionStore();
const router = useRouter();

// Keep reactivity
const { isSessionExpiringSoon, isSessionExpired, countdown } = storeToRefs(sessionStore);

// `visible` replaces PrimeVue v-model state
const visible = ref(false);

// Open dialog when session is expiring soon
watch(isSessionExpiringSoon, (soon) => {
  visible.value = soon;
});

// Also watch hard expiration
watch(isSessionExpired, (expired) => {
  visible.value = expired;
});

function onExtendSession() {
  visible.value = false;
  const currentUrl = window.location.href;
  sessionStore.refreshToken(currentUrl);
  sessionStore.resetSession();
  $q.notify({ message: "Session extended.", icon: "timer", color: "positive" });
}

function onReLogin() {
  visible.value = false;
  const currentUrl = window.location.href;
  sessionStore.redirectToLogin(currentUrl);
  $q.notify({ message: "Redirecting to login...", icon: "logout", color: "warning" });
}

// Cleanup on unmount
onUnmounted(() => {
  sessionStore.resetSession();
});
</script>

<template>
  <q-dialog v-model="visible" persistent>
    <q-card class="q-pa-md" style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">
        Session Expiring Soon
      </q-card-section>

      <q-card-section>
        <p v-if="!isSessionExpired">
          Your session will expire in <strong>{{ countdown }}</strong> seconds.
        </p>
        <p v-else>
          Your session has expired. Please log in again.
        </p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md"
          v-if="!isSessionExpired"
          label="Extend Session"
          icon="refresh"
          color="primary"
          flat
          @click="onExtendSession"
        />
        <q-btn dense size="md"
          v-else
          label="Re-login"
          icon="login"
          color="negative"
          flat
          @click="onReLogin"
        />
      </q-card-actions>
      </q-card>    
    </q-dialog>  
</template>
