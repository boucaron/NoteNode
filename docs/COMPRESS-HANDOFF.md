# Comment compression pass — handoff (untracked working file, 22 Dec)

Commit-only mode. Do not commit this file. Do not touch `docs/baseline/`. No delegating from a worker; one worker per file, strictly sequential.

## Done (committed)

- `6cc4995` compress test comments (46 test files) + assistant i18n split (`app.ts` facade, `appKeys.ts`, nine `rows/<locale>.ts`, `appRows.test.ts`, census rows). 43 sequential workers, one test file each.
- `7734a31` compress source comments (12 files): `noteService.ts`, `TagManageDialog.vue`, `vditorConfig.ts`, `useHistoryPreview.ts`, `useNodeRenameAndDeleteDialogs.ts`, `MoveNoteDialog.vue`, `useTagPanel.ts`, `menuGroups.ts`, `menuTestFixtures.ts`, `useMenu.ts`, `locale.ts`, `test/census.ts`.
- Earlier absorbed source files (in `6cc4995` lineage): `useBrowseComposition.ts`, `useSendToEditor.ts`, `useNoteConfirmHandlers.ts`, `useMoveFolderDialog.ts`, `notesStore.ts`, `NotesPanel.vue`, `menuTestFixtures.ts`, `useHistoryPreview.ts`.
- Test-file pass totals (working-copy measurement at the time): 46 files, ~30.4k -> ~28.1k lines, comment chars -94k (~25%).

All committed states verified green: suite 79 files / 1,482 tests, `vue-tsc -b --force`, `eslint .`, `prettier --check .`, `scripts/gate.sh census` (211 + 79 + 11 = 301).

## Remaining queue (source files, measured comment chars, big first)

Regenerate anytime with a comment-char scan of `src/**/*.{ts,vue}` excluding `*.test.ts`/`*.d.ts`, threshold > 4,000 chars (crude line-based scan suffices for ordering; see `git log` to skip already-compressed files). Current scan (72 files):

