/**
 * THE CENSUS OF PINNED LINE COUNTS. One table, one number per pinned file, and it is the ONLY
 * place a frontend file's exact line count is written.
 *
 * A pin used to be a trio: `expect(lines(src)).toBe(227)`, `expect(250 - lines(src)).toBe(23)`,
 * `expect(500 - lines(src)).toBe(273)` -- one number stated three times, and the same trio again
 * in a second or third test file. Every trio moved here. A test now keeps ONE exact assertion
 * against this table (`expect(lines(src)).toBe(EXPECTED_LINES['rel'])`) and, where it used to
 * state one, the rule that number served: the 250-line aim (`> 250` for a file the test named as
 * OVER the aim, `<= 250` / `< 250` for a file it named inside it) and the 500-line redesign
 * ceiling. Those two read the census value, never the file, so a re-point changes one row here
 * instead of three assertions in two or three files.
 *
 * Keys are repo-relative to `src/` (`'features/ui/menuGroups.ts'` is `src/features/ui/menuGroups.ts`),
 * the same spelling the `grew` / `grewHere` tables in `src/i18n/messages.test.ts` already use. A
 * count is `wc -l`'s number for the file as it stands on disk: the `?raw` text minus its final
 * newline (the `lines` / `lineCount` helpers in the test files that read them).
 *
 * This file lives OUTSIDE `src/` on purpose: the raw-glob file-count sweeps of
 * `src/api/client.test.ts`, `src/i18n/locale.test.ts` and `src/i18n/messages.test.ts` read
 * `src/**`, and a new file inside `src/` would move a swept count that has nothing to do with a
 * line budget.
 */
