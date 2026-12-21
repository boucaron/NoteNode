import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

import { listModels } from '../features/assistant/llm';
import type { RequestExtra, ToolDef } from '../features/assistant/types';

/*
 * The assistant's side of the request: endpoint, key, model, protocol options, and what that server listed when last
 * asked. ONE PER APP, the twin of `assistantSessionStore.ts`; both files inside the 250-line aim (D20).
 *
 * The four groups were per-call state -- `useStoredEndpoint.ts`, `useStoredKeyModel.ts`, `useRequestSettings.ts` and
 * `useModelList.ts` each made their refs in the setup of a component `BrowseView.vue` mounts TWICE
 * (`<AssistantChat />` in `DesktopLayout.vue` and in `MobileLayout.vue`), so the mobile half and the desktop half
 * each held its own answer to "which model, which protocol, which thinking level, which tools". They travel
 * together because the list is fetched with the endpoint and the key and the body is built with the model: one store
 * means every read stands inside the store that owns it. The store-vs-module-refs choice, and what stays per mount,
 * stand in `assistantSessionStore.ts`.
 *
 * The mode watch stands here for the side-effect rule (0 double fetch): in `useModelList()` it was once per mounted
 * `ControlsRow`, and both read the SAME `openaiMode`, so one flip would have asked `/models` twice. The dialog-open
 * half of the trigger stays in `useModelList()` -- a mount opens only its own dialog, so it still wakes ONE fetch.
 */

/* Every key this store reads and writes stands in the ONE `notenode.*` namespace (REMAINS row 3 item 2). The legacy
 * rows are copied once at boot by `./legacyStorageMigration.ts`, whose header carries the inventory, the
 * copies-never-delete rule and the marker idempotence; 0 legacy row is deleted here. */
const ENDPOINT_KEY = 'notenode.endpoint';
const DEFAULT_ENDPOINT = 'http://localhost:8080/v1';
const API_KEY_KEY = 'notenode.apiKey';
const MODEL_KEY = 'notenode.model';
const THINKING_STORAGE = 'notenode.thinkingLevel';
const DEFAULT_THINKING: ThinkingLevel = 'medium';

/* The model name is the LAST RESORT, not the default (REMAINS row 3 item 1). The order, pinned in
 * `./assistantRequestStore.test.ts`: a stored model wins; empty storage + a fetched list answers the list's FIRST
 * USABLE entry; an empty or unfetched list answers this constant. The condition of the constant, named: it answers
 * only when no model is stored AND the list is empty or not fetched yet. Nothing asks `/models` at boot --
 * `fetchModels()` has exactly THREE triggers (the settings dialog opening in
 * `../features/assistant/composables/useModelList.ts`, the `openaiMode` watch below, the dialog's refresh click in
 * `../features/assistant/components/SettingsModelField.vue`) and `models` starts `[]`, so an unset model boots on the
 * last resort until the first fetch lands; 0 request was added by this rule. `listModels` sorts alphabetically and
 * drops only 0-length ids, so a whitespace id can still arrive: hence the trim in `firstUsableModel` below. */
const LAST_RESORT_MODEL = 'Tiel-Coder-35B-A3B-UD-IQ3_XXS';

/** The first entry of a fetched model list that a request could actually name: the first id that is not blank
 *  after trimming. '' when the list answers nothing usable -- the caller then holds the last resort above. */
function firstUsableModel(list: string[]): string {
  for (const entry of list) {
    const name = (entry || '').trim();
    if (name) return name;
  }
  return '';
}

/** The selectable thinking/reasoning level: 'off' disables the phase, else low|medium|high.
 *  `useRequestSettings.ts` re-exports the name, so `ControlsRow.vue` and `SettingsModelField.vue` needed 0 import
 *  edit. */
export type ThinkingLevel = 'off' | 'low' | 'medium' | 'high';

