<script lang="ts" setup>
// SPLIT 2026-12-18 (review row 8, the 250-line aim): the Model row of the settings dialog moved here
// VERBATIM out of `./ControlsRow.vue` -- same wrapper span, same classes, same attributes in the same
// order. The picker STATE (models / modelsLoading / modelsError / fetchModels) stays in ControlsRow's
// `../composables/useModelList.ts` and is handed down as props, so the list still lives as long as the
// dialog host does (a reopen still shows the previous list beside the loading option). Presentational
// only: every press forwards to the prop it forwarded to before.
// The server's /models list is offered in both modes: llama.cpp mode replaces
// the input with the picker, OpenAI-compatible mode keeps the free-text input
// (some servers don't expose a usable listing) and ADDS a quick-pick select
// once the list loads. Manual typing therefore always stays possible in
// OpenAI mode, even when /models fails.

import { useAppLocale } from '../i18n/app';

const { t } = useAppLocale();

const props = defineProps<{
  modelInput: string;
  openaiMode: boolean;
  models: string[];
  modelsLoading: boolean;
  modelsError: string;
  onModelInput: (e: Event) => void;
  setModel: (v: string) => void;
  clearModel: () => void;
  fetchModels: () => void;
}>();

// The Connection handlers these props come from are ControlsRow's (`onModelInput` persists through
// useSession's own writer, exactly as the original Header's model input did).
function setModelInput(e: Event) {
  props.onModelInput(e);
}
function onModelPick(e: Event) {
  props.setModel((e.target as HTMLSelectElement).value);
}
</script>

<template>
  <span class="native-field settings-field">
    <span class="settings-label">{{ t('model') }}</span>
    <!-- OpenAI mode: free-text input (typing always stays possible)
         plus a quick-pick select once the /models list loads.
         llama.cpp mode: the picker replaces the input entirely. -->
    <input
      v-if="openaiMode"
      class="model-name-field"
      :value="modelInput"
      :placeholder="t('model')"
      :aria-label="t('model')"
      :title="t('tipModel')"
      @input="setModelInput"
    />
    <select
      v-else
      :value="modelInput"
      :disabled="modelsLoading"
      :aria-label="t('model')"
      :title="modelsError || t('tipModel')"
      @change="onModelPick"
    >
      <option v-if="modelsLoading" value="">{{ t('loadingModels') }}</option>
      <option v-else-if="!models.length && modelsError" value="">{{ t('modelListError') }}</option>
      <option v-else-if="!models.length" value="">{{ t('noModels') }}</option>
      <option v-for="m in models" :key="m" :value="m">{{ m }}</option>
    </select>
    <!-- OpenAI-mode quick pick: shown only when the list loaded. -->
    <select
      v-if="openaiMode && models.length"
      :value="modelInput"
      :aria-label="t('pickModel')"
      :title="t('pickModel')"
      @change="onModelPick"
    >
      <option value="" disabled>{{ t('pickModel') }}</option>
      <option v-for="m in models" :key="m" :value="m">{{ m }}</option>
    </select>
    <button
      :disabled="modelsLoading"
      :aria-label="t('refreshModels')"
      :title="t('refreshModels')"
      class="q-btn icon-btn"
      @click="fetchModels"
    >
      <q-icon size="16" name="refresh" />
    </button>
    <button
      :disabled="!modelInput"
      :aria-label="t('clearModel')"
      :title="t('clearModel')"
      class="q-btn icon-btn"
      @click="clearModel"
    >
      <q-icon size="16" name="backspace" />
    </button>
  </span>
</template>
