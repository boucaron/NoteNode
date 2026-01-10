<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

function goLogin() {
  router.push('/login');
}

function goHelp() {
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
