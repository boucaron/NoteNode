import { onMounted, onUnmounted, ref, watch, type ComputedRef } from 'vue';
import { storeToRefs } from 'pinia';
import { Notify } from 'quasar';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { NoteService } from '../../api/endpoints/noteService';
import { carriedRevision, carriedStamp, refusalSentence } from '../../api/revisionAdoption';
import { currentAppLocale, vditorLang } from '../../i18n/locale';
import { msg } from '../../i18n/messages';
import { useEditorStore } from '../../stores/editorStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTransferStore } from '../../stores/transferStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from '../note/noteEditorPort';
import {
  desktopToolbar,
  editorContainerId,
  editorTheme,
  mobileToolbar,
  uploadFailure,
  uploadSuccess,
  UPLOAD_ACCEPT,
  UPLOAD_FIELD_NAME,
  UPLOAD_MAX_BYTES,
  UPLOAD_MULTIPLE,
  UPLOAD_URL,
  type VditorToolbarHandlers,
} from './vditorConfig';
import {
  createMarkedNoteReadOnly,
  isMarkedByTheDelete,
  markedNoteInsertCopy,
  markedNoteSaveCopy,
} from './noteReadOnly';

/**
 * P4.6 (docs/P4-PLAN.md §E.1, MASTER_PLAN.md §8.1/§8.2) — the editor `Browse.vue` owned since before P4: the
 * `new Vditor(…)`, the mount, `P4.fix-2`'s 768 px rebuild, the save path (`Browse.vue`'s last axios site),
 * `hasContentChanged`, `loadRowContent`, the two insert helpers and `setEditorTheme`. `./vditorConfig.ts` owns
 * the toolbars and the upload hooks, `src/stores/editorStore.ts` the two plain values. This is what
 * `noteEditorPort.ts` was declared for (`P4.5`): a move, not a redesign — every literal, `console` line,
 * `Notify` copy, option value and check order came across as it was; no note-handler body changed. Deviations
 * (named again in the commit message, full rationale in `docs/P4-LOG.md` §1):
 *  1. the save goes onto `NoteService.updateNote` (D16/G44: the path is prefix-free, while the `'URL was = …
 *     error = …'` string keeps the prefix because it is dialog text, not a request (G27/G44).
 *  2. the dialog is opened with the message (`P4.5`'s idiom); the negative `Notify` still fires first, so the
 *     toast-then-dialog order the user sees is unchanged.
 *  3. the mount hook is this composable's own: Vditor is built before `Browse.vue`'s `onMounted` starts
 *     `handleRefresh()` — an ordering change nothing depends on.
 *  4. `handleSaveNote` asks `openNote()` for the note instead of spelling the four-part check again.
 *  5. `savePayloadFor` / `isEditorDirty` are exported pure so a test can pin them (the P4.2 pattern).
 * Stays in `Browse.vue`: the `Alt+W` shortcut (`P4.8`), the attachment dialog + its Insert button (`P4.7`) and
 * the dialog refs reached through the thunks below — the P4.1 menu's TDZ idiom.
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

/** The seven fields `PATCH /notes/{id}` carries, in the order `Browse.vue` built them (the payload `patchRow` merges).
 *  P5.7 (2026-10-29/30): `revision` is the seventh, the counter the row on screen was read at - the number the backend
 *  compares before it lets the write through. A payload without it is a save the app refuses with 400 before it looks
 *  at the row, which is the honest answer about a request that cannot be judged. */
export function savePayloadFor(note: Note, content: string): Note {
  return {
    id: note.id,
    title: note.title,
    content,
    createDate: note.createDate,
    ...(note.parentNotenodeId === undefined ? {} : { parentNotenodeId: note.parentNotenodeId }),
    active: note.active,
    revision: note.revision,
  };
}

/** Dirty or not — one function for both spellings it was written in (`hasContentChanged()` compared
 *  `!==`, the save path compared `===`). An `undefined` `liveValue` (no instance) is "dirty", as before. */
export function isEditorDirty(baseline: string, liveValue: string | undefined): boolean {
  return baseline !== liveValue;
}

/** RULING (b) OF 2026-10-29 (docs/P5-PLAN.md item 24, your word "refuse"): the copy a save whose row carries no
 * identifier answers with. The refusal happens in `handleSaveNote`, before any payload and before any request. */