```
917 40032 src/features/navigation/useLayoutPanels.ts
309 19151 src/i18n/messages.ts
218 11624 src/features/editor/editorTransfer.ts   (recon done: readers = useMarkdownEditor/transferStore/transferStoreReverse/client/messages tests; comment-visible needles: msg(' 2, refuseInsert 1 (comment-carried, keep exactly 1), Notify.create( 2, watch( 1, sendToAssistant( 1, () => transferStore.pendingEditorText, 1, readOnlyNote. 1; census row 217)
224 11238 src/features/note/useNoteNewAndDeleteDialogs.ts
465 10746 src/components/NotesPanel.vue            (re-check: may already be compressed, was committed once)
309 10145 src/features/browse/useBrowseComposition.ts
242 10033 src/features/assistant/components/Composer.vue
166  9847 src/features/assistant/composables/useSendToEditor.ts
255  9708 src/features/note/useNoteConfirmHandlers.ts
202  9597 src/features/move/useMoveFolderDialog.ts
252  9591 src/features/history/useHistoryPanel.ts
208  9417 src/api/revisionAdoption.ts
310  9253 src/features/search/useSearch.ts
339  9230 src/features/editor/useMarkdownEditor.ts
293  9057 src/features/browse/useBrowseTreeWiring.ts
150  9022 src/features/export/markdownExport.ts
201  9021 src/stores/notesStore.ts
260  8994 src/features/ui/menuGroupsScreenAndSession.ts
323  8936 src/features/browse/useBrowseDialogViews.ts
166  8832 src/features/trash/clearedSelection.ts
244  8804 src/i18n/messages/tagsWords.ts
292  8773 src/features/note/useNoteRenameAndMoveDialogs.ts
239  8632 src/components/SearchBar.vue
248  8631 src/stores/treeStore.ts
198  8577 src/features/node/useNewNodeDialog.ts
276  8576 src/features/history/useFolderHistoryPanel.ts
189  8448 src/features/browse/browseDialogModels.ts
455  8337 src/components/DesktopLayout.vue
254  8237 src/stores/tagsStore.ts
124  8223 src/features/history/historyPanelColumns.ts
318  8160 src/components/TagPickerBar.vue
289  8143 src/stores/assistantRequestStore.ts
258  8020 src/stores/assistantSessionStore.ts
453  7981 src/features/history/HistoryDialog.vue
182  7976 src/stores/transferStore.ts
167  7971 src/api/endpoints/nodeService.ts
111  7833 src/features/browse/browseChromeModel.ts
198  7657 src/features/browse/useBrowseModel.ts
240  7579 src/features/attachments/useAttachments.ts
162  7568 src/api/endpoints/tagService.ts
254  7376 src/features/trash/useTrashPanel.ts
242  7265 src/features/tree/treeOps.ts
218  7209 src/features/assistant/components/VEditor.vue
159  6927 src/features/navigation/useShortcuts.ts
131  6915 src/features/trash/useReReadAfterMarking.ts
134  6762 src/features/history/useHistoryTableRoutes.ts
 91  6496 src/flags.ts
 86  6413 src/features/history/historyActiveWords.ts
110  6084 src/features/export/treeZipExport.ts
214  6056 src/features/assistant/llm.ts
164  6053 src/features/history/useVersionRestore.ts
179  6024 src/components/BrowseChrome.vue
 93  6022 src/features/browse/useBrowseRowWiring.ts
103  5728 src/components/RestoreRefusalDialog.vue
123  5722 src/features/note/useNoteRowSelection.ts
240  5714 src/features/assistant/components/MenuBar.vue
101  5592 src/features/note/useNoteDialogs.ts
162  5413 src/features/assistant/composables/useSend.ts
113  5385 src/features/editor/noteReadOnly.ts
 94  5363 src/stores/trashStore.ts
191  5174 src/i18n/messages/menuViewLanguageAdded.ts
 74  4907 src/features/tags/tagColourPairs.ts
143  4851 src/features/browse/useBrowseChromeWiring.ts
118  4771 src/stores/legacyStorageMigration.ts
 81  4768 src/features/assistant/darkMode.ts
 86  4755 src/features/node/useNodeDialogs.ts
229  4707 src/features/history/historyDiff.ts
121  4705 src/features/history/useHistory.ts
110  4647 src/api/permissionRefusal.ts
132  4594 src/i18n/messages/treeHomeBrowseSearch.ts
163  4582 src/features/history/useHistoryDiff.ts
124  4553 src/features/history/useRestoreRecord.ts
239  4484 src/features/assistant/components/ChatList.vue
 71  4379 src/features/changeAttribution/changeLabels.ts
155  4298 src/features/assistant/components/Header.vue
 76  4239 src/api/client.ts
112  4226 src/features/assistant/ui/menuGroups.ts
164  4163 src/features/editor/noteSave.ts
118  4072 src/router/index.ts
189  4053 src/features/history/FolderHistoryPane.vue
```

## Worker rules (proven in this repo)

1. One file per worker, sequential. Worker reads the file fully first.
2. Before editing: grep `src/**/*.test.ts` + `test/*.ts` for `?raw` readers of the file and every needle they count; keep every pinned count/needle byte-intact; never let a rewritten comment spell a counted needle string.
3. Keep self-definition lines exact; keep pinned values + short dated cites + non-obvious whys; cut chronicle, restatements, `VERBATIM` preambles, session numbers, commit hashes.
4. If `test/census.ts` has a row for the file, update that row in the same change; test-file census-follow edits are part of the same worker job.
5. After editing: the reading test files, then dangling-phrase grep (removed distinctive phrases across `src`/`test`; a phrase quoted by `docs/RULING-LEDGER-2026-11-06.md` must be restored in code, never rewrite the ledger), then FULL suite + typecheck + lint + format:check.
6. Prove comment-only with a TS-scanner comment-stripped code diff.
7. Never touch `docs/baseline/`. Commit separately after verification; stage explicit paths only (never `git add -A`). NOTE: another session commits in this repo concurrently — re-check `git status`/`HEAD` right before each commit; if a commit's objects vanish under a concurrent rebase, diagnose before re-committing.
