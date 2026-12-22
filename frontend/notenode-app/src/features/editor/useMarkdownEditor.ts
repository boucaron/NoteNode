import { onMounted, onUnmounted, ref, type ComputedRef } from 'vue';
import { storeToRefs } from 'pinia';
import type Vditor from 'vditor';

import { msg } from '../../i18n/messages';
import { useEditorStore } from '../../stores/editorStore';
import type { useNotesStore } from '../../stores/notesStore';
import { useTransferStore } from '../../stores/transferStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from '../note/noteEditorPort';
import { createEditorBuild } from './editorBuild';
import { createEditorInsertHooks } from './editorInsertHooks';
import { createEditorTransfer } from './editorTransfer';
import type { VditorToolbarHandlers } from './editorToolbarEntries';
import { createMarkedNoteReadOnly } from './noteReadOnly';
import { createNoteSaveHandler, isEditorDirty } from './noteSave';

/**
 * The editor composable, moved out of `Browse.vue` whole at P4.6 (docs/P4-PLAN.md section E.1): a move, not a
 * redesign. It owns the instance ref, the mount, the panel-bridge registration, `hasContentChanged`,
 * `loadRowContent`, `setEditorTheme` and the port surface. Siblings: `./editorToolbarEntries.ts` +
 * `./editorToolbar.ts` the bars and the pieces every bar is built from, `./editorUpload.ts` the upload hooks,
 * `./vditorConfig.ts` the container / theme mappings, `./noteSave.ts` the save path (its three refusals, the
 * PATCH, the counter and stamp adoption),
 * `./editorTransfer.ts` the panel transfer both ways, `src/stores/editorStore.ts` the two plain values,
 * `noteEditorPort.ts` the accessors. Deviations still visible in the body: the save goes onto
 * `NoteService.updateNote` (D16/G44: the path is prefix-free) while the network-error dialog keeps the `/api`
 * prefix because it is dialog text, not a request (G27/G44); the negative `Notify` still fires before the dialog
 * opens; Vditor is built from this composable's own `onMounted`; `handleSaveNote` asks `openNote()` instead of
 * spelling the four-part check. RE-POINTED 2026-12-22 (the 250-line aim pass, the second split of this file): the
 * `new Vditor(...)` build, the three rebuild routes and the box-width observer moved to `./editorBuild.ts`, and the
 * two insert hooks and the refusal both call moved to `./editorInsertHooks.ts` -- 0 behavior moved with them.
 * RE-POINTED 2026-12-22 (the third split, the 250-line aim pass, the owner-ordered design change on
 * `vditorConfig.ts`): the toolbars and upload hooks left `./vditorConfig.ts` for `./editorToolbarEntries.ts`,
 * `./editorToolbar.ts` and `./editorUpload.ts`, and that file keeps the container / theme mappings -- 0 behavior
 * moved with them.
 */

export interface MarkdownEditorDeps {
  /** `useLayoutPanels`'s flag: the container the editor mounts into, and the flag `P4.fix-2` watches (D-3). */
  isMobileLayout: ComputedRef<boolean>;
  /** `uiStore.isDark`, read through `useLayoutPanels`: the theme a rebuild starts from. */
  isDark: ComputedRef<boolean>;
  /** The rows the save patches in place (`notesStore.patchRow`), on the objects `QTable` renders (P4.4, D-2). */
  notesStore: ReturnType<typeof useNotesStore>;
  /** `Browse.vue`'s `showNetworkErrorDialog(message?)`: the network-error dialog and its message ref. */
  showNetworkError: (message?: string) => void;
  /** `Browse.vue`'s `showAttachmentDialog()` — the "List Attachments" button (`P4.7` owns that dialog). */
  showAttachments: () => void;
}

