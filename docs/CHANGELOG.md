# CHANGELOG

One entry per versioned tag. The dates, the commits they sit on and the commit
counts were measured with git at 2026-11-06, not copied from prose. The facts
under each entry come from that tag's own annotation and from the phase plans
and the ruling ledger this repository keeps. Six earlier tags carry no version
and are listed at the foot of this file instead.

The rule that comes with this file existing: an entry is written at each
sign-off tag. A changelog nobody updates is a changelog that goes stale.

## v0.1.0-baseline -- 2026-10-17 -- `89560d5` (+333 commits)

- Its own annotation: "P0 baseline snapshot (pre-hygiene)".

## v0.1.1 -- 2026-10-17 -- `933ecb5` (+11)

- P0 closed: repository hygiene and the safety net -- clean `git status`,
  secret audit clean, `./mvnw compile` green.
- Still open at the tag: the smoke baseline, because the stack was not running
  (gotchas G3 / G4).

## v0.2.0-backend4 -- 2026-10-17 -- `80769d0` (+25)

- Left open on purpose at this tag: OWASP gate 1 (no `NVD_API_KEY`, substituted
  by `scripts/osv-scan.py`) and the itemised 22-step
  `docs/baseline/smoke-ui.md` walk (gate 4 accepted as a quick basic pass).
- The P1.1 dependency patch round (tomcat 11.0.27, jackson 3.1.7 / 2.21.7,
  bcprov-jdk18on 1.86) deliberately lands AFTER this tag.

## v0.2.1 -- 2026-10-17 -- `1d8cecb` (+36)

- Frontend-only and behaviour-preserving Quasar cleanup: 14 commits on
  `p3/quasar-cleanup`, the whole merge 31 files `+1102 / -350`, `frontend/**`
  alone 16 files `+504 / -344`.
- Proven untouched by a path-limited diff: backend, SQL, scripts,
  `package.json`, `package-lock.json`.

## v0.3.0-frontend-split -- 2026-10-22 -- `bb0e4c3` (+119)

- `BrowseView.vue` collapsed from 953 lines to 173: the "<= 200" gate met with
  27 lines of headroom.
- `Browse.vue` split into feature composables and modules. Exactly two non-test
  files stayed over 250 and were accepted by name (`useSearch.ts` 321,
  `useLayoutPanels.ts` 266, decision D20).

## v0.3.1-typescript7-strict -- 2026-10-22 -- `81c5abb` (+32)

- The `--no-ff` merge of `p4.9/typescript7-strict` into `master`. The numbers
  behind this tag were re-taken before tagging (`logs/g2h_w4_tag_pre.txt`)
  rather than carried over.

## v0.3.2-item26-move -- 2026-10-31 -- `11429a1` (+194)

- `PATCH /notenodes/{id}/move/{newParentId}` live, with its four backend
  refusals asked in the ruled order: both marked sides, the ROOT, the loop walk,
  then the nothing-written 204.
- The loop guard's join was measured wrong and fixed (`n.id = g.parent_id`).
- `NetworkErrorDialog.vue` now chooses the "Refused" framing from the answer it
  actually receives.

## v0.3.3-item26-renameclearing -- 2026-10-31 -- `8f49e8f` (+3)

- Three commits after `v0.3.2`: the two stop notes of that day, the rename
  repair, and `docs/P5-PLAN.md` re-typed for the twenty-sixth time. Tagged on
  the owner's word "(b)". No existing tag was moved.

## v0.3.4-item26-createdate-equals -- 2026-11-01 -- `b2a2609` (+5)

- Measured at the tag: backend 394 tests / 0 failures / BUILD SUCCESS, taken
  twice including once against the restarted backend; frontend 48 files /
  908 tests with five exits 0; dist build hash `e27e9831d28d680b0c39b522b80ed8ff72832db4792411af0a5cdf07df10a01d`
  with 7 assets verified 7 of 7.
- Closed under it: item 26, asks 23 / 24 / 3, the equals risk (fixed and
  pinned), the two create dialogs, the refusal probe pair.
- Named open under it, not implied: `active` declared `nullable = false` on both
  entities while the live columns answer `is_nullable YES`, and 9 of 16 note
  rows carrying no who-and-when stamp at all.

## v0.3.5-p5-signoff -- 2026-11-01 -- `3f0ce20` (+14)

