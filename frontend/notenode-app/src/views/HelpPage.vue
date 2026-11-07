<script setup lang="ts">
// P3.2 (docs/MASTER_PLAN.md 7.2, docs/HANDOFF.md 0.7): /help finally has a component.
// Before this commit Home.vue pushed /help and the catch-all answered it with NotFoundPage,
// and the menu item "Help -> Documentation" had a label, an icon and a tooltip but no command
// at all (Browse.vue modelItems), so clicking it did nothing.
//
// The page is deliberately static text: no markdown parser, no CDN. Rendering the root
// README here would mean pulling KaTeX / Mermaid / Graphviz assets over the network (Vditor's
// default CDN), which is exactly what P7.1 is going to vendor. A plain Quasar page cannot
// break when the machine is offline.
import { useRoute, useRouter } from 'vue-router';

/* `R8.3` (2026-11-07, the owner's word "Add the translation for the Help/Documentation"): the words of this page are
 * asked from `src/i18n/messages.ts` at RENDER time, so the drawer's `Language` entry re-draws them. This file is
 * `<script setup>`, so the imported name is the name the markup reads -- no `setup` return (gotcha G39 / TS18004).
 * What is NOT asked: the code samples, the paths, the key names (`Alt`, `Cmd`, `Ctrl`, `F2`), the renderer names and
 * the URL. A technical token is not a translatable word, and a Markdown fence whose opening fence names the renderer
 * must keep the word the editor itself reads. */
import { msg } from '../i18n/messages';

import { useSessionStore } from '../stores/session';

const router = useRouter();
const route = useRoute();
const sessionStore = useSessionStore();

// shown as text, so the page tells the reader which backend this build talks to
// Bracket access is `noPropertyAccessFromIndexSignature` (P4.9 Stage 8, cluster 12): Vite types `import.meta.env`
// through an index signature, so `VITE_BACKEND_URL` is not a declared property and only `['VITE_BACKEND_URL']` is
// legal. Same runtime read, same value - the dot form was a name the type never had.
const backendUrl = import.meta.env['VITE_BACKEND_URL'];

function goBrowse() {
  router.push('/browse');
}

function login() {
  sessionStore.redirectToLogin(`${window.location.origin}/browse`);
}

// "Back where I came from" - the help link is reachable from Home and from the Browse menu.
function goBack() {
  // `route.query` is `LocationQuery` = `Record<string, string | string[] | undefined>`: `redirect` comes from that
  // index signature too, so the bracket spelling is the legal one under the same flag.
  const redirect = route.query['redirect'] as string | undefined;
  if (redirect) {
    router.push(redirect);
  } else {
    router.back();
  }
}
</script>

