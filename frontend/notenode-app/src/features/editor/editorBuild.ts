/* THE BUILD AND THE THREE REBUILD ROUTES, split off `./useMarkdownEditor.ts` 2026-12-22 (the 250-line aim pass, the
   second split of the file): the `new Vditor(...)` build, the box width the bar is built for, the `ResizeObserver`
   crossing route, the rebuild rule the three routes pay (768 px, a language press, a toolbar-width crossing) and the
   two watchers that re-run it. The composable keeps the instance ref, the mount and the port surface, and hands
   this file the ref, the mode switch, the toolbar handlers and the upload insert hook. RE-POINTED 2026-12-22 (the
   third split, the 250-line aim pass): the bars, the pieces every bar is built from and the upload hooks left
   `./vditorConfig.ts` for `./editorToolbar.ts`, `./editorToolbarEntries.ts` and `./editorUpload.ts`; the file keeps
   the container / theme mappings. The stylesheet import travels
   with the code that builds the instance -- the P4.7 rule the `vditor/dist/index.css` pin in
   `./useMarkdownEditor.test.ts` records. */

import { watch, type ComputedRef, type Ref } from 'vue';
import { storeToRefs } from 'pinia';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { currentAppLocale, vditorLang } from '../../i18n/locale';
import { useEditorStore } from '../../stores/editorStore';
import { useTransferStore } from '../../stores/transferStore';
import { desktopToolbarForWidth, mobileToolbar, toolbarIsWide } from './editorToolbar';
import type { VditorToolbarHandlers } from './editorToolbarEntries';
import {
  uploadFailure,
  uploadSuccess,
  UPLOAD_ACCEPT,
  UPLOAD_FIELD_NAME,
  UPLOAD_MAX_BYTES,
  UPLOAD_MULTIPLE,
  UPLOAD_URL,
} from './editorUpload';
import type { MarkedNoteReadOnly } from './noteReadOnly';
import { editorContainerId, editorTheme } from './vditorConfig';

/** `Browse.vue`'s builder shape: `resetContentBaseline` is `true` only for the MOUNT — step 12's guard needs that. */
export interface BuildEditorInit {
  isMobile: boolean;
  initialValue: string;
  resetContentBaseline: boolean;
}

/** The two methods the build and the routes call on the live instance, spelled structurally (the `SaveTarget` /
 *  `ReadOnlyTarget` idiom): the ref `ref<Vditor | null>(null)` answers the mapped type structurally and not as the
 *  class -- its private members are nominal -- so the dep names the methods, not the class. */
export interface RebuildTarget {
  getValue(): string;
  destroy(): void;
}

export interface EditorBuildDeps {
  /** The composable's instance ref: this file builds into it, and the routes read it and set it to `null`. */
  vditorInstance: Ref<RebuildTarget | null>;
  /** `useLayoutPanels`'s flag: which container the next build targets (`#vditor` / `#vditorMobile`). */
  isMobileLayout: ComputedRef<boolean>;
  /** `uiStore.isDark`, read through `useLayoutPanels`: the theme a build starts from. */
  isDark: ComputedRef<boolean>;
  /** The thunks the two bars are built from, on the save / attachments / transfer idiom. */
  toolbarHandlers: VditorToolbarHandlers;
  /** The core's read-only switch: every build re-applies the mode through it (D-3). */
  readOnlyNote: MarkedNoteReadOnly;
  /** The upload `success` insert from `./editorInsertHooks.ts` (0 second insert path). */
  insertMarkdown: (markdown: string) => void;
}

/** The build and the three routes that re-run it: `buildEditor` for the mount and every rebuild, and the observer
 *  watch / stop pair the composable's mount and unmount hooks drive. */
