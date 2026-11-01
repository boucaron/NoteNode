import { describe, expect, it } from 'vitest';

import appSource from '../App.vue?raw';
import dialogSource from './NotAuthorizedDialog.vue?raw';

/*
 * 2026-10-25 - the refusal dialog's own shape, and the one place it is rendered, pinned from source text.
 *
 * Same rule as every other component test in this project (`BrowseDialogs.test.ts`, `BrowseChrome.test.ts`): this
 * harness mounts nothing (`vitest.config.ts` runs `environment: 'node'`, no `@vue/test-utils`), so what can be proved
 * here is WHICH MARKUP AND WHICH WIRING EXISTS - that the dialog carries exactly the two buttons the ruling named,
 * that they are wired to the two actions they name, and that the dialog component owns no store and reaches no request
 * library. What only a browser can prove - that the dialog actually appears and that the two buttons really end a
 * session and really start a login - is the user's reading, named as such in the reply that carries this commit.
 *
 * Counts are taken on the `<template>` block only (gotcha G50: a file that discusses its own markup otherwise fails a
 * count for reasons that have nothing to do with its markup), and every needle is markup-shaped: an attribute spelling
 * or a tag, never a component-name fragment (gotcha G54).
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

const dialogTemplate = templateBlock(dialogSource);
const appTemplate = templateBlock(appSource);

describe('NotAuthorizedDialog - the ruled shape: one error dialog, two buttons', () => {
  it('is a Quasar dialog carrying BOTH ruled buttons, spelled as markup', () => {
    expect(count(dialogTemplate, '<q-dialog')).toBe(1);
    expect(count(dialogTemplate, '<q-btn')).toBe(2);
    expect(count(dialogTemplate, 'label="Log out"')).toBe(1);
    expect(count(dialogTemplate, 'label="Log in again"')).toBe(1);
  });

  it('hands each button to its own event and invents no third way out', () => {
    expect(count(dialogTemplate, '@click="emit(\'logout\')"')).toBe(1);
    expect(count(dialogTemplate, '@click="emit(\'logInAgain\')"')).toBe(1);
    // No Close button, no third q-btn, no v-close-popup: the two ruled actions are the only exits, which is what
    // `persistent` on the dialog is for.
    expect(count(dialogTemplate, 'v-close-popup')).toBe(0);
    expect(count(dialogTemplate, 'label="Close"')).toBe(0);
    expect(count(dialogTemplate, 'persistent')).toBe(1);
  });

  it('shows the backend sentence as a prop and never rewrites it', () => {
    expect(count(dialogTemplate, '{{ detail }}')).toBe(1);
    expect(dialogSource.includes('detail: string;')).toBe(true);
    expect(dialogSource.includes('modelValue: boolean;')).toBe(true);
  });

  it('owns no store and reaches no request library: it emits and the host acts', () => {
    const script = dialogSource.slice(dialogSource.indexOf('<script setup lang="ts">'));
    const axiosFrom = ['from', "'axios'"].join(' ');

    expect(script.includes(axiosFrom)).toBe(false);
    // Import-shaped needles (G36 / G54): what is pinned is a store IMPORT and a client IMPORT, not the words for them.
    expect(script.includes(['from', "'../stores/session'"].join(' '))).toBe(false);
    expect(script.includes(['from', "'../api/client'"].join(' '))).toBe(false);
    expect(count(script, 'import ')).toBe(1);
  });

  it('declares its two events and its two props, and nothing wider', () => {
    expect(dialogSource.includes('defineProps<{')).toBe(true);
    expect(dialogSource.includes("(e: 'logout'): void;")).toBe(true);
    expect(dialogSource.includes("(e: 'logInAgain'): void;")).toBe(true);
    expect(count(dialogSource, 'defineEmits<{')).toBe(1);
  });
});

describe('the host that renders it - App.vue, because a refusal is not one view problem', () => {
  it('renders the dialog once, with the two flags it reads and both button events wired', () => {
    expect(count(appTemplate, '<NotAuthorizedDialog')).toBe(1);
    expect(count(appTemplate, ':model-value="permissionRefusalVisible"')).toBe(1);
    expect(count(appTemplate, ':detail="permissionRefusalDetail"')).toBe(1);
    expect(count(appTemplate, '@logout="logOutFromRefusal"')).toBe(1);
    expect(count(appTemplate, '@log-in-again="logInAgainFromRefusal"')).toBe(1);
  });

  it('hands the two buttons to the session store, which stays the only owner of both backend navigations', () => {
    expect(count(appSource, 'sessionStore.logout()')).toBe(1);
    expect(count(appSource, 'sessionStore.redirectToLogin(')).toBe(1);
    expect(count(appSource, 'useSessionStore()')).toBe(1);
    // The host adds no URL of its own: the backend base belongs to the session store, and this file never names it.
    expect(appSource.includes('VITE_BACKEND_URL')).toBe(false);
  });

  it('registers the component and reads the refusal flags, and reaches no request library itself', () => {
    expect(count(appSource, 'components: { NotAuthorizedDialog }')).toBe(1);
    expect(appSource.includes("from './api/permissionRefusal'")).toBe(true);
    const axiosFrom = ['from', "'axios'"].join(' ');
    expect(appSource.includes(axiosFrom)).toBe(false);
  });
});
