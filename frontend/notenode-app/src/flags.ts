/**
 * P8 FEATURE FLAGS (`ASK 112` ruled "(A)"): one small file reading `import.meta.env`, one env key per feature.
 * `docs/MASTER_PLAN.md` line 98 promises a `P8` that is "feature-flagged, one per release", and `docs/P8-PLAN.md`
 * section 7 refuses to call the phase finished while a landed feature carries a flag it inherited rather than one it
 * was given. `ASK 112` put three shapes - (A) this file, (B) env keys read inline at each call site, (C) route-level
 * gating - and the owner chose (A); (C) measured badly at the opening and still does, because `P8`'s features live
 * inside dialogs, not routes. Before this file the app had no flag mechanism at all: its only `import.meta.env` reads
 * were `VITE_BACKEND_URL` (`src/api/client.ts`) and `VITE_LOGIN_REDIRECT_DELAY_MS` (`src/stores/session.ts`).
 *
 * HOW A FLAG IS READ HERE, and the reason for each line.
 *  - **Bracket access** (`import.meta.env[key]`, not `import.meta.env.KEY`): `noPropertyAccessFromIndexSignature` is
 *    on in `tsconfig.app.json`; precedent for the form - `src/stores/session.ts`, `src/views/HelpPage.vue`'s comment.
 *  - **Read at call time, not at module load.** In the shipped build `import.meta.env` is fixed by vite, but a flag
 *    a test cannot flip is a flag nobody verifies: `./flags.test.ts` holds both states with vitest's `vi.stubEnv`,
 *    which is only possible while the read happens inside the function.
 *  - **Absent means the named default, and every default is named in `FEATURE_FLAG_DEFAULTS`.** Nothing here defaults
 *    by omission: an off-by-default state is a written fact of this file, not a side effect of an env file.
 *    `.env.example` carries the key with its comment; `.env.local` is git-ignored and belongs to the owner.
 *  - **An unreadable value falls back to the named default instead of throwing.** A mistyped env value is a
 *    misconfiguration; a feature flag that can take the app down is not a feature flag.
 *
 * WHERE EACH KEY IS READ, and WHY ONE KEY PER FEATURE. Every key is read ONCE, in the file that owns the entry or the
 * surface it switches, and `src/flags.test.ts` counts the reads FILE BY FILE and pins the zeros everywhere else. A
 * feature never answers a second feature's key: that test holds each reader file at exactly one read of each key, so
 * reusing another feature's key (shape option (B)) cannot creep in and section 7's "a flag per feature, not per
 * commit" stays checkable. Adding a key here adds no mechanism, no new function and no new read path.
 *
 * THE FOUR KEYS: what each switches, where its one read lives, and what is deliberately NOT behind it.
 *  - `VITE_FEATURE_HISTORY_DIFF` gates `P8` row `R8.1` - the `Diff` control and the diff pane of the history dialog -
 *    at `R8.1`'s single entry point, the fourth column that `./features/history/historyPanelColumns.ts` adds: drop
 *    that column, no `Diff` button is drawn, nothing can open the pane. One read, one switch, no second owner for the
 *    same fact (D-26). The read-only History preview is NOT behind a flag, written in that file's own record: it is a
 *    FIX the owner asked for, not a feature, and a fix that can be switched off is a bug with a menu.
 *  - `VITE_FEATURE_MARKDOWN_EXPORT`, `R8.2` half 1 (the single-note `.md`): read ONCE in
 *    `./features/ui/menuGroups.ts`, which on OFF filters the entry out of the `Note` group it sits in on the owner's
 *    ruling "Put the export in the Note menu". `./features/export/markdownExport.ts` - the export itself - holds no
 *    read, and neither does the file the entry left (`./features/ui/menuGroupsScreenAndSession.ts`).
 *  - `VITE_FEATURE_TREE_ZIP_EXPORT`, `R8.2`'s frontend half: the `Node` group's `Export Folder` entry and nothing
 *    else, read ONCE in that same menu file. WHY ITS OWN KEY AND NOT A SECOND USE OF THE MARKDOWN ONE: two entries
 *    answering one key in one file is the shape `ASK 112` option (B) was, and the per-file count above is what
 *    forbids it. NOT behind it, as `./features/export/treeZipExport.ts` and `docs/P8-PLAN.md` name it: the
 *    attachments inside the ZIP (half 3, unrulied) and an export ceiling (unruled) - neither exists to be switched.
 *  - `VITE_FEATURE_TAGS`, `P8` line 899 stage 2 (the tags, their picker and the note-row chips): the WHOLE tag screen
 *    and nothing else - the picker row `./components/TagPickerBar.vue` and the chips `./components/NotesPanel.vue`
 *    draws - read ONCE in `./features/tags/useTagPanel.ts`, the file both surfaces are built through: its
 *    `tagsScreenEnabled` is the one read, and OFF renders no picker row, no chip and no tag request (`flags.test.ts`
 *    counts the zeros in both components, in `./api/endpoints/tagService.ts` and in `./stores/tagsStore.ts`). WHY ITS
 *    OWN KEY: tags are their own row of `MASTER_PLAN` (899) that no other key owns, and reusing the ZIP key would
 *    move a folder export and a tag screen with one lever. NOT behind it (`docs/P8-PLAN.md` section 47): the tag
 *    RENAME / RECOLOUR / MARK-INACTIVE addresses exist, are unit-tested, and have NO control on any screen (the
 *    eight day/night colour pairs are still unrulied), so there is nothing there yet to switch.
 */

/** Every flag this application knows, and the state it ships in when its env key is absent. Adding a `P8` feature
 *  means adding its key here first - one list, so "which features are flagged" has one answer and it is not scattered
 *  across call sites (the shape `ASK 112` option (B) would have been). What each key switches is in the header. */
export type FeatureFlagKey =
  'VITE_FEATURE_HISTORY_DIFF' | 'VITE_FEATURE_MARKDOWN_EXPORT' | 'VITE_FEATURE_TREE_ZIP_EXPORT' | 'VITE_FEATURE_TAGS';

export const FEATURE_FLAG_DEFAULTS: Record<FeatureFlagKey, boolean> = {
  // All four ship ON for one measured reason: the feature each key switches is landed and gated, so the key exists to
  // switch it OFF (per release, per section 7's "one per release") and not to hide something unbuilt. A feature not
  // yet landed gets its own key with `false` when it is built - a default is a decision written down, never an
  // accident. What carries no key, because none of it exists to be switched: `R8.2`'s backend-built ZIP and the
  // attachments inside it (half 3), an export ceiling, and the tag rename / recolour / mark-inactive addresses.
  VITE_FEATURE_HISTORY_DIFF: true,
  VITE_FEATURE_MARKDOWN_EXPORT: true,
  VITE_FEATURE_TREE_ZIP_EXPORT: true,
  VITE_FEATURE_TAGS: true,
};

/** The flag's answer: `true` = the feature is on. `env` is an argument rather than a direct `import.meta.env` read so
 *  a test can hand this function a value instead of mutating the build's env; omit it and the real `import.meta.env`
 *  is read, which is what the application does. */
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
  // Not a value this flag understands (`'1'`, `'off'`, a stray word): the named default answers, and the value that
  // produced it stays visible in the console rather than being guessed at.
  console.warn(`featureEnabled: '${key}' holds '${String(raw)}', which is not true/false; using the default`);
  return FEATURE_FLAG_DEFAULTS[key];
}
