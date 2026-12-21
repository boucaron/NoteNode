import { onMounted, onUnmounted, ref, watch, type ComputedRef } from 'vue';
import { storeToRefs } from 'pinia';
import { Notify } from 'quasar';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { currentAppLocale, vditorLang } from '../../i18n/locale';
import { msg } from '../../i18n/messages';
import { useEditorStore } from '../../stores/editorStore';
import type { useNotesStore } from '../../stores/notesStore';
import { useTransferStore } from '../../stores/transferStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from '../note/noteEditorPort';
import { createEditorTransfer } from './editorTransfer';
import { createMarkedNoteReadOnly, markedNoteInsertCopy } from './noteReadOnly';
import { createNoteSaveHandler, isEditorDirty } from './noteSave';
import {
  desktopToolbarForWidth,
  editorContainerId,
  editorTheme,
  mobileToolbar,
  toolbarIsWide,
  uploadFailure,
  uploadSuccess,
  UPLOAD_ACCEPT,
  UPLOAD_FIELD_NAME,
  UPLOAD_MAX_BYTES,
  UPLOAD_MULTIPLE,
  UPLOAD_URL,
  type VditorToolbarHandlers,
} from './vditorConfig';

/**
 * The editor composable, moved out of `Browse.vue` whole at P4.6 (docs/P4-PLAN.md section E.1): a move, not a
 * redesign -- every literal, `console` line, `Notify` copy, option value and check order came across unchanged. It
 * owns the `new Vditor(...)`, the mount, the rebuild routes, `hasContentChanged`, `loadRowContent`, the two insert
 * helpers and `setEditorTheme`; `./vditorConfig.ts` owns the toolbars and the upload hooks, `./noteSave.ts` the save
 * path (its three refusals, the PATCH, the counter and stamp adoption), `./editorTransfer.ts` the panel transfer both
 * ways, `src/stores/editorStore.ts` the two plain values, `noteEditorPort.ts` the accessors. Deviations still visible
 * in the body: the save goes onto `NoteService.updateNote` (D16/G44: the path is prefix-free) while the network-error
 * dialog keeps the `/api` prefix because it is dialog text, not a request (G27/G44); the negative `Notify` still
 * fires before the dialog opens; Vditor is built in this composable's own `onMounted`; `handleSaveNote` asks
 * `openNote()` instead of spelling the four-part check; `savePayloadFor` / `isEditorDirty` are exported pure, from
 * `./noteSave.ts` since the 2026-12-21 split that moved the save body out of this file.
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

/** `Browse.vue`'s builder shape: `resetContentBaseline` is `true` only for the MOUNT — step 12's guard needs that. */
export interface BuildEditorInit {
  isMobile: boolean;
  initialValue: string;
  resetContentBaseline: boolean;
}