<template>
  <q-page class="column items-center q-pa-lg">
    <div class="col-12 col-md-9 col-lg-7 column q-gutter-md">
      <div class="text-h5">{{ msg('help.page.title.label') }}</div>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">{{ msg('help.signin.title.label') }}</div>
          <p class="q-mb-none">
            {{ msg('help.signin.body.copy') }} <strong>{{ msg('help.button.login.label') }}</strong>
            {{ msg('help.signin.goesTo.copy') }} <code>{{ backendUrl }}/check-auth?redirect=…</code>,
            {{ msg('help.signin.answersWord.copy') }} <code>302 → /oauth2/authorization/keycloak</code>,
            {{ msg('help.signin.land.copy') }} <code>/browse</code> {{ msg('help.signin.cookie.copy') }}
          </p>
        </q-card-section>
        <q-card-actions>
          <q-btn :label="msg('help.button.login.label')" icon="login" color="primary" dense @click="login" />
          <q-btn
            :label="msg('help.button.browse.label')"
            icon="folder_open"
            color="secondary"
            dense
            unelevated
            @click="goBrowse"
          />
          <q-btn :label="msg('help.button.back.label')" icon="arrow_back" dense flat @click="goBack" />
        </q-card-actions>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">{{ msg('help.shortcuts.title.label') }}</div>
          <q-markup-table flat dense>
            <thead>
              <tr>
                <th class="text-left">{{ msg('help.table.keys.label') }}</th>
                <th class="text-left">{{ msg('help.table.action.label') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>Alt</code> + <code>N</code></td>
                <td>{{ msg('help.shortcuts.newNote.label') }}</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>R</code>, or <code>F2</code></td>
                <td>{{ msg('help.shortcuts.renameNote.label') }}</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>W</code></td>
                <td>{{ msg('help.shortcuts.saveNote.label') }}</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>D</code></td>
                <td>{{ msg('help.shortcuts.deleteNote.label') }}</td>
              </tr>
            </tbody>
          </q-markup-table>
          <p class="q-mb-none text-caption">
            {{ msg('help.shortcuts.altStart.copy') }} <code>Alt</code>, {{ msg('help.shortcuts.altMac.copy') }}
            <code>Cmd</code> {{ msg('help.shortcuts.altAlso.copy') }} <code>Cmd</code> + <code>W</code>
            {{ msg('common.word.and.copy') }} <code>Cmd</code> + <code>N</code>
            {{ msg('help.shortcuts.altShadow.copy') }}
          </p>
          <p class="q-mb-none text-caption">
            {{ msg('help.shortcuts.cutBoundStart.copy') }}
            <code>Alt</code> + <code>X</code> / <code>C</code> / <code>V</code>
            {{ msg('help.shortcuts.cutConsole.copy') }} <code>Cmd</code> + <code>X</code> / <code>C</code> /
            <code>V</code> {{ msg('common.word.and.copy') }} <code>Ctrl</code> +
            {{ msg('help.shortcuts.cutCtrlTail.copy') }}
          </p>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">{{ msg('help.markdown.title.label') }}</div>
          <p>
            {{ msg('help.markdown.introStart.copy') }} <strong>Vditor</strong>.
            {{ msg('help.markdown.introEnd.copy') }}
          </p>
          <q-markup-table flat dense>
            <thead>
              <tr>
                <th class="text-left">{{ msg('help.table.block.label') }}</th>
                <th class="text-left">{{ msg('help.table.renders.label') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>```math … ```</code></td>
                <td>
                  {{ msg('help.markdown.katexStart.copy') }} <code>E = mc^2</code>,
                  {{ msg('help.markdown.katexEnd.copy') }}
                </td>
              </tr>
              <tr>
                <td><code>```mermaid … ```</code></td>
                <td>{{ msg('help.markdown.mermaid.copy') }}</td>
              </tr>
              <tr>
                <td><code>```graphviz … ```</code></td>
                <td>
                  {{ msg('help.markdown.graphvizStart.copy') }}
                  <code>dist/js/graphviz/viz.js</code>)
                </td>
              </tr>
              <tr>
                <td><code>:</code> {{ msg('help.markdown.emoticonCell.copy') }}</td>
                <td>
                  {{ msg('help.markdown.emoticonStart.copy') }} <code>:</code>,
                  {{ msg('help.markdown.emoticonEnd.copy') }}
                </td>
              </tr>
            </tbody>
          </q-markup-table>
          <p class="q-mb-none text-caption">{{ msg('help.markdown.cdn.copy') }} <code>docs/MASTER_PLAN.md</code>.</p>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">{{ msg('help.notBuilt.title.label') }}</div>
          <ul class="q-mb-none">
            <li>{{ msg('help.notBuilt.assistant.copy') }}</li>
            <li>{{ msg('help.notBuilt.cutStart.copy') }} <code>Alt</code> {{ msg('help.notBuilt.cutEnd.copy') }}</li>
            <li>{{ msg('help.notBuilt.parked.copy') }}</li>
          </ul>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">{{ msg('help.docs.title.label') }}</div>
          <p class="q-mb-none">
            {{ msg('help.docs.readme.copy') }} <code>docs/</code> {{ msg('help.docs.holds.copy') }}
            <a href="https://github.com/boucaron/NoteNode" target="_blank" rel="noopener">
              github.com/boucaron/NoteNode </a
            >.
          </p>
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>