- P5 signed off. The error-shape series live on the wire: SQLState 23502 /
  23503 / 23505 refused 400 / 400 / 409, `ConcurrencyFailureException` 409, and
  a malformed identifier refused 400 with "Invalid UUID format: ..." at every
  address of this server -- including two that had answered 500 in the
  framework's own body until commit `da2eb56` proved them 400 live.
- Suite at the signature: backend 409 tests / 0 failures / 0 skipped; frontend
  48 files / 908 tests, five exits 0.

## v0.4.0-p5.1-signoff -- 2026-11-02 -- `4a42eb0` (+60)

- P5.1 signed off: an owner on every note, every folder and every stored file.
  `CallerLogin`, guard sites 14 -> 15 -> 16, and `owner_id NOT NULL` on `note`,
  `notenode` and `notenode_attachments` applied by the owner's hand (`p5_23`,
  `p5_24`), re-read at the sign-off as 25 notes and 11 folders, all owned.
- Handed to the next phase rather than closed: the fifteen browser entries and
  their two leftovers (`MinioService.fileExists` still uncalled,
  `useMarkdownEditor.ts` still 314 lines).

## v0.4.1-p5.2-signoff -- 2026-11-03 -- `fbeeb81` (+38)

- All six P5.2 rows closed on the owner's word. The four browser readings (A, B,
  C, D) were taken in the owner's own tab, and the owner typed both logins.

## v0.5.0-p6-signoff -- 2026-11-04 -- `5f77ea2` (+16)

- P6 signed off on gate record `logs/gate/20261104-201757`, seven exits 0:
  backend 545 tests offline (`-o`, no clean), frontend 50 test files /
  1,004 tests, build 360 modules in 1.36 s, census 106 + 50 + 9 = 165, dist 7
  files with `sha256sum -c` 7 of 7 OK.

## v0.6.0-p7-signoff -- 2026-11-05 -- `a6f7ed4` (+45)

- P7 signed off ("Ok sign-off, external CDN is more tricky to do"); its record
  is `docs/P7-PLAN.md` section 39.
- Row 1 closed: `scripts/sync-vditor-assets.sh` (version-locked, refuses a pin
  mismatch) copies `node_modules/vditor/dist` into the git-ignored
  `public/vditor/dist`, and `cdn: '/vditor'` points the editor at it. Measured at
  the tag: 531 files / 22,987,613 B on each side.

## Since v0.6.0-p7-signoff -- 2026-11-05 to 2026-11-06 -- 16 commits, HEAD `a531243` when this file was written

- `L1` and `L2` closed on the owner's words with their coverage receipts: the
  backend suite went 585 -> 621 -> 683 tests, measured at lines 1,721 / 1,726
  = 99.7 % and branches 580 / 584 = 99.3 %, 67 of 69 classes fully covered.
- `L3` closed: `springdoc-openapi` 3.2.0 in the pom, the schema committed as
  `docs/api/openapi.json` and the generated types as
  `frontend/notenode-app/src/api/generated/api-types.ts` (1,381 lines) kept as a
  reviewable reference BESIDE the nine hand-written mirrors -- nothing was
  re-pointed and the authoritative-shape question was never ruled.
- `L6` closed as it was ruled "(a)": named, nothing cut.
- The dependency stretch: `npm outdated` named nine pins behind, all minor;
  upgrading them put `sass-embedded 1.108.0` in the tree and `frontend:build`
  went red for a reason measured to be inside `sass-embedded` itself (its win32
  package shipped no `sass.snapshot`, so vite was handed the pure-JS dart-sass
  CLI in `--embedded` mode). That one pin went back to 1.105.2 at `ASK 103` and
  the other eight stayed: axios 1.21.0, eslint 10.14.0, eslint-plugin-vue
  10.12.0, quasar 2.35.2, vite 8.3.6, vitest 5.1.0, vue 3.5.45, vue-tsc 3.3.14.
  `L7` did not move: `minimatch` still 10.2.6 inside the band 7.0.0 - 11.0.0,
  11 moderate findings parked named.
- `L13` closed: the twelve `docs/baseline/` pair files and
  `frontend/notenode-app/pi_count.py` committed at `97e1184`; `.pi/` stays
  untracked by the owner's standing ruling.

## Since this file was last written -- 2026-11-06 to 2026-11-07

