<script lang="ts" setup>
// Connection group (endpoint / key / model) moved here from Header.vue, plus the
// optional request-body toggles, shown in a settings dialog opened by the header
// gear button (controlled by the `settingsOpen` prop). Pure presentational —
// each control forwards its change to the parent's reactive refs (via the onXxx
// / update:* wiring in App.vue) and persists the new value, exactly as the
// original ControlsRow did. Native elements in a Quasar-skinned dialog. All
// visible labels are localized via the shared app locale.
import { useAppLocale } from '../i18n/app';
import type { ThinkingLevel } from '../composables/useRequestSettings';
// SPLIT 2026-12-18 (review row 8): `ref` / `watch` / `listModels` left with the model-list group; the two
// siblings below take its place. The path and name of this file stand, so its importer
// `../AssistantChat.vue` needed 0 edit.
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

// Connection handlers. onEndpointValue updates the composable endpoint ref directly
// (its watch persists + normalizes it). onModelInput updates + persists the model,
// so setModel just forwards to it — exactly as the original Header's model input
// did (its `update:model-input` emit was declared but never emitted either).
function onEndpointValue(e: Event) {
  props.onEndpoint((e.target as HTMLInputElement).value);
}
// --- model picker (both modes) ----------------------------------------------
// SPLIT 2026-12-18 (review row 8, the 250-line aim): `setModelInput` and `onModelPick` moved VERBATIM to
// `./SettingsModelField.vue`, which now draws this dialog's Model row; the three refs, `fetchModels`, the
// two watches and the `listModels` import moved VERBATIM to `../composables/useModelList.ts`, and the
// mode-by-mode note that opened this section stands VERBATIM in `./SettingsModelField.vue`. The call below stays in this
// setup, so both watches still register on THIS component instance and still read these props at press
// time; the list state still lives as long as this host does, so a reopen draws the previous list beside
// the loading option exactly as before. 0 prop and 0 emit of this file changed.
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
  // REMAINS row 3 item 2 (2026-12-19): the seven `persistSetting` keys below moved to the `notenode.*` namespace,
  // matching `../../stores/assistantRequestStore.ts` -- new writes go under `notenode.*` only.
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
