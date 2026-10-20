import { ref, type Ref } from 'vue';

// Quasar's column descriptor type (types/api/qtable.d.ts). It travelled with the array below - it is the reason
// `align: 'left'` stays a literal instead of widening to `string`.
import type { QTableColumn } from 'quasar';

import { useUserStore } from '../../stores/userStore';
import type { Note } from '../../models/Note';

/**
 * P4.collapse-2b (docs/P4-PLAN.md sec E.1 "final, parts 2b+") - the Browse MODEL, the boundary decision **D26**
 * (its option 1: ONE `reactive` model object as a single prop, not 40 explicit props) and the component decision
 * **D25**
 * (shape B: the chrome + the dialogs split by feature) both need ONE named thing to be the boundary, and this
 * interface is that thing. It is named on purpose: D26 rule (1) is "a named type, not an inferred blob", and
 * `no-explicit-any` is `error` in this project (D9), so `Record<string, unknown>` was not an option either.
 *
 * FACADE, NOT A STATE LAYER - D26 rule (2). This file adds NO state of its own and mirrors NO store: the five
 * refs and the two handlers below are the view's OWN declarations, moved verbatim out of `BrowseView.vue`, which
 * is why the view's ref count goes 5 -> 0 and the app's total for these two dialogs stays five. What the other
 * names the new components will bind (`useLayoutPanels`, `useSearch`, `useNoteDialogs`, `useNodeDialogs`,
 * `useAttachments`, `useHistory`, `storeToRefs` of the two stores) own is handed IN as deps when a component step
 * needs it, never re-declared here - that is what keeps P5's data-correctness job separate from P4's size job.
 *
 * Three groups land here in this step, the three the plan lists first:
 *  - the About pair - `user` + `aboutDialogVisible` + `showAboutDialog`, moved AS-IS, empty user included. The
 *    copy renders `${firstname} ${lastname} (${login})` and the store has no writer on this branch (`setUserMetadata`
 *    is declared and never called - candidate **D-16**, ruled DEFERRED to the Keycloak retrieval work), so the
 *    shipped rendering is two spaces and a pair of parentheses. A move, not a fix (D18).
 *  - the network-error trio - the two refs plus `showNetworkErrorDialog`. `src/features/browse/useBrowseTreeWiring.ts`
 *    takes all three as deps and writes the refs directly in its `loadNodeNodes` catch, then calls the opener with
 *    NO argument in its `onNodeSelect` catch - which is the shipped shape of `if (msg)`: write the copy first, open
 *    without overwriting it. `useMarkdownEditor`, `useAttachments`, `useNoteDialogs` and `useNodeDialogs` all reach
 *    the opener too.
 *  - `noteColumns` - the ONE notes-table column array BOTH layouts render (`:note-columns`). Its commented-out
 *    `createDate` column travels with it, unrendered, the way the attachments table's commented-out
 *    `sha256Signature` column travelled to `src/features/attachments/useAttachments.ts` in `P4.7`: dead code
 *    moved, not cleaned (D18 + G41).
 *
 * What this file does NOT do yet: create the `reactive` wrapper. `reactive()` is what unwraps the refs on property
 * access (`model.x = $event` writes through), and it is built where the model is first CONSUMED - the first new
 * component of D25, in the next step - so this step ships no unused object.
 */
export interface BrowseModel {
  /** `AboutDialog`'s `:user` prop - the one string that pair renders. */
  user: Ref<string>;
  /** `AboutDialog`'s `v-model`. */
  aboutDialogVisible: Ref<boolean>;
  /** The menu's `About` entry, and the only writer of the two above. */
  showAboutDialog: () => void;
  /** `NetworkErrorDialog`'s `v-model`, written directly by `useBrowseTreeWiring`'s `loadNodeNodes` catch. */
  networkErrorDialogVisible: Ref<boolean>;
  /** `NetworkErrorDialog`'s `:message`, written directly by both of that file's `catch` blocks. */
  networkErrorDialogMessage: Ref<string>;
  /** The opener every other feature is handed as its `showNetworkError` dep. Optional argument ON PURPOSE: the
   *  shipped `onNodeSelect` catch writes the copy itself and then calls this with nothing. */
  showNetworkErrorDialog: (msg?: string) => void;
  /** The notes table's columns - one array, both layouts (the tree's second copy is D-1, closed in `P4.4`). */
  noteColumns: Ref<QTableColumn[]>;
}

export function useBrowseModel(): BrowseModel {
  const user = ref('');
  const aboutDialogVisible = ref(false);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  // Define Quasar table columns
  const noteColumns = ref<QTableColumn[]>([
    {
      name: 'title',
      label: 'Title',
      field: (row: Note) => row.title,
      align: 'left',
      sortable: true,
    },
    /*  {
          name: 'createDate',
          label: 'Created At',
          field: (row: Note) => row.createDate,
          align: 'left',
          sortable: true
        } */
  ]);

  // ABOUT
  const showAboutDialog = () => {
    console.log('showAboutDialog');

    const userStore = useUserStore();
    user.value = `${userStore.firstname} ${userStore.lastname} (${userStore.login})`;

    aboutDialogVisible.value = true;
  };

  // NETWORK ERROR
  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  return {
    user,
    aboutDialogVisible,
    showAboutDialog,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    showNetworkErrorDialog,
    noteColumns,
  };
}
