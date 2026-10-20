import pluginVue from 'eslint-plugin-vue';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting';

// P2.6 lint gate. Base = the create-vue default stack:
//   eslint-plugin-vue flat/essential (error prevention only, no styling opinions)
//   + typescript-eslint recommended, adapted so .vue <script lang="ts"> blocks are linted
//   + skipFormatting, because formatting belongs to Prettier (npm run format / format:check)
//
// Every rule below is an override WITH a reason. Do not add silent overrides, and re-check
// this list at P4 (the Browse.vue split) - several entries exist only because of code that
// P4/P5 is scheduled to rewrite.
export default defineConfigWithVueTs(
  {
    name: 'notenode-app/ignores',
    ignores: ['dist/**', 'node_modules/**', '*.d.ts'],
  },

  pluginVue.configs['flat/essential'],

  vueTsConfigs.recommended,

  skipFormatting,

  {
    name: 'notenode-app/project-overrides',
    rules: {
      // Home / Login / Browse / Footer are route- and layout-level names chosen by the
      // router, not reusable components. Renaming them (and their files + imports) is not
      // on the plan, and "HomePage/LoginPage" buys nothing here.
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': 'off',

      // `any` debt: CLOSED, so this rule is now an ERROR (decision D9: the PR that owns the code clears its own
      // `any`, and the last one flips the rule). The trail is in docs/P4-LOG.md §1's gate column: 28 warnings at
      // P2.6 -> 22 (P4.3) -> 3 (P4.4) -> 1 (P4.5) -> 0 (P4.7). What survived until the end was one
      // `catch (error: any)` in the attachment dialog's load: it moved to
      // src/features/attachments/useAttachments.ts in this commit with the annotation dropped (the handler never
      // reads a member off `error`, and `useUnknownInCatchVariables` is already on through `strict: true`).
      //
      // The per-file breakdown this comment used to carry ("Browse.vue x13, treeService.ts x3,
      // models/SuggestionItem.ts x2, SearchBar.vue props x2") was a P2.6-era measurement and one number in it was
      // wrong: measured on the `v0.2.1` tree, `SearchBar.vue` carries THREE explicit `any` sites -
      // `PropType<any[]>`, `PropType<(item: any) => string>` and `(item: any)` - because a grep for the literal
      // `: any` misses the `PropType<any[]>` spelling (gotcha G36's family: a count is only as honest as the
      // pattern that produced it). Stated here so the number a future reader finds in git matches the code.
      //
      // What is NOT covered by `error` here: the extra strictness `strict` does not switch on
      // (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`) - that is
      // Stage 8 / P4.9, on its own branch, after P4 is merged.
      '@typescript-eslint/no-explicit-any': 'error',

      // D27 (P4.collapse-2c, 2026-10-20): `vue/no-mutating-props` kept as an ERROR, with the rule's own
      // `shallowOnly: true` option. Why it came up: the first D25 component (`src/components/BrowseChrome.vue`) is
      // fed ONE `reactive` model prop (D26 option 1) and its template writes `model.x` in three places - the `lt-md`
      // drawer toggle and the two `v-model`s (the `q-drawer` and `SearchBar`). Those are assignments to PROPERTIES of
      // a reactive view the parent built, not reassignments of the prop: Vue unwraps each one onto the ref
      // `useLayoutPanels` / `useSearch` declared, which is the mechanism pinned in
      // src/features/browse/useBrowseModel.test.ts sec 5 (identity, write-through, `toRaw`), so the one-owner rule
      // this rule exists to protect is intact. Default options answer 3 errors on exactly those three bindings.
      // Measured with this option: 0 errors / 0 warnings app-wide, and a real prop reassignment (`model = {}`,
      // `props.x = ...`) still errors - the option NARROWS the rule, it does not switch it off.
      // What this override does NOT answer is recorded as candidate D-17, not fixed here (D18: no fix rides a
      // refactor): the model prop is over-broad - every D25 child receives all 17 members and needs a subset - and
      // that is a `2d` decision about prop shape, not a lint one. `src/components/BrowseChrome.test.ts` pins that
      // the relaxation lives HERE (the config names the option once) and that the shipped templates carry NO
      // eslint-disable comment of their own.
      'vue/no-mutating-props': ['error', { shallowOnly: true }],

      // Leading underscore = "intentionally unused": required by callback signatures
      // (Vditor upload success, QTable row-click handlers, emits validators). Matches what
      // tsconfig.json's own noUnusedParameters already accepts (TS6133 ignores ^_).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
);
