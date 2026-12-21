<script lang="ts" setup>
// Settings dialog for the connection group (endpoint / key / model, moved here from Header.vue) and the
// optional request-body toggles, opened by the header gear button through the `settingsOpen` prop. Pure
// presentational: each control forwards its change to the parent's reactive refs (the onXxx / update:* wiring
// in App.vue) and persists the new value. Native elements in a Quasar-skinned dialog; labels via the app locale.
import { useAppLocale } from '../i18n/app';
import type { ThinkingLevel } from '../composables/useRequestSettings';
// SPLIT 2026-12-18 (review row 8): `setModelInput` and `onModelPick` moved VERBATIM to `./SettingsModelField.vue`;
// `ref` / `watch` / `listModels` and the two watches to `../composables/useModelList.ts`; 0 prop or emit changed.
import SettingsModelField from './SettingsModelField.vue';
import { useModelList } from '../composables/useModelList';

const { t } = useAppLocale();

const props = defineProps<{
  endpoint: string;
  keyInput: string;
  modelInput: string;
  onEndpoint: (v: string) => void;
  onKeyInput: (e: Event) => void;
  onModelInput: (e: Event) => void;
  setModel: (v: string) => void;
  clearKey: () => void;
  clearModel: () => void;
  rpProgress: boolean;
  pingInput: string;
  useTools: boolean;
  toolsTime: boolean;
  toolsInfo: boolean;
  openaiMode: boolean;
  thinkingLevel: ThinkingLevel;
  persistSetting: (k: string, v: unknown) => void;
  resetRequestSettings: () => void;
  settingsOpen: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:endpoint', value: string): void;
  (e: 'update:model-input', value: string): void;
  (e: 'update:rpProgress', value: boolean): void;
  (e: 'update:pingInput', value: string): void;
  (e: 'update:useTools', value: boolean): void;
  (e: 'update:toolsTime', value: boolean): void;
  (e: 'update:toolsInfo', value: boolean): void;
  (e: 'update:openaiMode', value: boolean): void;
  (e: 'update:thinkingLevel', value: ThinkingLevel): void;
  (e: 'update:settings-open', value: boolean): void;
}>();

// Connection handlers. onEndpointValue writes the composable endpoint ref directly (its watch persists and
// normalizes it). onModelInput updates and persists the model, so setModel only forwards to it: the
// `update:model-input` emit stays declared and never emitted, as in the Header this group came from.
function onEndpointValue(e: Event) {
  props.onEndpoint((e.target as HTMLInputElement).value);
}
// --- model picker (both modes) ----------------------------------------------
// The call stays in this setup so both watches register on THIS component instance and read these props at press
// time, and the list state lives as long as this host: a reopen draws the previous list beside the loading option.
const { models, modelsLoading, modelsError, fetchModels } = useModelList({
  endpoint: () => props.endpoint,
  keyInput: () => props.keyInput,
  settingsOpen: () => props.settingsOpen,
  openaiMode: () => props.openaiMode,
});

// Close the dialog after a change so it shuts on interaction.
function close() {
  emit('update:settings-open', false);
}
function setRp(e: Event) {
  const checked = (e.target as HTMLInputElement).checked;
  emit('update:rpProgress', checked);
  // REMAINS row 3 item 2 (2026-12-19): the seven `persistSetting` keys sit in the `notenode.*` namespace,
  // matching `../../stores/assistantRequestStore.ts`; new writes go under it only.
  props.persistSetting('notenode.returnProgress', checked);
  close();
}
function setPing(e: Event) {
  const value = (e.target as HTMLInputElement).value;
  emit('update:pingInput', value);
  props.persistSetting('notenode.ssePingInterval', value);
  close();
}
function setUseTools(e: Event) {
  const checked = (e.target as HTMLInputElement).checked;
  emit('update:useTools', checked);
  props.persistSetting('notenode.useTools', checked);
  close();
}
function setToolsTime(e: Event) {
  const checked = (e.target as HTMLInputElement).checked;
  emit('update:toolsTime', checked);
  props.persistSetting('notenode.toolTime', checked);
  close();
}
function setToolsInfo(e: Event) {
  const checked = (e.target as HTMLInputElement).checked;
  emit('update:toolsInfo', checked);
  props.persistSetting('notenode.toolInfo', checked);
  close();
}
function setOpenAI(e: Event) {
  const checked = (e.target as HTMLInputElement).checked;
  emit('update:openaiMode', checked);
  props.persistSetting('notenode.openaiMode', checked);
  close();
}
function setThinking(e: Event) {
  const value = (e.target as HTMLSelectElement).value as ThinkingLevel;
  emit('update:thinkingLevel', value);
  props.persistSetting('notenode.thinkingLevel', value);
  close();
}
function doReset() {
  props.resetRequestSettings();
  close();
}
</script>

