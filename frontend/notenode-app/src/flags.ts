/**
 * P8 feature flags (`ASK 112` ruled "(A)" 2026-11-06): one small file reading `import.meta.env`, one env key per
 * feature. `docs/MASTER_PLAN.md:98` promises `P8` "feature-flagged, one per release" and `docs/P8-PLAN.md` section 7
 * refuses to call the phase finished while a feature carries an inherited flag; (C) route-level gating measured badly
 * because `P8`'s features live in dialogs, not routes. Before this file the app had no flag mechanism: its only
 * `import.meta.env` reads were `VITE_BACKEND_URL` and `VITE_LOGIN_REDIRECT_DELAY_MS`.
 *
 * How a flag is read here, and the non-obvious why:
 *  - **Bracket access** (`env[key]`): `noPropertyAccessFromIndexSignature` is on in `tsconfig.app.json`.
 *  - **Read at call time, not at module load:** `./flags.test.ts` flips both states with `vi.stubEnv`, which only
 *    works while the read happens inside the function.
 *  - **Absent means the named default,** every default named in `FEATURE_FLAG_DEFAULTS`: an off-by-default state is
 *    a written fact of this file, not a side effect of an env file.
 *  - **An unreadable value falls back to the named default instead of throwing:** a mistyped env value is a
 *    misconfiguration; a feature flag that can take the app down is not a feature flag.
 *
 * Every key is read ONCE, in the file that owns the entry or surface it switches; `src/flags.test.ts` counts the
 * reads FILE BY FILE and pins the zeros everywhere else, so a feature can never answer a second feature's key - the
 * shape `ASK 112` option (B) was. Adding a key here adds no mechanism, no function, no read path.
 *
 * THE FOUR KEYS - what each switches, where its one read lives, what is deliberately NOT behind it:
 *  - `VITE_FEATURE_HISTORY_DIFF` (`P8` `R8.1`): the `Diff` control and diff pane, gated at `R8.1`'s single entry
 *    point - the fourth column `./features/history/historyPanelColumns.ts` adds. The read-only History preview is
 *    NOT behind a flag: it is a FIX the owner asked for, not a feature.
 *  - `VITE_FEATURE_MARKDOWN_EXPORT` (`R8.2` half 1): the single-note `.md` entry, read ONCE in
 *    `./features/ui/menuGroups.ts` (owner's word "Put the export in the Note menu").
 *    `./features/export/markdownExport.ts` holds no read.
 *  - `VITE_FEATURE_TREE_ZIP_EXPORT` (`R8.2`'s frontend half): the `Node` group's `Export Folder` entry, read ONCE
 *    in that same menu file. WHY ITS OWN KEY: two entries answering one key in one file is shape (B), which the
 *    per-file count forbids. NOT behind it (`./features/export/treeZipExport.ts`, `docs/P8-PLAN.md`): the ZIP's
 *    attachments (half 3, unrulied) and an export ceiling (unruled).
 *  - `VITE_FEATURE_TAGS` (`P8` line 899 stage 2, 2026-11-09): the WHOLE tag screen - the picker row
 *    `./components/TagPickerBar.vue` and the chips `./components/NotesPanel.vue` draws - read ONCE in
 *    `./features/tags/useTagPanel.ts` (`tagsScreenEnabled`), the file both surfaces are built through; OFF renders
 *    no picker row, no chip, no tag request. WHY ITS OWN KEY: tags are their own `MASTER_PLAN` row (899). NOT
 *    behind it (`docs/P8-PLAN.md` section 47): the rename / recolour / mark-inactive addresses exist and are
 *    unit-tested but have no control on any screen, so there is nothing yet to switch.
 */

/** Every flag this application knows, and the state it ships in when its env key is absent. Adding a `P8` feature
 *  means adding its key here first - one list, so "which features are flagged" has one answer. */
export type FeatureFlagKey =
  'VITE_FEATURE_HISTORY_DIFF' | 'VITE_FEATURE_MARKDOWN_EXPORT' | 'VITE_FEATURE_TREE_ZIP_EXPORT' | 'VITE_FEATURE_TAGS';

export const FEATURE_FLAG_DEFAULTS: Record<FeatureFlagKey, boolean> = {
  // All four ship ON for one measured reason: the feature each key switches is landed and gated, so the key exists
  // to switch it OFF (per release, `docs/P8-PLAN.md` section 7) and not to hide something unbuilt. A feature not
  // yet landed gets its own key with `false` when it is built - a default is a decision written down. What carries
  // no key, because none of it exists to be switched: `R8.2`'s backend-built ZIP and its attachments, an export
  // ceiling, and the tag rename / recolour / mark-inactive addresses.
  VITE_FEATURE_HISTORY_DIFF: true,
  VITE_FEATURE_MARKDOWN_EXPORT: true,
  VITE_FEATURE_TREE_ZIP_EXPORT: true,
  VITE_FEATURE_TAGS: true,
};

/** The flag's answer: `true` = the feature is on. `env` is an argument rather than a direct `import.meta.env` read
 *  so a test can hand this function a value; omit it and the real `import.meta.env` is read, which is what the
 *  application does. */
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
  // Not a value this flag understands (`'1'`, `'off'`, a stray word): the named default answers, and the offending
  // value stays visible in the console rather than being guessed at.
  console.warn(`featureEnabled: '${key}' holds '${String(raw)}', which is not true/false; using the default`);
  return FEATURE_FLAG_DEFAULTS[key];
}
