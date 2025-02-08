import { defineStore } from "pinia";
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";

export const useSessionStore = defineStore("session", () => {
  const sessionTimeoutDuration = ref(5 * 60 * 1000); // Default: 30 min
  const sessionTimeout = ref<number | null>(null);
  const isSessionExpired = ref(false);
  const isSessionExpiringSoon = ref(false);
  const lastVisitedUrl = ref<string>("");
  const countdown = ref(60);
  let countdownInterval: ReturnType<typeof setInterval> | null = null;

  const router = useRouter();
  const route = useRoute();

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdown.value = 60; // Reset countdown

    countdownInterval = setInterval(() => {
      if (countdown.value > 0) {
        countdown.value--;
      } else {
        clearInterval(countdownInterval!);
        isSessionExpired.value = true;
      }
    }, 1000);
  }

  function startSessionTimer() {
    // Clear existing timers
    if (sessionTimeout.value) clearTimeout(sessionTimeout.value);

    lastVisitedUrl.value = route.fullPath;

    sessionTimeout.value = setTimeout(() => {
      isSessionExpiringSoon.value = true;
      startCountdown(); // Start the shared countdown

      // If the user doesn't extend the session within 60s, expire it
      setTimeout(() => {
        isSessionExpired.value = true;
      }, 60 * 1000);
    }, sessionTimeoutDuration.value - 60 * 1000); // Warn 1 min before session expiry
  }

  function resetSession() {
    isSessionExpired.value = false;
    isSessionExpiringSoon.value = false;
    if (countdownInterval) clearInterval(countdownInterval);
    countdown.value = 60;
    startSessionTimer();
  }

  function setSessionTimeout(durationInMs: number) {
    sessionTimeoutDuration.value = durationInMs;
    resetSession(); // Restart with new timeout
  }

  function redirectToLogin() {
    router.push({ name: "login", query: { redirect: lastVisitedUrl.value } });
  }

  async function refreshToken() {
    try {
      const response = await fetch("/api/auth/refresh", { method: "POST" });
      if (!response.ok) throw new Error("Failed to refresh token");

      const newToken = await response.text();
      console.log("Token refreshed successfully");

      resetSession();
    } catch (error) {
      console.error("Token refresh failed:", error);
      isSessionExpired.value = true;
    }
  }

  return {
    isSessionExpired,
    isSessionExpiringSoon,
    sessionTimeoutDuration,
    countdown,
    startSessionTimer,
    resetSession,
    setSessionTimeout,
    redirectToLogin,
    refreshToken,
  };
});
