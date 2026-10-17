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

      // `any` debt: 28 sites (Browse.vue x13, treeService.ts x3, models/SuggestionItem.ts x2,
      // SearchBar.vue props x2, the rest). vue-tsc is already green on them; making them
      // honest types means writing the missing model/service types, which is P4/P5 work
      // (P4 splits Browse.vue, P5 fixes the data layer). Kept visible as warnings so the
      // backlog is counted in every lint run instead of being hidden by a rule removal.
      '@typescript-eslint/no-explicit-any': 'warn',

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
