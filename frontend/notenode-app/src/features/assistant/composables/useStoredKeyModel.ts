import { storeToRefs } from 'pinia';
import type { Ref } from 'vue';

import { useAssistantRequestStore } from '../../../stores/assistantRequestStore';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the header key / model input group moved here
// VERBATIM out of `./useSession.ts` -- the two refs read off localStorage and the five handlers that
// write and clear them. Keys keep their spellings (`apiKey`, `model`): renaming them is row 2's LATER
// decision, out of scope here. 0 behavior change -- the same trim-on-read, the same remove-on-empty,
// the same confirm-before-clear.

// 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
// is the source"): the block above is the record of this file up to that stop; this block is the state as of it. The
// two refs and the five handlers moved to `../../stores/assistantRequestStore.ts`, and the call below hands back
// THAT store's refs and actions (`storeToRefs`), so the two mounted `AssistantChat` halves read and clear ONE key and
// ONE model and 0 handler set is duplicated per mount. The trim-on-read, the remove-on-empty and the
// confirm-before-clear are unchanged, and so are the `apiKey` / `model` spellings and this file's return shape -- its
// one caller `./useSession.ts` needed 0 edit for it.

// RE-TAKEN 2026-12-20 (review row 7, the stale-prose sweep -- comments only, 0 behaviour touched): the "two refs read off
// localStorage" wording of the 2026-12-18 block above is that stop's record and not this file's shape. Since 82a833d
// ("one assistant brain per app: session and request state move to pinia stores", 2026-12-19) this file is a STORE
// ACCESSOR and nothing more: it holds 0 storage call of its own, 0 `ref(` of its own and 0 handler body of its own -- it
// hands back `storeToRefs(useAssistantRequestStore())` and that store's actions, and the storage reads live in
// `../../stores/assistantRequestStore.ts`.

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
  const store = useAssistantRequestStore();
  const { keyInput, modelInput } = storeToRefs(store);
  return {
    keyInput,
    modelInput,
    setModel: store.setModel,
    onModelInput: store.onModelInput,
    onKeyInput: store.onKeyInput,
    clearKey: store.clearKey,
    clearModel: store.clearModel,
  };
}