/* RE-POINTED 2026-11-07 (`R8.3`, group D): the const this comment documented is GONE -- the sentence is the row
 * `editor.noIdentifier.copy`, asked at the refusal itself, for the reason every row of this file has: a const read at
 * import time is a word a language press cannot move. The ruling above stands exactly as written. */

export function useMarkdownEditor(deps: MarkdownEditorDeps) {
  const editorStore = useEditorStore();
  // 2026-12-18 (option A MVP, the owner's ordered word "Implement MVP of option A"): the panel bridge. This feature
  // imports 0 from `../assistant/**` and none of it imports from here -- the store in between is the only seam.
  const transferStore = useTransferStore();
  const { isMobileLayout, isDark, notesStore } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  // The instance lives here, not in the store (`uiStore.ts`'s rule): a store holding it would hold an editor.
  const vditorInstance = ref<Vditor | null>(null);
  // ASK 6 (b) 2026-10-27: a marked row opens READ-ONLY. `./noteReadOnly.ts` carries the ruling, the measured Vditor
  // facts and both refusals; the switch sits here because the instance is what carries the mode.
  const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);
  // Thunks on purpose: the toolbars are built at mount, the handlers are declared below.
  const toolbarHandlers: VditorToolbarHandlers = {
    onSave: () => handleSaveNote(),
    onShowAttachments: () => deps.showAttachments(),
    // 2026-12-19 (the toolbar-button act): the third custom button, same thunk idiom as the two above.
    onTransferToAssistant: () => handleTransferToAssistant(),
  };
  /** P5.2 pin 5 (2026-11-02): the two hooks below refused SILENTLY from 2026-10-27 until this pin - the row lost the
   *  text and said nothing. ONE refusal, called by BOTH hooks, so the hooks are not two accounts of one refusal. */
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

  /* EDITOR -> ASSISTANT DRAFT (2026-12-18, option A MVP -- cross-panel selection transfer, the owner's ordered word
     "Implement MVP of option A"). `Ctrl+Shift+K` hands the editor's OWN selection to `src/stores/transferStore.ts`;
     `../assistant/components/Composer.vue` reads that slot into its draft through the `appendDraft` rule it already
     owns (one newline). Nothing is sent to the model by this handler: the text lands in the composer and the user
     presses Send.

     WHY THIS CHORD, checked against the vendor and against this app:
      - Vditor 4.0.1 binds keys through its `matchHotKey(` calls ONLY: 25 of them in
        `node_modules/vditor/dist/index.js` -- Cmd over `= - Enter X Z Y A`, Shift+Cmd over `U D X F G = - L C R ; J`,
        and the two `menuItem.hotkey` reads at :9782 / :9793 (this app sets no `menu`, so they answer nothing). NO call
        site names `K`. What a reader may find at :15008 is the `hotkey:` LABEL of the toolbar's `link` item -- the
        vendor's own two-key glyph, put into the hover text by `src/ts/toolbar/MenuItem.ts:17-21` and shipped by
        `./vditorConfig.ts:94` -- and `toolbar/index.ts` binds 0 keydown for such a label. The matcher itself reads
        ctrl-or-meta, insists on `!event.altKey`, and matches the shift flag against the shift flag
        (`if (isCtrl(event) && event.key.toLowerCase() === key.toLowerCase() && !event.altKey` at :6734-6735), so a
        Shift-carrying chord cannot answer a single-modifier hotkey at all.
      - this app's own keyboard half (`../navigation/useShortcuts.ts`) answers Alt only
        (`const appHotkey = (event.altKey || event.metaKey) && !event.ctrlKey;`), so it cannot fire on a Ctrl chord.

     THE SCOPE, and what it is copied from: `Composer.vue` guards its Send chord on the footer element that owns the
     composer (`@keydown.ctrl.enter.prevent="trySend"`), so a key typed outside that footer never reaches it. This
     composable mounts no element of its own to hang a template listener on, so the same rule is read as CONTAINMENT on
     the window: the event target must sit inside the container the live instance was built into (`editorContainerId`
     -> `#vditor` / `#vditorMobile`, both always mounted, `./vditorConfig.ts:25-27`). A `Ctrl+Shift+K` typed in the
     assistant composer, a table cell, a tree field, a rename input or a dialog is outside that container: 0 store
     write, 0 `preventDefault` -- the keystroke stays whatever it was typed into.

     THREE SILENT REFUSALS, in the order the handler asks them: not the chord; no instance, or the key was typed
     outside the editor container; nothing selected. `getSelection()` is typed `string`
     (`node_modules/vditor/dist/index.d.ts:30`) but answers `undefined` in preview mode (`src/index.ts:191-201`), so the
     `undefined` case is checked rather than cast away -- 0 `any`, which `eslint.config.mjs` makes an error. A read-only
     note is NOT a refusal here: this reads text out and writes nothing back, and `./noteReadOnly.ts` refuses writes. */
  /* TRANSFER CORE (2026-12-19, the toolbar-button act -- the owner's ordered word: the chord "does not work at
     all" in his live browser, so a SMALL BUTTON joins the editor toolbar and the transfer must run ONE body.
     This function IS that body: the `Ctrl+Shift+K` handler below and the toolbar button's `Notify` wrapper below
     both call it, 0 second copy of the read. THE GUARDS keep the old handler's order -- no live instance answers
     false (the 2026-12-18 refusal STAYS FIRST); the instance read answering `undefined`/`''` falls to the PREVIEW-
     HALF FALLBACK (2026-12-19 amendment), whose own dated comment moved VERBATIM with its code; still nothing
     answers false; else the store write and true. `container !== null &&` joins the fallback's containment line
     only because the core no longer sits behind the chord's own containment gate -- for the chord the container
     is already proven non-null, for the button it is whichever live container the instance was built into. The
     chord keeps its silence (0 `Notify` from the core -- the THREE SILENT REFUSALS above stand unchanged); the
     button answers visibly, in `handleTransferToAssistant` beside the wrapper's own dated note. */
  const transferSelectionToAssistant = (): boolean => {
    const instance = vditorInstance.value;
    if (instance === null) return false;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));

    /* PREVIEW-HALF FALLBACK (dated amendment 2026-12-19; the owner's ordered fix, his report on the chord VERBATIM
       "not working"). WHY IT WAS NEEDED: `getSelection()` routes to `getSelectText`
       (`node_modules/vditor/dist/index.js:15930-15940` -> `:9558-9562`), and `getSelectText` answers `""` unless
       `selectIsEditor` (`:4915-4925`) finds the range's common ancestor inside the CURRENT-MODE EDITOR element --
       so a selection dragged in the split view's PREVIEW half (`.vditor-preview`, still inside `#vditor`) answered
       `""` and the chord no-oped silently. WHAT THIS ADDS: when the instance read answers `undefined` or `''`, the
       handler reads `window.getSelection()`, takes range 0 only when `rangeCount > 0`, and insists on CONTAINMENT
       AT BOTH ENDS -- `container.contains` on `range.startContainer` AND on `range.endContainer`, against the same
       container resolved above, whose containment covers the preview half too -- then uses `range.toString().trim()`.
       THE TEXT SO READ IS RENDERED TEXT, honestly named: the preview half holds the rendered HTML, not the markdown
       source -- `## Head` arrives as `Head` and `**bold**` arrives as `bold`; this hand copies what the reader sees.
       WHICH CASE SERVES WHAT: the no-instance refusal above STAYS FIRST and keeps its old meaning -- a chord typed
       while 0 instance is live transfers nothing, even if a window selection happens to sit in the mounted-empty
       container; the fallback needs only that container, not the instance, and it serves the other case: an instance
       that is live while the selection sits in the preview half. A fallback that trims to `''` lands on the same
       silent refusal as before. `let` replaces `const` on the read line below -- the one prior line this amendment
       edits, and only because the fallback must be able to fill it. */
    let selected = instance.getSelection() as string | undefined; // `undefined` in preview mode, typed `string`
    if (selected === undefined || selected === '') {
      const sel = window.getSelection();
      const range = sel !== null && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (
        container !== null &&
        range !== null &&
        container.contains(range.startContainer) &&
        container.contains(range.endContainer)
      ) {
        selected = range.toString().trim();
      }
    }
    if (selected === undefined || selected === '') return false;

    transferStore.sendToAssistant(selected);
    return true;
  };

  const sendSelectionToAssistant = (event: KeyboardEvent) => {
    const isChordKey = event.key.toLowerCase() === 'k';
    // The vendor's own reading: Cmd on macOS, Ctrl elsewhere, and never together with Alt (G37's AltGr compose key
    // reports ctrlKey AND altKey).
    const ctrlOrCmd = (event.ctrlKey || event.metaKey) && !event.altKey;
    if (!isChordKey || !event.shiftKey || !ctrlOrCmd) return;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));
    const target = event.target;
    if (container === null || !(target instanceof Node) || !container.contains(target)) return;

    // 2026-12-19 (the toolbar-button act): the READ and the store write moved into `transferSelectionToAssistant()`,
    // shared with the toolbar button -- 0 second copy. THE REFUSAL ORDER OF THIS HANDLER IS UNMOVED: the chord keys,
    // the containment gate above (still before any instance read), then the shared body, whose no-instance and
    // nothing-selected refusals answer false; `preventDefault` still fires on the success path only.
    if (!transferSelectionToAssistant()) return;
    event.preventDefault();
  };

  /* THE BUTTON'S ANSWER (2026-12-19, dated -- the owner's ask: the transfer must be CHECKABLE VISIBLY, so a
     failure is tellable from a success). THE `Notify` fires HERE, in this composable, on the idiom its
     insert-refusal and save-refusal toasts already stand on (every copy asked from the dictionary); the toolbar
     entry in `./vditorConfig.ts` stays as thin as `saveEntry` -- its `click` only calls the handler it was handed.
     THE TWO WORDS ARE DICTIONARY ROWS
     (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`, all nine locales): success -> a POSITIVE
     toast ending in the character count, read back from the store slot the transfer just filled (`pendingDraft`
     holds exactly the text `sendToAssistant` wrote; the composer consumes it later); nothing readable -> a
     WARNING toast, the `tags.attach.noSelection.copy` warning idiom. THE ONE CASE THE TWO WORDS SHARE, named and
     not smoothed: a press while 0 instance is live answers the same warning -- the button stands on the editor's
     own toolbar, so that is the rebuild-window sliver between `destroy()` and the next build, and the chord's
     silent no-instance refusal is untouched by this act. */
  const handleTransferToAssistant = () => {
    if (transferSelectionToAssistant()) {
      Notify.create({
        type: 'positive',
        message: msg('editor.transfer.sent.copy') + String(transferStore.pendingDraft?.length ?? 0),
        timeout: 5000,
      });
      return;
    }
    Notify.create({ type: 'warning', message: msg('editor.transfer.empty.copy'), timeout: 5000 });
  };

  // The one registration and the one removal, on the `useShortcuts.ts` idiom: the SAME function object both ways, so
  // an unmount really does detach this composable's listener.
  onMounted(() => {
    window.addEventListener('keydown', sendSelectionToAssistant);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', sendSelectionToAssistant);
  });

  /* D-3 fix (P4.fix-2), moved unchanged: a builder, so the watcher can re-run the identical setup for the
     other container — same options, same upload handler; only the container id and the toolbar array differ. */
  const buildEditor = ({ isMobile, initialValue, resetContentBaseline }: BuildEditorInit) => {
    vditorInstance.value = new Vditor(editorContainerId(isMobile), {
      value: initialValue, // '# Loading' at mount, the live editor text on a re-init
      /* P7 row 1 (ASK 45 "(c)"): Vditor builds every runtime asset URL as `cdn + '/dist/...'`, and its own default
         cdn is `https://unpkg.com/vditor@<version>` (measured in docs/P7-PLAN.md section 9). Pointing it here makes
         the app serve those assets from public/vditor/dist, which scripts/sync-vditor-assets.sh copies out of
         node_modules and which is git-ignored. Without that copy the editor fetches its 3.7 MB markdown parser,
         its language file and its toolbar icons from a public CDN on every mount. */
      cdn: '/vditor',
      height: 'auto',
      // P8 row `R8.3` (2026-11-07, ruled "(B)"): the language is the locale's, read in `../../i18n/locale.ts` and not
      // spelled here any more. Absent the key the answer is the English spelling this line used to hold, and Vditor loads
      // its language file from the `cdn` above -- `/vditor/dist/js/i18n/`, 12 files measured this stop, both names covered.
      lang: vditorLang(),
      /* NIGHT AT BOOT CHANGES THE CONDITION OF THIS LINE, 2026-11-10 (`P8` working session 45, option (B) of
         `docs/P8-PLAN.md` section 74). THE TRAILING SENTENCE STANDS AS COMMITTED and it was true until this act:
         `./vditorConfig.ts:34` states the day/night flag is never true at mount, and it was so because only a menu
         press could set the flag. The composable that owns the flag now runs the night handler ONCE at boot on a
         dark-reporting machine (`prefersDarkAtBoot`, `../navigation/useLayoutPanels.ts`) and it is built at
         `../browse/useBrowseComposition.ts:89` -- BEFORE this call and before the `onMounted` below -- so on such a
         machine the theme answered HERE is `'dark'` AT MOUNT: the face the P7 contrast fix in `src/style.css` was
         written for, and not a colour bug. A light-reporting machine answers `'classic'` exactly as it did
         yesterday, because the boot act takes the night side only. NOT PROVEN HERE (G50: this suite mounts
         nothing): the dark-at-mount editor is a live reading for the owner's eye, and IF HE RULES IT UNWANTED the
         change is one line -- a ruling for a later act, and not this hand's to take. */
      theme: editorTheme(isDark.value), // always 'classic' at mount: isDark can only be true after a re-init
      toolbarConfig: { hide: false, pin: true },
      toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbar(toolbarHandlers),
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
      },
    });
  };

  onMounted(() => {
    buildEditor({
      isMobile: isMobileLayout.value,
      initialValue: msg('history.preview.loading.copy'),
      resetContentBaseline: true,
    });
  });

  /* D-3 fix (P4.fix-2), moved verbatim — the `watch(isMobileLayout, …)` `useLayoutPanels.test.ts` pins. Both
     layouts are always mounted (only CSS hides one), so crossing 768 px rebuilds into the container that just
     became visible, carrying the live text over and NOT re-baselining. */
  watch(isMobileLayout, (nowMobile, wasMobile) => {
    console.log(
      `layout crossed 768px: ${wasMobile ? 'mobile' : 'desktop'} -> ${nowMobile ? 'mobile' : 'desktop'}, re-init Vditor`,
    );

    const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';

    vditorInstance.value?.destroy();
    vditorInstance.value = null;

    buildEditor({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
  });

  /* STAGE D's rebuild half (2026-11-08, `R8.3`, the owner's word "Build it", answering the ask this hand put): Vditor
     fixes the language of an instance when that instance is BUILT (`node_modules/vditor/src/index.ts:89`), so a
     language press could not reach the 33 toolbar names `./vditorConfig.ts` asks Vditor to name -- their hover words
     come from `/vditor/dist/js/i18n/<lang>.js`, read once at build -- nor this app's own 2 `tip:` rows, which are
     asked when a toolbar array is built. A rebuild moves both, because `buildEditor` re-reads the language and the
     toolbar array on every build. THE SHAPE is the rebuild above, on purpose: the live text is carried over, the
     baseline is NOT re-set (step 12 stays alive), and `after()` re-applies the read-only mode. WHAT IT COSTS, named
     and not buried: a language press drops the caret, the selection and Vditor's own undo/redo stack, and the editor
     re-parses -- the price this app already pays when a window crosses 768 px. No line of `src/i18n/locale.ts` is
     needed for it: the getter reads that module's own `ref` (its line 189) through `currentAppLocale()`, so the
     reactivity lands here and the mechanism file stands at its 247 lines. WHAT THIS IS NOT: the words a user SEES --
     `vitest.config.ts` runs `environment: 'node'`, so the rebuild itself is pinned as SOURCE TEXT in
     `./useMarkdownEditor.test.ts` and the toolbar words remain the owner's reading on vite 10880. */
  watch(
    () => currentAppLocale(),
    (nextLocale, wasLocale) => {
      if (nextLocale === wasLocale || vditorInstance.value === null) return;

      console.log(`locale changed: ${wasLocale} -> ${nextLocale}, re-init Vditor`);

      const carried = vditorInstance.value.getValue() ?? contentBaseline.value ?? '';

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

  const handleSaveNote = () => {
    console.log('Save action triggered!');
    const note = openNote();
    const instance = vditorInstance.value;

    if (note === null || instance === null) {
      return;
    }

    // ASK 6 (b) 2026-10-27: a marked note is read-only, so this write is refused - no payload, no request, and
    // `Alt+W` / `Cmd+W` (`useShortcuts.ts`) lands here for the same reason the toolbar's `save` button does.
    if (isMarkedByTheDelete(note)) {
      console.warn('handleSaveNote - the note on screen is marked deleted, nothing is sent');
      Notify.create({ type: 'negative', message: markedNoteSaveCopy(), timeout: 5000 });
      return;
    }

    // RULING (b) OF 2026-10-29, your word "refuse": a row with no identifier has nothing to edit, so this refuses HERE
    // instead of asking `PATCH /notes/null` and taking its 400. `src/models/Note.ts` types an absent identifier as
    // `null`, so `null` is the only spelling a row of this app can carry - and `NoteService.updateNote` is typed
    // `string` (not `string | null`) so no caller of it can even name that request. No baseline moved, no payload
    // built, no request sent.
    const noteId = note.id;
    if (noteId === null) {
      console.warn('handleSaveNote - the note on screen carries no identifier, nothing is sent');
      Notify.create({ type: 'negative', message: msg('editor.noIdentifier.copy'), timeout: 5000 });
      return;
    }

    const liveValue = instance.getValue();

    // Prevent to save the same content
    if (!isEditorDirty(contentBaseline.value, liveValue)) {
      console.warn('handleSave() - still the same content - skipping');
      return;
    }

    editorStore.setContentBaseline(liveValue);
    const payload = savePayloadFor(note, contentBaseline.value);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it); the request itself is
    // `/notes/{id}` on the shared client — the prefix is the client's, not this file's (G44). P5.6, 2026-10-29.
    const url = '/api/notes/' + noteId;

    NoteService.updateNote(noteId, payload)
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Success');
        Notify.create({
          type: 'positive',
          message: msg('editor.note.saved.copy'),
          timeout: 3000,
        });

        if (response !== null && response !== undefined) {
          // P5.7 (docs/P5-PLAN.md section 6 row 5): the counter the ANSWER carries becomes the counter this client
          // holds, in both places it holds a row - the table row `patchRow` patches in place and the editor's own
          // `currentNote`, which is what the next save reads. Without this, the save that just succeeded would make
          // the next save of the same note refuse itself.
          const written: Note = {
            ...payload,
            revision: carriedRevision(response, payload.revision),
            // Item 28 (2026-10-30, your word "3 (a)"): the save is a write of the row, and every write of this table now
            // stamps who wrote it and when - so the row this client keeps after a save carries the stamp the ANSWER
            // carries instead of the one it read when the list was loaded. The held value is the row the TABLE is showing
            // (`findRow`), not the payload: a payload is the body this client sent, and a body carries no name - the
            // server reads the who out of the credentials. Without this line the last-changed text goes stale on the
            // very action that just happened.
            ...carriedStamp(response, notesStore.findRow(payload.id) ?? payload),
          };

          if (!notesStore.patchRow(written.id, written)) {
            console.error('After save - cannot find the row in the list to update...');
          }

          editorStore.setCurrentNote(written);
        }
      })
      .catch(function (error) {
        // handle error
        console.error('Error ' + error);

        // P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5): the copy the user sees is the SENTENCE the backend
        // wrote - the 409 "This note has been changed by someone else since it was last seen: the save was refused."
        // and its 400 twin, "A note save must name the revision it writes from: this request carries none." - because a
        // refusal that reaches the screen as the request library's "Request failed with status code 409" says nothing
        // about the note on screen. `detail` is where this application puts what it means (the ruling of 2026-10-25),
        // and this is the same reading `../trash/useTrashPanel.ts` has done for the restore refusal since 2026-10-26.
        // With nothing to read - no body, a 500 with no `detail` - the shipped copy below is untouched.
        const sentence = refusalSentence(error);

        Notify.create({
          type: 'negative',
          message: sentence || error?.message || msg('editor.save.failed.copy'),
          timeout: 5000,
        });

        // the same message text `Browse.vue` built (deviation 2: one call sets it and opens the dialog)
        // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the words around the address and
        // around the thrown value ask the dictionary (`dialog.networkError.urlStart.copy` / `.errorWord.copy`). The
        // address and the error themselves follow no language -- one is the request, the other is what it answered with.
        deps.showNetworkError(
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
        );
      })
      .finally(function () {
        // always executed
      });
  };
  const editor: NoteEditorPort = { currentNote, contentBaseline, openNote, writeContent, loadRowContent };

  return { currentNote, editor, handleSaveNote, hasContentChanged, loadRowContent, insertValue, setEditorTheme };
}
