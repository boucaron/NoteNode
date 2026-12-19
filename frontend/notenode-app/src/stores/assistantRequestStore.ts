import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

import { listModels } from '../features/assistant/llm';
import type { RequestExtra, ToolDef } from '../features/assistant/types';

/*
 * 2026-12-19 (ROUTE A, the same act as `assistantSessionStore.ts` -- the owner's ordered word VERBATIM "Delegate A to
 * a worker and fix that already, I guess this is the source", after his report VERBATIM "this is not the same
 * assistant ai instance in the mobile mode") -- THE ASSISTANT'S SIDE OF THE REQUEST: where it connects, with which
 * key, which model, which protocol options, and what that server listed when last asked. ONE PER APP.
 *
 * All four groups were per-call state. `useStoredEndpoint.ts`, `useStoredKeyModel.ts`, `useRequestSettings.ts` and
 * `useModelList.ts` each made their refs inside the setup of a component `BrowseView.vue` mounts TWICE
 * (`<AssistantChat />` at `DesktopLayout.vue` :229 and at `MobileLayout.vue` :164), so the mobile half and the
 * desktop half each held their own answer to "which model, which protocol, which thinking level, which tools" -- the
 * instance identity the owner's report names. The CHOICE (a store, not module-level refs) and its reasons stand in
 * `assistantSessionStore.ts`, dated the same stop; what that file also records is what stays per mount.
 *
 * THE MODE WATCH moved here for the side-effect rule (0 double fetch). It used to stand in `useModelList()`, i.e.
 * once per mounted `ControlsRow`, and two `ControlsRow`s read the SAME `openaiMode` from this stop on -- left there,
 * one flip would have asked `/models` twice. It stands here, once per Pinia instance. The dialog-open half of the
 * trigger stays in `useModelList()`: a mount can only open its own dialog, so opening settings still wakes ONE fetch.
 *
 * WHY THESE FOUR GROUPS TRAVEL TOGETHER: the model list is fetched with the endpoint and the key, and the request
 * body is built with the model -- one store means every read stands inside the store that owns it. The session,
 * tab, message and reply state stands beside it in `assistantSessionStore.ts`. Both files stay inside the 250-line
 * aim (D20).
 */

const ENDPOINT_KEY = 'fcp_endpoint';
const DEFAULT_ENDPOINT = 'http://localhost:8080/v1';
const DEFAULT_MODEL = 'Tiel-Coder-35B-A3B-UD-IQ3_XXS';
const THINKING_STORAGE = 'fcp_thinking_level';
const DEFAULT_THINKING: ThinkingLevel = 'medium';

/** The selectable thinking/reasoning level: 'off' disables the phase, else low|medium|high. It moved here with the
 *  state it names; `useRequestSettings.ts` re-exports the name, so `ControlsRow.vue` and `SettingsModelField.vue`
 *  needed 0 import edit. */
export type ThinkingLevel = 'off' | 'low' | 'medium' | 'high';

export const useAssistantRequestStore = defineStore('assistantRequest', () => {
  // THE PERSISTED ENDPOINT -- moved 2026-12-19 out of `useStoredEndpoint.ts`: its two keys, its env read, its default
  // chain and its normalizing watch. The precedence block below is that file's own wording, moved with the code.
  // Portable endpoint: persisted so the built app can point at whatever llama.cpp
  // you have. Precedence: VITE_ENDPOINT (build-time default) > your last-used
  // endpoint > the localhost default. This keeps build-time config meaningful
  // while remembering the user's connection across runs.
  const envEndpoint =
    // `noPropertyAccessFromIndexSignature` (tsconfig.app.json :26): the env key is read with brackets, the shape
    // `src/flags.ts` :15 spells for every `import.meta.env` read in this app.
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_ENDPOINT'] || '').trim();
  const endpoint = ref(envEndpoint || (localStorage.getItem(ENDPOINT_KEY) || '').trim() || DEFAULT_ENDPOINT);
  // Persist the endpoint whenever it changes. Trims it, and refills the default
  // when cleared, so the app always has a usable, whitespace-free connection. ONE watcher now, where the two mounts
  // used to hold two -- the double `fcp_endpoint` write this act removes.
  watch(endpoint, (v) => {
    const trimmed = (v || '').trim();
    const next = trimmed || DEFAULT_ENDPOINT;
    if (next !== (v || '')) endpoint.value = next; // normalize whitespace / refill default
    localStorage.setItem(ENDPOINT_KEY, endpoint.value);
  });

  // THE KEY / MODEL INPUTS -- moved 2026-12-19 out of `useStoredKeyModel.ts`: the two refs read off localStorage and
  // the five handlers that write and clear them. The keys keep their spellings (`apiKey`, `model`).
  const keyInput = ref((localStorage.getItem('apiKey') || '').trim());
  const modelInput = ref((localStorage.getItem('model') || DEFAULT_MODEL).trim());

  function setModel(v: string) {
    modelInput.value = v;
    if (v) localStorage.setItem('model', v);
    else localStorage.removeItem('model');
  }
  function onModelInput(e: Event) {
    setModel((e.target as HTMLInputElement).value);
  }
  function onKeyInput(e: Event) {
    const v = (e.target as HTMLInputElement).value;
    keyInput.value = v;
    if (v) localStorage.setItem('apiKey', v);
    else localStorage.removeItem('apiKey');
  }
  // Clear a stored value only if it's already filled in (guard against wiping the default).
  function clearKey() {
    if (keyInput.value && !window.confirm('Clear the stored API key?')) return;
    keyInput.value = '';
    localStorage.removeItem('apiKey');
  }
  function clearModel() {
    if (modelInput.value && !window.confirm('Clear the stored model?')) return;
    modelInput.value = '';
    localStorage.removeItem('model');
  }

  // THE OPTIONAL REQUEST SETTINGS -- moved 2026-12-19 out of `useRequestSettings.ts`, reads and writes unchanged.
  const rpProgress = ref(localStorage.getItem('fcp_return_progress') !== 'false');
  // '' means "use default (1)" for the interval input.
  const pingInput = ref(localStorage.getItem('fcp_sse_ping_interval') || '1');
  const useTools = ref(localStorage.getItem('fcp_use_tools') !== 'false');
  const toolsTime = ref(localStorage.getItem('fcp_tool_time') !== 'false');
  const toolsInfo = ref(localStorage.getItem('fcp_tool_info') !== 'false');
  // OpenAI-compatible mode: when on, the request OMITS the llama.cpp custom fields (reasoning_format,
  // reasoning_control, backend_sampling, timings_per_token, return_progress, sse_ping_interval), which plain
  // OpenAI-compatible servers (llama.cpp OpenAI mode, vLLM, LM Studio, ...) ignore or reject. Default off => keep
  // the reference llama.cpp body.
  const openaiMode = ref(localStorage.getItem('fcp_openai_mode') === 'true');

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
    useTools.value = true;
    toolsTime.value = true;
    toolsInfo.value = true;
    openaiMode.value = false;
    pingInput.value = '1';
    thinkingLevel.value = DEFAULT_THINKING;
    for (const k of [
      'fcp_return_progress',
      'fcp_use_tools',
      'fcp_tool_time',
      'fcp_tool_info',
      'fcp_sse_ping_interval',
      'fcp_openai_mode',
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

  // THE /models LIST -- moved 2026-12-19 out of `useModelList.ts`: the three refs and `fetchModels()`, read off the
  // endpoint and the key at the moment of the press, exactly as the deps getters did.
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
