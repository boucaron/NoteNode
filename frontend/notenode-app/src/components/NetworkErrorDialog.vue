<template>
  <q-dialog v-model="model">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">
        Network Error
      </q-card-section>

      <q-card-section>
        <p>A network error occurred</p>
        <p>
          Error Message:<br />
          {{ message }}
        </p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Close" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'

// Typed props
const props = defineProps<{
  modelValue: boolean
  message: string
}>()

// Typed emit
const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

// v-model proxy
const model = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})
</script>
