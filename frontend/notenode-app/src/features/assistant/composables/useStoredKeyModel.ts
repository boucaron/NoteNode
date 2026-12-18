import { ref, type Ref } from 'vue';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the header key / model input group moved here
// VERBATIM out of `./useSession.ts` -- the two refs read off localStorage and the five handlers that
// write and clear them. Keys keep their spellings (`apiKey`, `model`): renaming them is row 2's LATER
// decision, out of scope here. 0 behavior change -- the same trim-on-read, the same remove-on-empty,
// the same confirm-before-clear.

export interface UseStoredKeyModelReturn {
  keyInput: Ref<string>;
  modelInput: Ref<string>;
  setModel(v: string): void;
  onModelInput(e: Event): void;
  onKeyInput(e: Event): void;
  clearKey(): void;
  clearModel(): void;
}

export function useStoredKeyModel(): UseStoredKeyModelReturn {
  const keyInput = ref((localStorage.getItem('apiKey') || '').trim());
  const modelInput = ref((localStorage.getItem('model') || 'Tiel-Coder-35B-A3B-UD-IQ3_XXS').trim());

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

  return { keyInput, modelInput, setModel, onModelInput, onKeyInput, clearKey, clearModel };
}
