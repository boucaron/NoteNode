import { ref, watch, type Ref } from 'vue';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the endpoint group moved here VERBATIM out of
// `./useSession.ts` -- the two keys, the env read, the ref with its default chain, and its normalizing
// watch. It is a plain function called from `useSession()`'s own setup, so the ref is still created per
// call, localStorage is still read at call time (not at import time), and the watch still binds to the
// calling component instance. 0 behavior change; `fcp_endpoint` keeps its name (the bare `apiKey` /
// `model` keys are row 2's LATER decision, out of scope here).

const ENDPOINT_KEY = 'fcp_endpoint';
const DEFAULT_ENDPOINT = 'http://localhost:8080/v1';

export function useStoredEndpoint(): Ref<string> {
  // VITE_ENDPOINT is only defined at build time (Vite); at runtime in tests it
  // is undefined, so the fallback default is used. import.meta.env is untyped
  // here (vite/client types not included in tsconfig), hence the cast.
  // Portable endpoint: persisted so the built app can point at whatever llama.cpp
  // you have. Precedence: VITE_ENDPOINT (build-time default) > your last-used
  // endpoint > the localhost default. This keeps build-time config meaningful
  // while remembering the user's connection across runs.
  // TYPECHECK FIX 2026-12-18 (`noPropertyAccessFromIndexSignature`, tsconfig.app.json :26): the env key is read with
  // brackets, the same shape `src/flags.ts` :15 spells for every `import.meta.env` read in this app. 0 behavior change.
  const envEndpoint = (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_ENDPOINT'] || ''
  ).trim();
  const persistedEndpoint = (localStorage.getItem(ENDPOINT_KEY) || '').trim();
  const endpoint = ref(envEndpoint || persistedEndpoint || DEFAULT_ENDPOINT);
  // Persist the endpoint whenever it changes. Trims it, and refills the default
  // when cleared, so the app always has a usable, whitespace-free connection.
  watch(endpoint, (v) => {
    const trimmed = (v || '').trim();
    const next = trimmed || DEFAULT_ENDPOINT;
    if (next !== (v || '')) endpoint.value = next; // normalize whitespace / refill default
    localStorage.setItem(ENDPOINT_KEY, endpoint.value);
  });
  return endpoint;
}