export function useMarkdownEditor(deps: MarkdownEditorDeps) {
  const editorStore = useEditorStore();
  // The panel bridge (option A MVP): this feature imports 0 from `../assistant/**` and none of it imports from here.
  const transferStore = useTransferStore();
  const { isMobileLayout, isDark, notesStore } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  // The instance lives here, not in the store (`uiStore.ts`'s rule): a store holding it would hold an editor.
  const vditorInstance = ref<Vditor | null>(null);
  // A marked row opens READ-ONLY (ask 6 (b), 2026-10-27): `./noteReadOnly.ts` carries the ruling and both
  // refusals; the switch sits here because the instance carries the mode.
  const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);
  // Thunks on purpose: the toolbars are built at mount, the handlers are declared below.
  const toolbarHandlers: VditorToolbarHandlers = {
    onSave: () => handleSaveNote(),
    onShowAttachments: () => deps.showAttachments(),
    onTransferToAssistant: () => handleTransferToAssistant(),
  };
  /* THE TWO INSERT HOOKS AND THE ONE REFUSAL BOTH CALL (2026-12-22 split): they live in `./editorInsertHooks.ts`,
     handed the instance ref and the read-only switch; `setEditorTheme` below stays because it is the layout's hook,
     not an insert. */
  const { insertValue, insertMarkdown } = createEditorInsertHooks({ vditorInstance, readOnlyNote });

  /** `useLayoutPanels`'s `setEditorTheme` hook: day and night re-theme whichever instance is live. */
  const setEditorTheme = (theme: 'dark' | 'classic') => {
    vditorInstance.value?.setTheme(theme);
  };

  /* THE TRANSFER, BOTH WAYS (2026-12-21 split): the body of the editor -> assistant transfer and the reverse consume
     live in `./editorTransfer.ts`, handed the instance as a yes/no read only (0 `Vditor` import there) and the
     `insertValue` hook above (0 second insert path). THIS file keeps the instance the transfer's guards ask about,
     and the window registration below, on the `useShortcuts.ts` idiom. */
  const { sendSelectionToAssistant, handleTransferToAssistant } = createEditorTransfer({
    isMobileLayout,
    editorIsLive: () => vditorInstance.value !== null,
    readOnlyNote,
    insertValue,
  });

  /* THE BUILD AND THE THREE REBUILD ROUTES (2026-12-22 split): the `new Vditor(...)` build, the box-width observer
     and the two rebuild watchers live in `./editorBuild.ts`, handed the instance ref, the mode switch, the toolbar
     thunks and the upload insert hook; the mount below still triggers the first build. */
  const { buildEditor, watchToolbarBoxWidth, stopWatchingToolbarBoxWidth } = createEditorBuild({
    vditorInstance,
    isMobileLayout,
    isDark,
    toolbarHandlers,
    readOnlyNote,
    insertMarkdown,
  });

  // The one registration and the one removal, on the `useShortcuts.ts` idiom: the SAME function object both ways.
  onMounted(() => {
    window.addEventListener('keydown', sendSelectionToAssistant);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', sendSelectionToAssistant);
    transferStore.withdrawEditorPanel(); // this composable's instance stops being usable with it
    stopWatchingToolbarBoxWidth(); // the observer goes with the instance it watched
  });

  onMounted(() => {
    buildEditor({
      isMobile: isMobileLayout.value,
      initialValue: msg('history.preview.loading.copy'),
      resetContentBaseline: true,
    });
    watchToolbarBoxWidth(); // the bar re-shapes when its box crosses the threshold
  });

  /** `Browse.vue`'s `loadRowContent`, body unchanged — including the warning it logs when handed nothing. */
  const loadRowContent = (rowData: Note | null | undefined) => {
    if (!rowData) {
      console.warn('loadRowContent called with null or undefined rowData');
      return;
    }

    const content = rowData.content || ''; // default to empty string if content missing
    vditorInstance.value?.setValue(content); // Set the editor content
    editorStore.setContentBaseline(vditorInstance.value?.getValue() || ''); // Update reactive content value
    editorStore.setCurrentNote(rowData); // Store current note
    readOnlyNote.applyFor(rowData); // ask 6 (b): a marked row opens read-only, a live row editable
  };

  /* The four-part editor check, spelled out once (`noteEditorPort.ts` names it): `vditorInstance` live AND
     `currentNote` set, or no note. The note features never see the instance, the baseline or `getValue()`. */
  const openNote = (): Note | null =>
    vditorInstance.value !== undefined &&
    vditorInstance.value !== null &&
    currentNote.value !== null &&
    currentNote.value !== undefined
      ? currentNote.value
      : null;

  const writeContent = (content: string) => {
    vditorInstance.value?.setValue(content);
    contentBaseline.value = vditorInstance.value?.getValue() ?? '';
  };

  const hasContentChanged = (): boolean => isEditorDirty(contentBaseline.value, vditorInstance.value?.getValue());

  /* THE SAVE (2026-12-21 split): the three refusals, the dirty check, the one PATCH and the counter / stamp
     adoption live in `./noteSave.ts`, handed `openNote()` above and the instance as a value read only (0 `Vditor`
     import there). The toolbar `save` entry and `Alt+W` / `Cmd+W` call the handler it returns, and the
     network-error dialog dep is passed through unchanged. */
  const handleSaveNote = createNoteSaveHandler({
    notesStore,
    showNetworkError: deps.showNetworkError,
    openNote,
    editorTarget: () => vditorInstance.value,
  });

  const editor: NoteEditorPort = { currentNote, contentBaseline, openNote, writeContent, loadRowContent };

  return { currentNote, editor, handleSaveNote, hasContentChanged, loadRowContent, insertValue, setEditorTheme };
}
