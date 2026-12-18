import { ref, watch, type Ref } from 'vue';
import { listModels } from '../llm';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the model-list group moved here VERBATIM out of
// `../components/ControlsRow.vue` -- the three refs, `fetchModels()`, and the two watches that call it.
// The deps arrive as getters (they read ControlsRow's PROPS), so each fetch still reads the endpoint /
// key as they stand at the moment of the press. `useModelList()` is called inside ControlsRow's own
// setup, so both watches register on that component instance exactly where they registered before. The
// rendered DOM is unchanged: the values are handed back to `SettingsModelField.vue` as props.

export interface UseModelListDeps {
  endpoint(): string;
  keyInput(): string;
  settingsOpen(): boolean;
  openaiMode(): boolean;
}

export interface UseModelListReturn {
  models: Ref<string[]>;
  modelsLoading: Ref<boolean>;
  modelsError: Ref<string>;
  fetchModels(): Promise<void>;
}

export function useModelList(deps: UseModelListDeps): UseModelListReturn {
  const models = ref<string[]>([]);
  const modelsLoading = ref(false);
  const modelsError = ref('');

  async function fetchModels() {
    modelsLoading.value = true;
    modelsError.value = '';
    try {
      models.value = await listModels(deps.endpoint(), deps.keyInput() || undefined);
    } catch (err) {
      models.value = [];
      modelsError.value = err instanceof Error ? err.message : String(err);
    } finally {
      modelsLoading.value = false;
    }
  }

  // Load the list when the dialog opens and whenever the mode is switched,
  // so the picker/quick-pick is ready on show in either mode.
  watch(
    () => deps.settingsOpen(),
    (open) => {
      if (open) fetchModels();
    },
  );
  watch(
    () => deps.openaiMode(),
    () => {
      fetchModels();
    },
  );

  return { models, modelsLoading, modelsError, fetchModels };
}