export function useMarkdownEditor(deps: MarkdownEditorDeps) {
  const editorStore = useEditorStore();
  // The panel bridge (option A MVP): this feature imports 0 from `../assistant/**` and none of it imports from here.
  const transferStore = useTransferStore();
  const { isMobileLayout, isDark, notesStore } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  // The instance lives here, not in the store (`uiStore.ts`'s rule): a store holding it would hold an editor.
  const vditorInstance = ref<Vditor | null>(null);
  // A marked row opens READ-ONLY (ask 6 (b)): `./noteReadOnly.ts` carries the ruling and both refusals; the switch
  // sits here because the instance carries the mode.
  const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);
  // Thunks on purpose: the toolbars are built at mount, the handlers are declared below.
  const toolbarHandlers: VditorToolbarHandlers = {
    onSave: () => handleSaveNote(),
    onShowAttachments: () => deps.showAttachments(),
    onTransferToAssistant: () => handleTransferToAssistant(),
  };
  /** ONE refusal, called by BOTH insert hooks, so the hooks are not two accounts of one refusal
   *  (P5.2 pin 5: before this pin the two hooks refused SILENTLY -- the row lost the text and said nothing). */
  const refuseInsert = () => {
    console.warn('insert refused - the note on screen is read-only, and nothing was inserted');
    Notify.create({ type: 'negative', message: markedNoteInsertCopy(), timeout: 5000 });
  };

  /** `insertDialogAttachment`'s path: Vditor's `insertValue(value, render)` with the flag the dialog passed. */
  const insertValue = (markdown: string, render: boolean) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b): Vditor's insert writes through a DOM Range
      return;
    }
    vditorInstance.value?.insertValue(markdown, render);
  };
  /** The upload `success` insert: one argument, because `render` defaults to `true`, as the original did. */
  const insertMarkdown = (markdown: string) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b)
      return;
    }
    vditorInstance.value?.insertValue(markdown);
  };
  /** `useLayoutPanels`'s `setEditorTheme` hook: day and night re-theme whichever instance is live. */
  const setEditorTheme = (theme: 'dark' | 'classic') => {
    vditorInstance.value?.setTheme(theme);
  };

  /* THE TRANSFER, BOTH WAYS (2026-12-21 split, the answer to this file standing 108 lines past the 500-line redesign
     line): the body of the editor -> assistant transfer and the reverse consume live in `./editorTransfer.ts`, which
     is handed the instance as a yes/no read only (0 `Vditor` import there) and the `insertValue` hook above (0 second
     insert path). THIS file keeps the two things the split must not move: the instance the transfer's guards ask about,
     and the window registration below, on the `useShortcuts.ts` idiom. */
  const { sendSelectionToAssistant, handleTransferToAssistant } = createEditorTransfer({
    isMobileLayout,
    editorIsLive: () => vditorInstance.value !== null,
    readOnlyNote,
    insertValue,
  });

  /* THE BAR IS BUILT FOR THE BOX IT STANDS IN (the owner's ordered iPad fix, option 2). The rule, the threshold and
     the measured fit cases live in `./vditorConfig.ts`, which cites the vendor facts there (an item list is a BUILD
     option and a `.vditor-toolbar__item` floats, so a bar out of width drops to a new line). WHAT THIS FILE ADDS:
     the `clientWidth` of the element the instance is built into, read ONCE per build, and ONE `ResizeObserver` on
     the desktop container, which re-runs the rebuild rule below when the box CROSSES
     `TOOLBAR_FULL_MIN_CONTAINER_WIDTH` and 0 time otherwise. THE OBSERVER IS NOT A THIRD VUE WATCHER (the watcher
     count is a pin in `./useMarkdownEditor.test.ts`): the browser's own size signal answers the assistant toggle, a
     panel drag and a window resize with one mechanism. THE MOBILE HALF IS LEFT ALONE -- `mobileToolbar` is a fixed
     list no width decides -- and where no `ResizeObserver` exists (this `node` harness) 0 observer is built. */
  const editorToolbarBoxWidth = (isMobile: boolean) => {
    const box = document.getElementById(editorContainerId(isMobile));
    return box === null ? 0 : box.clientWidth;
  };

  /** The shape the LIVE instance was built under: `null` while 0 instance stands, and for the mobile
   *  bar, whose list no width decides. Only the crossing of this value is worth a rebuild. */
  let toolbarWasWide: boolean | null = null;

  // The one registration and the one removal, on the `useShortcuts.ts` idiom: the SAME function object both ways.
  onMounted(() => {
    window.addEventListener('keydown', sendSelectionToAssistant);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', sendSelectionToAssistant);
    transferStore.withdrawEditorPanel(); // this composable's instance stops being usable with it
    stopWatchingToolbarBoxWidth(); // the observer goes with the instance it watched
  });

  /* D-3 fix (P4.fix-2), moved unchanged: a builder, so the watcher can re-run the identical setup for
     the other container -- same options, same upload handler; only the container id and toolbar differ. */
  const buildEditor = ({ isMobile, initialValue, resetContentBaseline }: BuildEditorInit) => {
    // the width this build is decided from: the box the instance is about to be built into, read ONCE.
    const editorBoxWidth = editorToolbarBoxWidth(isMobile);
    toolbarWasWide = isMobile ? null : toolbarIsWide(editorBoxWidth);

    vditorInstance.value = new Vditor(editorContainerId(isMobile), {
      value: initialValue, // '# Loading' at mount, the live editor text on a re-init
      /* Vditor builds every runtime asset URL as `cdn + '/dist/...'`, and its own default cdn is
         `https://unpkg.com/vditor@<version>` (measured in docs/P7-PLAN.md section 9). Pointing it here serves those
         assets from public/vditor/dist, which scripts/sync-vditor-assets.sh copies out of node_modules
         (git-ignored). Without that copy the editor asks a public CDN for its parser, language file and icons on
         every mount. */
      cdn: '/vditor',
      height: 'auto',
      // The language is the locale's, read in `../../i18n/locale.ts` and not spelled here; absent the env key the
      // answer is the English spelling this line used to hold.
      lang: vditorLang(),
      /* NIGHT AT BOOT CHANGES THE CONDITION OF THIS LINE: `./vditorConfig.ts` states the day/night flag is never
         true at mount, which held because only a menu press could set it. The composable that owns the flag now runs
         the night handler ONCE at boot on a dark-reporting machine (`prefersDarkAtBoot`,
         `../navigation/useLayoutPanels.ts`, built at `../browse/useBrowseComposition.ts` -- BEFORE this call), so
         such a machine answers `'dark'` HERE AT MOUNT: the face the P7 contrast fix in `src/style.css` was written
         for, not a colour bug; a light-reporting machine answers `'classic'` as before. NOT PROVEN HERE (G50: this
         suite mounts nothing): the dark-at-mount editor is a live reading for the owner's eye. */
      theme: editorTheme(isDark.value), // 'classic' at mount on light-reporting machines; see above
      toolbarConfig: { hide: false, pin: true },
      toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbarForWidth(toolbarHandlers, editorBoxWidth), // full or narrow, by the box
      upload: {
        url: UPLOAD_URL,
        fieldName: UPLOAD_FIELD_NAME,
        multiple: UPLOAD_MULTIPLE,
        max: UPLOAD_MAX_BYTES, // 1 GB limit for testing
        accept: UPLOAD_ACCEPT, // Optional: restrict to file types
        success: uploadSuccess(insertMarkdown),
        error: uploadFailure,
      },
      after() {
        // ONLY on the first build: a re-init must NOT re-baseline, or an unsaved edit would look saved and
        // switch off the 'Unsaved Changes / Discard' guard (step 12) after a resize.
        if (resetContentBaseline) {
          contentBaseline.value = vditorInstance.value?.getValue() ?? '';
        }
        readOnlyNote.rebuilt(currentNote.value); // every build is an EDITABLE instance: re-apply the mode (D-3)
        // the instance announces itself USABLE here, in the vendor's own ready hook, publishing the container.
        transferStore.publishEditorPanel(editorContainerId(isMobile));
      },
    });
  };

  /* THE REBUILD RULE, spelled ONCE because three routes pay it (768 px, a language press, a toolbar-width crossing):
     carry the live text out of the instance, withdraw the panel the assistant is reading, destroy, build again with
     `resetContentBaseline` left false, so the 'Unsaved Changes / Discard' guard (step 12) stays alive; the price is
     the caret, the selection and Vditor's own undo stack. THE CROSSING BODY below is the third route, and it acts
     only when the measured box answers the OTHER side of `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`: a toggle or resize that
     stays on one side re-shapes 0 bar and moves 0 caret, and the build itself re-measures that box, so a rebuild
     cannot wake the observer into a second one. */
  let toolbarBoxObserver: ResizeObserver | null = null;

  const rebuildForToolbarWidth = () => {
    const instance = vditorInstance.value;
    if (instance === null) return;

    const carried = instance.getValue() ?? contentBaseline.value ?? '';
    transferStore.withdrawEditorPanel(); // the same sliver the two rebuild watches name: 0 instance stands, 0 panel offered
    instance.destroy();
    vditorInstance.value = null;
    buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });
  };

  const watchToolbarBoxWidth = () => {
    // The browser's own size signal, asked once for the desktop container, which is always mounted (only CSS hides
    // one of the two). Where no `ResizeObserver` exists -- this `node` harness, an SSR pass -- 0 observer is built.
    if (typeof ResizeObserver === 'undefined') return;
    const box = document.getElementById(editorContainerId(false));
    if (box === null) return; // 0 container drawn: 0 box to watch

    toolbarBoxObserver = new ResizeObserver(() => {
      if (isMobileLayout.value) return; // the mobile bar is a fixed three-group list: 0 width decision, 0 rebuild below 1024
      const wide = toolbarIsWide(editorToolbarBoxWidth(false));
      if (wide === toolbarWasWide) return; // 0 rebuild while the bar keeps the shape it was built for
      rebuildForToolbarWidth();
    });

    toolbarBoxObserver.observe(box);
  };

  const stopWatchingToolbarBoxWidth = () => {
    if (toolbarBoxObserver === null) return;
    toolbarBoxObserver.disconnect();
    toolbarBoxObserver = null; // 0 observer outlives the instance whose box it watched
  };

  onMounted(() => {
    buildEditor({
      isMobile: isMobileLayout.value,
      initialValue: msg('history.preview.loading.copy'),
      resetContentBaseline: true,
    });
    watchToolbarBoxWidth(); // the bar re-shapes when its box crosses the threshold
  });

  /* D-3 fix (P4.fix-2), moved verbatim -- the `watch(isMobileLayout, ...)` `useLayoutPanels.test.ts` pins. Both
     layouts are always mounted (only CSS hides one), so crossing 768 px rebuilds into the visible container. */
  watch(isMobileLayout, (nowMobile, _wasMobile) => {
    // console strip (REMAINS row 3 item 3): the debug logs this watcher used to print are gone; 0 behavior moved.

    const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';

    transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: 0 instance stands between the destroy and the next `after()`
    vditorInstance.value?.destroy();
    vditorInstance.value = null;

    buildEditor({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
  });

  /* THE LANGUAGE REBUILD (`R8.3` STAGE D's rebuild half): Vditor fixes the language of an instance when that
     instance is BUILT, so a language press could not reach the toolbar names `./vditorConfig.ts` asks Vditor to name
     (their hover words come from `/vditor/dist/js/i18n/<lang>.js`, read once at build) nor this app's own `tip:`
     rows, asked when a toolbar array is built. A rebuild moves both because `buildEditor` re-reads the language and
     the toolbar array on every build, and it is the rebuild rule above. No line of `src/i18n/locale.ts` is needed:
     the getter reads that module's own `ref` through `currentAppLocale()`. WHAT THIS IS NOT: the words a user SEES
     -- `vitest.config.ts` runs `environment: 'node'`, so the rebuild is pinned as SOURCE TEXT in this file's test. */
  watch(
    () => currentAppLocale(),
    (nextLocale, wasLocale) => {
      if (nextLocale === wasLocale || vditorInstance.value === null) return;

      const carried = vditorInstance.value.getValue() ?? contentBaseline.value ?? '';

      transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: the same sliver, on the language route
      vditorInstance.value.destroy();
      vditorInstance.value = null;

      buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });
    },
  );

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
     adoption live in `./noteSave.ts`, which is handed `openNote()` above and the instance as a value read only (0
     `Vditor` import there). The toolbar `save` entry and `Alt+W` / `Cmd+W` call the handler it returns, and the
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
