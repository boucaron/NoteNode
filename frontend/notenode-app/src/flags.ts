/**
 * P8 FEATURE FLAGS (2026-11-06, `ASK 112` ruled "(A)" on the owner's word).
 *
 * WHY THIS FILE EXISTS. `docs/MASTER_PLAN.md` line **98** promises a `P8` that is "feature-flagged, one
 * per release", and `docs/P8-PLAN.md` section 7 refuses to call the phase finished while a landed feature
 * carries a flag it inherited instead of one it was given. Measured at the opening stop: **0** hits for
 * `VITE_FEATURE`, `featureFlag` or `FEATURE_` under `src` - the only `import.meta.env` reads in this app
 * were `VITE_BACKEND_URL` (`src/api/client.ts`, `src/stores/session.ts`, `src/views/HelpPage.vue`) and
 * `VITE_LOGIN_REDIRECT_DELAY_MS` (`src/stores/session.ts`). So `P8`'s first decision was the mechanism,
 * and `ASK 112` put three shapes: **(A)** one small file reading `import.meta.env`, **(B)** env keys read
 * inline at each call site, **(C)** route-level gating. The owner chose **(A)**. **(C)** measured badly at
 * the opening and still does: `P8`'s features live inside dialogs, not routes.
 *
 * HOW A FLAG IS READ HERE, and the reason for each line.
 *  - **Bracket access.** `import.meta.env[key]` and not `import.meta.env.KEY`, because
 *    `noPropertyAccessFromIndexSignature` is on in `tsconfig.app.json`; every `import.meta.env` read in
 *    this repo already uses the bracket form (`src/stores/session.ts` line 10 is the precedent, and
 *    `src/views/HelpPage.vue` spells the reason in its own comment).
 *  - **Read at call time, not at module load.** In the shipped build `import.meta.env` is fixed by vite,
 *    but a flag that a test cannot flip is a flag nobody verifies - `./flags.test.ts` holds both states
 *    with vitest's `vi.stubEnv`, which is only possible while the read happens inside the function.
 *  - **Absent means the named default, and every default is named in `FEATURE_FLAG_DEFAULTS`.** Nothing
 *    here defaults by omission: a flag's off-by-default state is a written fact of this file, and not a
 *    side effect of an env file. `.env.example` carries the key with its comment, `.env.local` is
 *    git-ignored and belongs to the owner.
 *  - **An unread value falls back to the named default instead of throwing.** A mistyped env value is a
 *    misconfiguration; a feature flag that can take the app down is not a feature flag.
 *
 * THE TWO FLAGS THIS FILE HAS TODAY. `VITE_FEATURE_HISTORY_DIFF` gates `P8` row `R8.1` - the `Diff` control
 * and the diff pane of the history dialog - and it is switched at `R8.1`'s single entry point, the fourth
 * column that `./features/history/historyPanelColumns.ts` adds. Drop that column and no `Diff` button is
 * drawn, so nothing can open the pane and the row is off: one read, one switch, no second owner for the
 * same fact (`docs/P4-LOG.md` D-26). What is NOT behind a flag is written in that file's own record: the
 * read-only History preview of 2026-11-06 is a FIX the owner asked for, not a feature, and a fix that can
 * be switched off is a bug with a menu.
 *
 * `VITE_FEATURE_MARKDOWN_EXPORT`, added the same day at `P8` row `R8.2` half 1 (the single-note `.md`), follows the
 * same shape and nothing else: it is read ONCE, in the file that owns the entry it switches
 * (`./features/ui/menuGroupsScreenAndSession.ts`), it filters that entry out of the `Edit` group when it is OFF, and
 * `./features/export/markdownExport.ts` - the export itself - holds no flag read at all. `src/flags.test.ts` pins
 * both halves of that claim: one read where it lives, zero reads anywhere else.
 *
 * CORRECTED THE SAME DAY, ON THE OWNER'S WORD, VERBATIM: "Put the export in the Note menu". The entry this key switches
 * moved to the `Note` group of `./features/ui/menuGroups.ts` and the ONE read of it moved along - still exactly one, and
 * still in the file that draws the entry, while `menuGroupsScreenAndSession.ts` now holds none of it. The paragraph above
 * stands as the record of the stop that built the entry; this one is what holds today, and `src/flags.test.ts` re-took
 * both counts it pins.
 *
 * THE THIRD KEY, ADDED THE SAME DAY AT `R8.2`'S FRONTEND HALF (2026-11-06, the owner's naming of this stop: "one new flag
 * key `VITE_FEATURE_TREE_ZIP_EXPORT` in `src/flags.ts` plus `.env.example`"). It switches the `Node` group's `Export
 * Folder` entry and nothing else, and it is read ONCE, in `./features/ui/menuGroups.ts`, the file that draws that entry -
 * the same shape the two above follow and the same claim `src/flags.test.ts` asks from both sides. WHY A NEW KEY AND NOT
 * A SECOND USE OF `VITE_FEATURE_MARKDOWN_EXPORT`, stated because the choice was this hand's and the owner can move it:
 * `flags.test.ts` counts that key's reads FILE BY FILE and pins `menuGroups.ts` at exactly one, so a second read of it -
 * for a different entry, in the same file - would be a second feature answering one key, which is the shape `ASK 112`
 * option (B) was and the owner did not choose; and section 7 of `docs/P8-PLAN.md` counts a flag per feature, not per
 * commit. The default is ON for the measured reason the other two are ON: the half it switches is built and gated, so the
 * key exists to switch it off. What is deliberately NOT behind it is named in `./features/export/treeZipExport.ts` and in
 * `docs/P8-PLAN.md`: the attachments inside the ZIP (half 3, unrulied) and an export ceiling (unruled) - neither exists
 * to be switched.
 *
 * THE FOURTH KEY, ADDED 2026-11-09 AT `P8` LINE 899 STAGE 2 (the tags, their picker and the note-row chips, the owner's word
 * "start the job"). `VITE_FEATURE_TAGS` switches the WHOLE tag screen and nothing else: the picker row
 * `./components/TagPickerBar.vue` and the chips `./components/NotesPanel.vue` draws. It is read ONCE, in
 * `./features/tags/useTagPanel.ts`, the file both surfaces are built through - that file's `tagsScreenEnabled` is the one read,
 * and OFF renders no picker row and no chip and issues no tag request. The same shape the three keys above follow, and the same
 * claim `src/flags.test.ts` re-counts from both sides: one read where the surfaces are built, zero in the picker component,
 * zero in the notes panel, zero in `./api/endpoints/tagService.ts`, zero in `./stores/tagsStore.ts`. WHY A NEW KEY AND NOT A
 * SECOND USE OF ONE ABOVE, said because the choice was this hand's: `docs/P8-PLAN.md` section 7 counts a flag per FEATURE, and
 * tags are their own row of `MASTER_PLAN` (899) that no other key owns - reusing the ZIP key would move a folder export and a
 * tag screen with one lever. The default is ON for the measured reason the other three give: the feature is landed and gated,
 * so the key exists to switch it OFF, not to hide something unbuilt. What is deliberately NOT behind it is named in
 * `docs/P8-PLAN.md` section 47: the tag RENAME / RECOLOUR / MARK-INACTIVE addresses exist, are unit-tested, and have NO control
 * on any screen (the eight day/night colour pairs are still unrulied), so there is nothing there yet to switch.
 */