<template>
  <div v-if="settingsOpen" class="settings-backdrop" @click="close">
    <div class="settings-dialog" @click.stop>
      <div class="settings-head">
        <span>{{ t('settings') }}</span>
        <button
          type="button"
          class="q-btn icon-btn"
          :aria-label="t('closeSettings')"
          :title="t('closeSettings')"
          @click="close"
        >
          <q-icon size="16" name="close" />
        </button>
      </div>
      <div class="settings-body">
        <div class="settings-connection">
          <span class="native-field settings-field">
            <span class="settings-label">{{ t('endpoint') }}</span>
            <input
              class="q-input native-input"
              type="text"
              :value="endpoint"
              :placeholder="t('endpoint')"
              :aria-label="t('endpoint')"
              :title="t('tipEndpoint')"
              @input="onEndpointValue"
            />
          </span>
          <span class="native-field settings-field">
            <span class="settings-label">{{ t('apiKey') }}</span>
            <input
              type="password"
              :value="keyInput"
              :placeholder="t('apiKey')"
              :aria-label="t('apiKey')"
              :title="t('tipApiKey')"
              @input="onKeyInput($event)"
            />
            <button
              :disabled="!keyInput"
              :aria-label="t('clearApiKey')"
              :title="t('clearApiKey')"
              class="q-btn icon-btn"
              @click="clearKey"
            >
              <q-icon size="16" name="backspace" />
            </button>
          </span>
          <SettingsModelField
            :model-input="modelInput"
            :openai-mode="openaiMode"
            :models="models"
            :models-loading="modelsLoading"
            :models-error="modelsError"
            :on-model-input="onModelInput"
            :set-model="setModel"
            :clear-model="clearModel"
            :fetch-models="fetchModels"
          />
        </div>
        <label :title="t('tipOpenaiMode')">
          <input type="checkbox" :checked="openaiMode" @change="setOpenAI" />
          <code>{{ t('openaiMode') }}</code>
        </label>
        <label :title="t('returnProgress')">
          <input type="checkbox" :checked="rpProgress" @change="setRp" />
          <code>{{ t('returnProgress') }}</code>
        </label>
        <label :title="t('ssePingInterval')">
          {{ t('ssePingInterval') }}
          <input type="number" min="0" step="1" :value="pingInput" style="width: 56px" @input="setPing" />
        </label>
        <label :title="t('tools')">
          <input type="checkbox" :checked="useTools" @change="setUseTools" />
          {{ t('tools') }}
        </label>
        <label :title="t('getDatetime')">
          <input type="checkbox" :checked="toolsTime" @change="setToolsTime" />
          {{ t('getDatetime') }}
        </label>
        <label :title="t('getInfo')">
          <input type="checkbox" :checked="toolsInfo" @change="setToolsInfo" />
          {{ t('getInfo') }}
        </label>
        <label class="thinking-field" :title="t('thinkingLevel')">
          {{ t('thinkingLevel') }}
          <select :value="thinkingLevel" @change="setThinking">
            <option value="off">{{ t('thinkingOff') }}</option>
            <option value="low">{{ t('thinkingLow') }}</option>
            <option value="medium">{{ t('thinkingMedium') }}</option>
            <option value="high">{{ t('thinkingHigh') }}</option>
          </select>
        </label>
      </div>
      <div class="settings-foot">
        <button type="button" class="q-btn" @click="doReset">
          <q-icon size="16" name="restart_alt" class="q-mr-xs" /><span>{{ t('resetSettings') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
