import { storeToRefs } from 'pinia';
import type { Ref } from 'vue';

import { useAssistantRequestStore } from '../../../stores/assistantRequestStore';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the endpoint group moved here VERBATIM out of
// `./useSession.ts` -- the two keys, the env read, the ref with its default chain, and its normalizing
// watch. It is a plain function called from `useSession()`'s own setup, so the ref is still made per
// call, localStorage is still read at call time (not at import time), and the watch still binds to the
// calling component instance. 0 behavior change; `fcp_endpoint` keeps its name (the bare `apiKey` /
// `model` keys are row 2's LATER decision, out of scope here).

// 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess
// this is the source", after his report VERBATIM "this is not the same assistant ai instance in the mobile mode").
// The block above is the record of this file up to that stop; this block is the state as of it. The two keys, the env
// read, the ref with its default chain and its normalizing watch moved VERBATIM (comments and all) to
// `../../stores/assistantRequestStore.ts`, and the call below hands back THAT store's ref through `storeToRefs` -- so
// the two mounted `AssistantChat` halves (`DesktopLayout.vue` :229, `MobileLayout.vue` :164) read and write ONE
// endpoint, and the persisting watcher registers once per Pinia instance where the two mounts used to hold one each.
// WHAT DID NOT MOVE, named rather than left to be discovered: the `fcp_endpoint` spelling, the `VITE_ENDPOINT` >
// last-used > loopback-default precedence, and the trim-and-refill normalization. The name `useStoredEndpoint` and
// its return type (`Ref<string>`) stand, so `./useSession.ts` needed 0 edit for this act.

// RE-TAKEN 2026-12-20 (review row 7, the stale-prose sweep -- comments only, 0 behaviour touched): "the ref is still made
// per call, localStorage is still read at call time" is the 2026-12-18 block's record of that stop, not this file's
// shape. Since 82a833d (2026-12-19) this file is a STORE ACCESSOR and nothing more: 0 ref made here, 0 read here, 0 watch
// bound here -- it hands back `storeToRefs(useAssistantRequestStore()).endpoint`, and the env read, the default chain, the
// normalizing watch and the storage read all live in `../../stores/assistantRequestStore.ts` (one Pinia instance, one
// persisting watcher, as the block above records).

export function useStoredEndpoint(): Ref<string> {
  return storeToRefs(useAssistantRequestStore()).endpoint;
}