export const useAssistantRequestStore = defineStore('assistantRequest', () => {
  // THE PERSISTED ENDPOINT (moved out of `useStoredEndpoint.ts`): its two keys, its env read, its default chain and
  // its normalizing watch. The precedence block below is that file's own wording, moved with the code.
  // Portable endpoint: persisted so the built app can point at whatever llama.cpp
  // you have. Precedence: VITE_ENDPOINT (build-time default) > your last-used
  // endpoint > the localhost default. This keeps build-time config meaningful
  // while remembering the user's connection across runs.
  const envEndpoint =
    // `noPropertyAccessFromIndexSignature` (tsconfig.app.json): the env key is read with brackets, the shape
    // `src/flags.ts` spells for every `import.meta.env` read in this app.
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_ENDPOINT'] || '').trim();
  const endpoint = ref(envEndpoint || (localStorage.getItem(ENDPOINT_KEY) || '').trim() || DEFAULT_ENDPOINT);
  // Persist the endpoint whenever it changes. Trims it, and refills the default
  // when cleared, so the app always has a usable, whitespace-free connection. ONE watcher for the whole app, where
  // the two mounts each held one: one write per change.
  watch(endpoint, (v) => {
    const trimmed = (v || '').trim();
    const next = trimmed || DEFAULT_ENDPOINT;
    if (next !== (v || '')) endpoint.value = next; // normalize whitespace / refill default
    localStorage.setItem(ENDPOINT_KEY, endpoint.value);
  });

  // THE KEY / MODEL INPUTS (moved out of `useStoredKeyModel.ts`): the two refs read off localStorage and the five
  // handlers that write and clear them. A value is written to storage only when non-empty.
  const keyInput = ref((localStorage.getItem(API_KEY_KEY) || '').trim());
  // THE MODEL, RESOLVED (REMAINS row 3 item 1): stored model first. At creation the list has not been asked yet
  // (`models` stands `[]` below and the three fetch triggers all need a press or a flip), so an unset model boots on
  // the named last resort; the `watch(models)` in the /models section re-resolves an unset model to the list's first
  // usable entry the moment a fetch lands. `setModel`/`clearModel` keep their storage semantics untouched.
  const modelInput = ref((localStorage.getItem(MODEL_KEY) || '').trim() || LAST_RESORT_MODEL);

  function setModel(v: string) {
    modelInput.value = v;
    if (v) localStorage.setItem(MODEL_KEY, v);
    else localStorage.removeItem(MODEL_KEY);
  }
  function onModelInput(e: Event) {
    setModel((e.target as HTMLInputElement).value);
  }
  function onKeyInput(e: Event) {
    const v = (e.target as HTMLInputElement).value;
    keyInput.value = v;
    if (v) localStorage.setItem(API_KEY_KEY, v);
    else localStorage.removeItem(API_KEY_KEY);
  }
  // Clear a stored value only if it's already filled in (guard against wiping the default).
  function clearKey() {
    if (keyInput.value && !window.confirm('Clear the stored API key?')) return;
    keyInput.value = '';
    localStorage.removeItem(API_KEY_KEY);
  }
  function clearModel() {
    if (modelInput.value && !window.confirm('Clear the stored model?')) return;
    modelInput.value = '';
    localStorage.removeItem(MODEL_KEY);
  }

  // THE OPTIONAL REQUEST SETTINGS (moved out of `useRequestSettings.ts`): reads and writes unchanged.
  const rpProgress = ref(localStorage.getItem('notenode.returnProgress') !== 'false');
  // '' means "use default (1)" for the interval input.
  const pingInput = ref(localStorage.getItem('notenode.ssePingInterval') || '1');
  /* BUILT-IN TOOLS DEFAULT OFF. With the two built-in tools SENT BY DEFAULT, a tool-leaning prompt answers a
   * `finish_reason: "tool_calls"` turn carrying 0 content delta (measured on the live llama.cpp server with the body
   * `requestExtra()` builds): `../features/assistant/llm.ts` `handleLine` reads content and reasoning only (by
   * design) and this client EXECUTES NO tool call (0 tool loop, 0 result ever fed back), so `live.content` stayed
   * empty and `../features/assistant/composables/useSend.ts` settled the reply '(empty response)' -- the thinking
   * streamed, the answer never appeared. The same body WITHOUT `tools` answers `finish_reason: "stop"` with reasoning
   * AND content deltas: a full streamed answer, and `../features/assistant/llm.ts` carries both shapes whole (pinned
   * in `../features/assistant/realCapturedStreamShape.test.ts`). So `notenode.useTools` reads ON only from a persisted
   * 'true' -- its own press, or a `fcp_use_tools` row copied by `./legacyStorageMigration.ts` -- and the read matches
   * what `persistSetting` actually stores: it WRITES 'true' and REMOVES the key when off, so the old `!== 'false'`
   * test could never see an unchecked box across a reload. 0 tool definition removed. */
  const useTools = ref(localStorage.getItem('notenode.useTools') === 'true');
  const toolsTime = ref(localStorage.getItem('notenode.toolTime') !== 'false');
  const toolsInfo = ref(localStorage.getItem('notenode.toolInfo') !== 'false');
  // OpenAI-compatible mode: when on, the request OMITS the llama.cpp custom fields (reasoning_format,
  // reasoning_control, backend_sampling, timings_per_token, return_progress, sse_ping_interval), which plain
  // OpenAI-compatible servers (llama.cpp OpenAI mode, vLLM, LM Studio, ...) ignore or reject. Default off => keep
  // the reference llama.cpp body.
  const openaiMode = ref(localStorage.getItem('notenode.openaiMode') === 'true');

  // Token budget per level for the llama.cpp body (`reasoning_effort` carries the level in an OpenAI-compatible
  // body; `off` sends neither).
  const THINKING_BUDGET: Record<'low' | 'medium' | 'high', number> = { low: 512, medium: 2048, high: 4096 };
  function parseThinkingLevel(v: string | null): ThinkingLevel {
    return v === 'off' || v === 'low' || v === 'medium' || v === 'high' ? (v as ThinkingLevel) : DEFAULT_THINKING;
  }
  const thinkingLevel = ref<ThinkingLevel>(parseThinkingLevel(localStorage.getItem(THINKING_STORAGE)));

  function persistSetting(k: string, v: unknown) {
    if (v) localStorage.setItem(k, String(v));
    else localStorage.removeItem(k);
  }

  // Restore the optional request settings to the documented default.
  function resetRequestSettings() {
    rpProgress.value = true;
    useTools.value = false; // the default: built-in tools OFF (see the ref block above)
    toolsTime.value = true;
    toolsInfo.value = true;
    openaiMode.value = false;
    pingInput.value = '1';
    thinkingLevel.value = DEFAULT_THINKING;
    for (const k of [
      'notenode.returnProgress',
      'notenode.useTools',
      'notenode.toolTime',
      'notenode.toolInfo',
      'notenode.ssePingInterval',
      'notenode.openaiMode',
      THINKING_STORAGE,
    ]) {
      localStorage.removeItem(k);
    }
  }

  /** The request-body slice beside `messages` / `stream`. `model` is the model this store holds -- the same ref the
   *  header's model input writes. Writing the key only when it has a value is the `exactOptionalPropertyTypes`
   *  shape this mapping had; `JSON.stringify` omitted an `undefined`-valued key anyway. */
  function requestExtra(): RequestExtra {
    const extra: RequestExtra = {};
    extra.model = modelInput.value;
    const level = thinkingLevel.value;
    if (!openaiMode.value) {
      extra.reasoning_format = 'auto';
      extra.reasoning_control = true;
      extra.backend_sampling = false;
      extra.timings_per_token = true;
      if (rpProgress.value) extra.return_progress = true;
      const ping = Number(pingInput.value);
      if (Number.isFinite(ping) && ping >= 0) extra.sse_ping_interval = ping;
      // Thinking level -> token budget, plus the template-level switch: llama.cpp's jinja templates (Qwen3,
      // DeepSeek-R1, ...) gate their reasoning phase on `enable_thinking`, so without this the server often never
      // emits reasoning tokens at all.
      if (level !== 'off') {
        extra.thinking_budget = THINKING_BUDGET[level];
        extra.chat_template_kwargs = { enable_thinking: true };
      }
    } else if (level !== 'off') {
      extra.reasoning_effort = level;
    }
    // Tools use the standard OpenAI tool format -- valid on both protocols.
    const tools: ToolDef[] = [];
    if (toolsTime.value) {
      tools.push({
        type: 'function',
        function: {
          name: 'get_datetime',
          description: 'Returns the current local date and time in ISO 8601 format, with the IANA time zone name',
          parameters: { type: 'object', properties: {}, required: [] as string[] },
        },
      });
    }
    if (toolsInfo.value) {
      tools.push({
        type: 'function',
        function: {
          name: 'get_info',
          description: 'Get runtime info (OS name), may call when user asks about local files or shell commands',
          parameters: { type: 'object', properties: {}, required: [] as string[] },
        },
      });
    }
    if (useTools.value && tools.length) extra.tools = tools;
    return extra;
  }

  // THE /models LIST (moved out of `useModelList.ts`): the three refs and `fetchModels()`, read off the endpoint and
  // the key at the moment of the press, exactly as the deps getters did.
  const models = ref<string[]>([]);
  const modelsLoading = ref(false);
  const modelsError = ref('');

  async function fetchModels() {
    modelsLoading.value = true;
    modelsError.value = '';
    try {
      models.value = await listModels(endpoint.value, keyInput.value || undefined);
    } catch (err) {
      models.value = [];
      modelsError.value = err instanceof Error ? err.message : String(err);
    } finally {
      modelsLoading.value = false;
    }
  }

  // Re-read the list whenever the protocol mode is switched, so the picker / quick-pick is ready on show in either
  // mode. ONE registration per Pinia instance -- where the two mounted `ControlsRow`s used to hold one each.
  watch(openaiMode, () => {
    fetchModels();
  });

  // THE DEFAULT RE-RESOLVES WHEN A LIST LANDS (REMAINS row 3 item 1): with no model stored, the first usable entry
  // of the list becomes this store's model -- the boot last resort gives way to the server's real answer with 0 new
  // request (this watch reads only the fetches the three triggers already make). A stored model is read from storage
  // here and beats the list; a fetch that failed or listed nothing (`fetchModels` sets `models` to `[]` in both
  // cases) re-seeds nothing. A cleared model is an unset model again, so the next landed list seeds it too.
  watch(models, (list) => {
    const stored = (localStorage.getItem(MODEL_KEY) || '').trim();
    if (stored) return;
    const first = firstUsableModel(list);
    if (first) modelInput.value = first;
  });

  return {
    endpoint,
    keyInput,
    modelInput,
    setModel,
    onModelInput,
    onKeyInput,
    clearKey,
    clearModel,
    rpProgress,
    pingInput,
    useTools,
    toolsTime,
    toolsInfo,
    openaiMode,
    thinkingLevel,
    persistSetting,
    resetRequestSettings,
    requestExtra,
    models,
    modelsLoading,
    modelsError,
    fetchModels,
  };
});
