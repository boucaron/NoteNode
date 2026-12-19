import { storeToRefs } from 'pinia';
import type { Ref } from 'vue';

import { useAssistantRequestStore } from '../../../stores/assistantRequestStore';
import type { RequestExtra } from '../types';
import type { ThinkingLevel } from '../../../stores/assistantRequestStore';

// 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
// is the source", after his report VERBATIM "this is not the same assistant ai instance in the mobile mode"): the
// seven settings below LEFT this file and stand in `src/stores/assistantRequestStore.ts`, together with
// `persistSetting`, `resetRequestSettings`, the `requestExtra` mapping, the token budgets and the model the mapping
// writes. This call is an ACCESSOR over that store, because `AssistantChat.vue` is mounted TWICE
// (`DesktopLayout.vue` :229, `MobileLayout.vue` :164) and each mount used to hold its own answer to "which model,
// which protocol, which thinking level, which tools" -- the instance identity the owner's report names. WHAT STAYS AS
// IT WAS: the exported name, this return shape, the seven `fcp_*` spellings, the documented defaults and the
// `model`-only-when-it-has-a-value rule. WHAT LEFT WITH THIS ACT, named: the `modelInput` dependency -- the model
// now lives in the same store as the mapping that writes it, so the one caller (`../AssistantChat.vue`, 2026-12-18
// review row 8) hands nothing in and 0 value changed. `ThinkingLevel` moved to the store with the state it names and
// is re-exported below, so `../components/ControlsRow.vue` and `../components/SettingsModelField.vue` needed 0 edit.

/** Optional request settings surfaced as header toggles. They default to the
 * reference-client's documented-working values and are user-tweakable.
 * Depends only on `modelInput` (from useSession) for the `model` field. */
export interface UseRequestSettingsReturn {
  rpProgress: Ref<boolean>;
  pingInput: Ref<string>;
  useTools: Ref<boolean>;
  toolsTime: Ref<boolean>;
  toolsInfo: Ref<boolean>;
  openaiMode: Ref<boolean>;
  // Thinking/reasoning level: 'off' disables the phase, else low|medium|high.
  // Persisted under `fcp_thinking_level`; defaults to 'medium'.
  thinkingLevel: Ref<ThinkingLevel>;
  persistSetting(k: string, v: unknown): void;
  resetRequestSettings(): void;
  requestExtra(): RequestExtra;
}

// The selectable thinking/reasoning level: 'off' disables the phase, else
// low|medium|high. Shared by the composable's ref, the request mapping, and the
// exported return shape. Since 2026-12-19 it is DEFINED in `assistantRequestStore.ts` and re-exported here, which is
// what keeps every importer's import line as it stood.
export type { ThinkingLevel } from '../../../stores/assistantRequestStore';

export function useRequestSettings(): UseRequestSettingsReturn {
  const store = useAssistantRequestStore();
  const { rpProgress, pingInput, useTools, toolsTime, toolsInfo, openaiMode, thinkingLevel } = storeToRefs(store);

  return {
    rpProgress,
    pingInput,
    useTools,
    toolsTime,
    toolsInfo,
    openaiMode,
    thinkingLevel,
    persistSetting: store.persistSetting,
    resetRequestSettings: store.resetRequestSettings,
    requestExtra: store.requestExtra,
  };
}