/** Every flag this application knows, and the state it ships in when its env key is absent. Adding a
 *  `P8` feature means adding its key here first - one list, so "which features are flagged" has one
 *  answer and it is not scattered across call sites (the shape `ASK 112` option (B) would have been). */
export type FeatureFlagKey =
  'VITE_FEATURE_HISTORY_DIFF' | 'VITE_FEATURE_MARKDOWN_EXPORT' | 'VITE_FEATURE_TREE_ZIP_EXPORT' | 'VITE_FEATURE_TAGS';

export const FEATURE_FLAG_DEFAULTS: Record<FeatureFlagKey, boolean> = {
  // `R8.1` is landed and in use, so its flag exists to switch it OFF (per release, per section 7's "one per
  // release"), not to hide a feature that has not been built yet. A feature not yet landed gets its own key
  // with `false` here when it is built - the default is a decision, written down, and never an accident.
  VITE_FEATURE_HISTORY_DIFF: true,
  // `R8.2` HALF 1 (2026-11-06), ON for the same measured reason as the flag above: the half that is built is landed
  // and gated, so the key exists to switch it off. What `R8.2` has NOT built is named in `docs/P8-PLAN.md` and in the
  // ledger - the backend-built ZIP (ruled "(A)") and the attachments inside it - and neither is behind this key,
  // because neither exists yet to be switched.
  VITE_FEATURE_MARKDOWN_EXPORT: true,
  // `R8.2` FRONTEND HALF (2026-11-06), ON for the same measured reason as the two above: the half that is built is landed,
  // so the key exists to switch it off. It switches the `Node` group's `Export Folder` entry ONLY - the backend ZIP it
  // reaches is `5072c00` and was gated by its own backend run, and what `R8.2` has still NOT built (half 3's attachments,
  // a ceiling) carries no key because there is nothing there yet to switch.
  VITE_FEATURE_TREE_ZIP_EXPORT: true,
  // `P8` LINE 899 STAGE 2 (2026-11-09, THE TAGS), ON for the same measured reason the three above give: the half that is built is
  // landed and gated, so the key exists to switch it off. It switches BOTH tag surfaces at once - the picker row and the
  // note-row chips - because both are built through `./features/tags/useTagPanel.ts`, which holds the ONE read of this key.
  // What it does NOT switch is named in `docs/P8-PLAN.md` section 47: the rename / recolour / mark-inactive addresses have no
  // control on any screen yet (the eight day/night colour pairs are unrulied), so there is nothing there to switch.
  VITE_FEATURE_TAGS: true,
};

/** The flag's answer: `true` = the feature is on. `env` is an argument rather than a direct
 *  `import.meta.env` read so a test can hand this function a value instead of mutating the build's env;
 *  omit it and the real `import.meta.env` is read, which is what the application does. */
export function featureEnabled(key: FeatureFlagKey, env: Record<string, unknown> = import.meta.env): boolean {
  const raw = env[key];
  if (raw === undefined || raw === '') {
    return FEATURE_FLAG_DEFAULTS[key];
  }
  if (raw === true || raw === 'true') {
    return true;
  }
  if (raw === false || raw === 'false') {
    return false;
  }
  // Not a value this flag understands (`'1'`, `'off'`, a stray word): the named default answers, and the
  // value that produced it stays visible in the console rather than being guessed at.
  console.warn(`featureEnabled: '${key}' holds '${String(raw)}', which is not true/false; using the default`);
  return FEATURE_FLAG_DEFAULTS[key];
}