export function createEditorBuild(deps: EditorBuildDeps) {
  const editorStore = useEditorStore();
  const transferStore = useTransferStore();
  const { vditorInstance, isMobileLayout, isDark, toolbarHandlers, readOnlyNote, insertMarkdown } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  /* THE BAR IS BUILT FOR THE BOX IT STANDS IN (the owner's ordered iPad fix, option 2, 2026-12-20). The rule, the
     threshold and the measured fit cases live in `./editorToolbar.ts` (RE-POINTED 2026-12-22 BY THE THIRD SPLIT: the
     rule, the threshold and the essay moved with the bars; an item list is a BUILD option and a
     `.vditor-toolbar__item` floats, so a bar out of width drops to a new line). WHAT THIS FILE ADDS: the
     `clientWidth` of the element the instance is built into, read ONCE per build, and ONE `ResizeObserver` on the
     desktop container, which re-runs the rebuild rule below when the box CROSSES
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

  /* D-3 fix (P4.fix-2): a builder, so the watcher can re-run the identical setup for the other container -- same
     options, same upload handler; only the container id and toolbar differ. */
  const buildEditor = ({ isMobile, initialValue, resetContentBaseline }: BuildEditorInit) => {
    // the width this build is decided from: the box the instance is about to be built into, read ONCE.
    const editorBoxWidth = editorToolbarBoxWidth(isMobile);
    toolbarWasWide = isMobile ? null : toolbarIsWide(editorBoxWidth);

    vditorInstance.value = new Vditor(editorContainerId(isMobile), {
      value: initialValue, // '# Loading' at mount, the live editor text on a re-init
      /* Vditor builds every runtime asset URL as `cdn + '/dist/...'`; its own default cdn is
         `https://unpkg.com/vditor@<version>` (measured in docs/P7-PLAN.md section 9). Pointing it here serves those
         assets from public/vditor/dist, which scripts/sync-vditor-assets.sh copies out of node_modules
         (git-ignored). Without the copy the editor asks a public CDN for its parser, language file and icons on
         every mount. */
      cdn: '/vditor',
      height: 'auto',
      // The language is the locale's, read in `../../i18n/locale.ts` and not spelled here; no env key means English.
      lang: vditorLang(),
      /* The day/night flag is no longer guaranteed false at mount: the composable that owns it runs the night
         handler ONCE at boot on a dark-reporting machine (`prefersDarkAtBoot`,
         `../navigation/useLayoutPanels.ts`, built BEFORE this call), so such a machine answers `'dark'` HERE AT
         MOUNT -- the face the P7 contrast fix in `src/style.css` was written for. NOT PROVEN HERE (G50: this suite
         mounts nothing): the dark-at-mount editor is a live reading for the owner's eye. */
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

  /* D-3 fix (P4.fix-2): the `watch(isMobileLayout, ...)` `useLayoutPanels.test.ts` pins. Both layouts are always
     mounted (only CSS hides one), so crossing 768 px rebuilds into the visible container. */
  watch(isMobileLayout, (nowMobile, _wasMobile) => {
    // console strip (REMAINS row 3 item 3, 2026-12-19): the debug logs this watcher used to print are gone; 0 behavior moved.

    const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';

    transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: 0 instance stands between the destroy and the next `after()`
    vditorInstance.value?.destroy();
    vditorInstance.value = null;

    buildEditor({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
  });

  /* THE LANGUAGE REBUILD (`R8.3` STAGE D, 2026-11-07): Vditor fixes the language of an instance when that instance
     is BUILT (hover words come from `/vditor/dist/js/i18n/<lang>.js`, read once at build), so a language press
     rebuilds through the rule above -- `buildEditor` re-reads the language and the toolbar array on every build.
     No line of `src/i18n/locale.ts` is needed: the getter reads that module's own `ref` through
     `currentAppLocale()`. WHAT THIS IS NOT: the words a user SEES -- `vitest.config.ts` runs `environment: 'node'`,
     so the rebuild is pinned as SOURCE TEXT in this file's test. */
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

  return { buildEditor, watchToolbarBoxWidth, stopWatchingToolbarBoxWidth };
}