- `P8` opened on the owner's word "(a), close the ask" (**`ASK 111`**), and the
  plan carrying it is `docs/P8-PLAN.md`. Two `MASTER_PLAN` rows have since been
  closed by his word: **901** ("close 901, done") and **898** ("Ok working
  fine, you can close this item"). `MASTER_PLAN`'s committed table was not
  edited; both closures live as NEW sections (15 and 16) of `docs/P8-PLAN.md`.
- The feature-flag mechanism was ruled **`ASK 112` "(a)"** and landed at
  `4c3a4bb`: `src/flags.ts` (**68** lines at landing, **104** re-read today)
  plus `src/flags.test.ts`, one read per feature -- re-read today at
  `historyPanelColumns.ts:110`, `menuGroups.ts:283` and `menuGroups.ts:402`,
  and nowhere outside tests.
- `R8.1` (line **901**, the history `Diff` view): `historyDiff.ts` 228 +
  `HistoryDiffPane.vue` 95 + `useHistoryDiff.ts` 148, key
  `VITE_FEATURE_HISTORY_DIFF`; plus the read-only History preview fix at
  `b1a1fd3` -- `pre.vditor-reset` inside `#vditorHistory` back to opacity 1 and
  cursor auto, measured on the node that had answered 0.3 and not-allowed
  (846 x 2,738 px).
- `R8.2` (line **898**, the markdown export) landed in its halves -- `b925619`
  (one note -> one `.md` from the menu), `cbbee8b` (that entry moved LAST in
  the `Note` group), `5072c00` (a folder's subtree streams out as one ZIP),
  `709bdec` (the download link, the `Export Folder` entry,
  `VITE_FEATURE_TREE_ZIP_EXPORT`, two named refusals) and `53a7d44` (the
  attachments go inside the ZIP, and a manifest names what was written) -- and
  was corrected at `29ee733` on the owner's "Ok fix the issues you found: first
  focus on the manifest, then on the attachments": the manifest now reads
  `attachment entries planned:` / `attachment bytes planned:` and closes with a
  three-line block saying what it is, and a note's OWN code (a fenced block or
  an inline backtick span) is neither rewritten nor counted. Tree today:
  `markdownExport.ts` 141, `treeZipExport.ts` 150, `NoteExportService` 352,
  `NoteExportNaming` 170, `NoteExportAttachments` 585 (over the 250 aim -- `L6`
  ruled "(a)": named, not cut) and `NoteExportController` 153.
- The export was then read live in the owner's tab (read-only door, every run
  ended `session.end`): 8 folders, 16 note entries, 7 attachment entries,
  **66,352,623 bytes planned**, 0 referenced-but-not-written; `NoteNode
  Documentation.zip` **65,429,536 B**, `unzip -t` clean; the manifest sits after
  every folder and note entry and before the attachments; refusal 1 was seen on
  screen ("No folder is picked in the tree - nothing was exported."), refusal 2
  could not be read because marking a folder deleted is a write. **No ceiling
  was ruled and none is written** -- the planned byte sum is data in the
  manifest, not a limit.
- Re-read at this stop (`G40`, nothing inherited): backend **760** tests over
  **61** test classes, 0 failures / 0 errors / 0 skipped, gate
  `logs/gate/20261107-095034` GREEN; JaCoCo (a verify WITH tests) lines
  **2,107 / 2,112** and branches **733 / 738** over 80 analyzed classes,
  **73** of them with nothing missed. Frontend **55** test files / **1,078**
  tests from `logs/gate/20261106-222420`. **67** gate records stand, newest
  `20261107-095034`.
- NOT in this stretch, named so it is not mistaken for done: 898's own import
  half (never ruled, asked or written), **902** i18n (cannot start without a
  named `vue-i18n` fetch) and **899** tags (needs the owner's `setup/sql`
  typing), 903 / 904 / 905 deferred, line 900 ditched, no `P8` landing block,
  no sign-off, no tag (**20** stand, **0** remotes).

## The six unversioned tags, named rather than described

`BasicFrontEnd` (2024-12-18), `BasicFrontEndWithBackend` (2024-12-23),
`AddedNoteMenu` (2024-12-27), `AddedDBHistoryNoteNode` (2024-12-28),
`AddedKeycloakWithURLRedirection` (2025-01-25), `PrimeVueLast` (2026-01-10) --
commit tags from before the versioned history began, kept as they are.
