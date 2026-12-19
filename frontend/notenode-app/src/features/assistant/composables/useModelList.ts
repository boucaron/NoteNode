import { storeToRefs } from 'pinia';
import { watch } from 'vue';
import type { Ref } from 'vue';

import { useAssistantRequestStore } from '../../../stores/assistantRequestStore';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the model-list group moved here VERBATIM out of
// `../components/ControlsRow.vue` -- the three refs, `fetchModels()`, and the two watches that call it.
// The deps arrive as getters (they read ControlsRow's PROPS), so each fetch still reads the endpoint /
// key as they stand at the moment of the press. `useModelList()` is called inside ControlsRow's own
// setup, so both watches register on that component instance exactly where they registered before. The
// rendered DOM is unchanged: the values are handed back to `SettingsModelField.vue` as props.

// 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
// is the source"). The block above stands as the record of this file up to that stop; this block is the state as of
// it. The three refs and `fetchModels()` moved to `../../stores/assistantRequestStore.ts` and this call became an
// ACCESSOR over them, because TWO `ControlsRow`s are mounted on this tree (one per `AssistantChat`, one per layout)
// and each used to hold its own copy of the list. Of the two watches, only ONE moved: the mode watch stands in the
// store setup now, where it registers once per Pinia instance -- left here it would have woken TWO fetches off one
// shared `openaiMode`. The dialog-open watch stays below, on the mount that owns its own `settingsOpen` prop: a mount
// can only open its own dialog, so opening settings still wakes exactly ONE fetch. `deps.endpoint` and
// `deps.keyInput` are 0 read here any more -- `fetchModels` reads the endpoint and the key off the session store at
// the moment of the press -- and they stay in the dep shape so `../components/ControlsRow.vue` needed 0 edit.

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
  const store = useAssistantRequestStore();
  const { models, modelsLoading, modelsError } = storeToRefs(store);

  // Load the list when the dialog opens -- the mode half of the trigger moved to the store, where a mode flip
  // re-reads the list ONCE for both halves, so the picker / quick-pick is ready on show in either mode.
  watch(
    () => deps.settingsOpen(),
    (open) => {
      if (open) store.fetchModels();
    },
  );

  return { models, modelsLoading, modelsError, fetchModels: store.fetchModels };
}
