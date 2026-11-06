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
 * THE ONE FLAG THIS FILE HAS TODAY. `VITE_FEATURE_HISTORY_DIFF` gates `P8` row `R8.1` - the `Diff` control
 * and the diff pane of the history dialog - and it is switched at `R8.1`'s single entry point, the fourth
 * column that `./features/history/historyPanelColumns.ts` adds. Drop that column and no `Diff` button is
 * drawn, so nothing can open the pane and the row is off: one read, one switch, no second owner for the
 * same fact (`docs/P4-LOG.md` D-26). What is NOT behind a flag is written in that file's own record: the
 * read-only History preview of 2026-11-06 is a FIX the owner asked for, not a feature, and a fix that can
 * be switched off is a bug with a menu.
 */

/** Every flag this application knows, and the state it ships in when its env key is absent. Adding a
 *  `P8` feature means adding its key here first - one list, so "which features are flagged" has one
 *  answer and it is not scattered across call sites (the shape `ASK 112` option (B) would have been). */
export type FeatureFlagKey = 'VITE_FEATURE_HISTORY_DIFF';

export const FEATURE_FLAG_DEFAULTS: Record<FeatureFlagKey, boolean> = {
  // `R8.1` is landed and in use, so its flag exists to switch it OFF (per release, per section 7's "one per
  // release"), not to hide a feature that has not been built yet. A feature not yet landed gets its own key
  // with `false` here when it is built - the default is a decision, written down, and never an accident.
  VITE_FEATURE_HISTORY_DIFF: true,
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