export const EXPECTED_LINES: Record<string, number> = {
  // The flag reader, the locale table, the dictionary composer.
  'flags.ts': 75,
  'i18n/locale.ts': 280,
  'i18n/messages.ts': 283,

  // The menu: the two group files and the component that renders them.
  'features/ui/menuGroups.ts': 329,
  'features/ui/menuGroupsScreenAndSession.ts': 251,
  'components/MenuList.vue': 221,

  // The Markdown editor septet and pair. `useMarkdownEditor.ts` was the ONE pinned file that stood PAST the 500-line
  // redesign line (608 = 108 beyond it, after the comment-only shrink 796 -> 608: 340 code lines and 68 blank
  // lines, so the file cannot cross the line until its code moves). RE-TAKEN 2026-12-21 (the owner's ordered split):
  // the CODE moved. The save path went to `noteSave.ts` (163) and the panel transfer both ways to
  // `editorTransfer.ts` (217), both INSIDE the 250 aim, and the composable -- the instance, the mount, the three
  // rebuild routes, the two insert hooks, the row loader -- stands at 332: 82 OVER the aim, 168 SHORT of the redesign
  // line. 0 file of this feature stands past 500 now, and the tests that name the overshoot say so.
  // RE-TAKEN 2026-12-22 (the second split, the 250-line aim pass): the `new Vditor(...)` build, the box-width
  // observer and the three rebuild routes went to `editorBuild.ts` (217) and the two insert hooks and the refusal
  // both call to `editorInsertHooks.ts` (55), both INSIDE the 250 aim, and the composable -- the instance ref, the
  // mount, the panel bridge, the row loader, the port surface -- stands at 162: INSIDE the aim (it was 332, 82 OVER,
  // at the 2026-12-21 re-take). `vditorConfig.ts` (391) is the ONE file of this feature still OVER the aim, written
  // down rather than shaved.
  // RE-TAKEN 2026-12-22 (the third split, the 250-line aim pass, the owner-ordered design change on `vditorConfig.ts`):
  // the four bars and the one measured number that chooses the desktop one went to `editorToolbar.ts` (219), the
  // pieces every bar is built from -- the handler contract, the glyphs each declared ONCE, the three custom entries --
  // to `editorToolbarEntries.ts` (92) and the upload hooks to `editorUpload.ts` (90), all INSIDE the 250 aim, and
  // the file that keeps the container / theme mappings -- which container the instance mounts into, which theme it
  // draws under -- stands at 21: INSIDE the aim. 0 file of this feature stands over the aim now. FIVE OLDER ROWS
  // RE-TAKEN IN THE SAME ACT for the wiring the split wrote into them -- `useMarkdownEditor.ts` 162 -> 168 (the
  // siblings sentence and the dated note), `editorBuild.ts` 217 -> 218 (the re-pointed imports and the dated note),
  // `editorTransfer.ts` 199 -> 201, `noteReadOnly.ts` 103 -> 105, `useAttachments.ts` 234 -> 236 (the two prose
  // cites that name the new homes): 0 code line moved in any of them, the moves are counted at the files above.
  'features/editor/useMarkdownEditor.ts': 168,
  'features/editor/editorBuild.ts': 218,
  'features/editor/editorInsertHooks.ts': 55,
  'features/editor/noteSave.ts': 158,
  'features/editor/editorTransfer.ts': 201,
  'features/editor/vditorConfig.ts': 21,
  'features/editor/editorToolbar.ts': 219,
  'features/editor/editorToolbarEntries.ts': 92,
  'features/editor/editorUpload.ts': 90,
  'features/editor/noteReadOnly.ts': 105,
  'stores/editorStore.ts': 53,

  // Attachments: the feature file and its dialog.
  'features/attachments/useAttachments.ts': 236,
  'features/attachments/AttachmentDialog.vue': 182,

  // The browse band: the two halves of the composer, the two files the seam moved into, the view.
  'features/browse/useBrowseComposition.ts': 277,
  'features/browse/useBrowseDialogViews.ts': 279,
  'features/browse/useBrowseRowWiring.ts': 67,
  'features/browse/useBrowseChromeWiring.ts': 132,
  'features/browse/useBrowseTreeWiring.ts': 283,
  'views/BrowseView.vue': 191,

  // History: the restore opener, the two panels, the record reader, the dialog.
  'features/history/useVersionRestore.ts': 158,
  'features/history/useHistoryPanel.ts': 251,
  'features/history/useFolderHistoryPanel.ts': 264,
  'features/history/useRestoreRecord.ts': 114,
  'features/history/HistoryDialog.vue': 452,

  // The folder move: opener and dialog.
  'features/move/useMoveFolderDialog.ts': 172,
  'features/move/MoveFolderDialog.vue': 131,

  // Trash: the panel and its labels.
  'features/trash/useTrashPanel.ts': 251,
  'features/trash/trashLabels.ts': 37,

  // The assistant dictionary, SPLIT 2026-12-21 at the 250-line aim: `app.ts` stood 945 lines and became the facade,
  // ONE key list and nine per-locale row files. Pinned in `features/assistant/i18n/appRows.test.ts`.
  'features/assistant/i18n/app.ts': 112,
  'features/assistant/i18n/appKeys.ts': 109,
  'features/assistant/i18n/rows/de_DE.ts': 98,
  'features/assistant/i18n/rows/en_US.ts': 99,
  'features/assistant/i18n/rows/es_ES.ts': 98,
  'features/assistant/i18n/rows/fr_FR.ts': 99,
  'features/assistant/i18n/rows/ja_JP.ts': 98,
  'features/assistant/i18n/rows/ko_KR.ts': 98,
  'features/assistant/i18n/rows/pt_BR.ts': 98,
  'features/assistant/i18n/rows/ru_RU.ts': 98,
  'features/assistant/i18n/rows/zh_CN.ts': 98,

  // The note and node dialog openers.
  'features/note/useNoteConfirmHandlers.ts': 254,
  'features/note/useNoteRenameAndMoveDialogs.ts': 273,
  'features/node/useNewNodeDialog.ts': 168,
  'features/node/useNodeRenameAndDeleteDialogs.ts': 264,
};
