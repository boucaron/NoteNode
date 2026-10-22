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
      <div class="text-h5">NoteNode — help</div>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">Signing in</div>
          <p class="q-mb-none">
            NoteNode has no login page and no login form. The SPA asks the backend whether the browser session is valid,
            and the backend hands the browser to Keycloak when it is not. Clicking
            <strong>Login</strong> goes to <code>{{ backendUrl }}/check-auth?redirect=…</code>, that answers
            <code>302 → /oauth2/authorization/keycloak</code>, Keycloak authenticates you, and you land back in
            <code>/browse</code> with a session cookie. The session cookie is the only credential the app reads; nothing
            is stored in localStorage.
          </p>
        </q-card-section>
        <q-card-actions>
          <q-btn label="Login" icon="login" color="primary" dense @click="login" />
          <q-btn label="Browse" icon="folder_open" color="secondary" dense unelevated @click="goBrowse" />
          <q-btn label="Back" icon="arrow_back" dense flat @click="goBack" />
        </q-card-actions>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">Keyboard shortcuts (inside Browse)</div>
          <q-markup-table flat dense>
            <thead>
              <tr>
                <th class="text-left">Keys</th>
                <th class="text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>Alt</code> + <code>N</code></td>
                <td>New note</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>R</code>, or <code>F2</code></td>
                <td>Rename the selected note</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>W</code></td>
                <td>Save the note being edited</td>
              </tr>
              <tr>
                <td><code>Alt</code> + <code>D</code></td>
                <td>Delete the selected note</td>
              </tr>
            </tbody>
          </q-markup-table>
          <p class="q-mb-none text-caption">
            The actions above respond to <code>Alt</code>, and on macOS to <code>Cmd</code> as well — which also means
            <code>Cmd</code> + <code>W</code> and <code>Cmd</code> + <code>N</code> shadow the browser's own close-tab /
            new-window keys (a known rough edge, untouched in P3).
          </p>
          <p class="q-mb-none text-caption">
            The Edit menu's "Cut Note / Copy Note / Paste Note" entries are bound to
            <code>Alt</code> + <code>X</code> / <code>C</code> / <code>V</code> and they only write to the browser
            console: app-level note cut / copy / paste is not implemented. <code>Cmd</code> + <code>X</code> /
            <code>C</code> / <code>V</code> and <code>Ctrl</code> + the same letters are deliberately not intercepted by
            the app, so they cut, copy and paste text inside the editor as you would expect.
          </p>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">Markdown blocks the editor renders</div>
          <p>
            The editor is <strong>Vditor</strong>. Everything below is a fenced code block whose opening fence names the
            renderer, i.e. three backticks, the language word, the body, then three backticks.
          </p>
          <q-markup-table flat dense>
            <thead>
              <tr>
                <th class="text-left">Block</th>
                <th class="text-left">Renders</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>```math … ```</code></td>
                <td>KaTeX math, e.g. <code>E = mc^2</code>, arrays, \def macros</td>
              </tr>
              <tr>
                <td><code>```mermaid … ```</code></td>
                <td>Mermaid diagrams: flowchart, sequence, erDiagram, mindmap, timeline, …</td>
              </tr>
              <tr>
                <td><code>```graphviz … ```</code></td>
                <td>Graphviz DOT graphs (Vditor 3.11.3 ships <code>dist/js/graphviz/viz.js</code>)</td>
              </tr>
              <tr>
                <td><code>:</code> then a word</td>
                <td>Emoticon completion — type <code>:</code>, keep typing, press Enter</td>
              </tr>
            </tbody>
          </q-markup-table>
          <p class="q-mb-none text-caption">
            Those renderers are loaded by Vditor from its default CDN, so they need internet access today. Vendoring
            them (offline / intranet use) is phase P7.1 of
            <code>docs/MASTER_PLAN.md</code>.
          </p>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">Not built yet</div>
          <ul class="q-mb-none">
            <li>The assistant panel (the lightbulb button) shows a placeholder — there is no AI behind it.</li>
            <li>
              Cut / copy / paste of a note as an app feature (the menu entries and the <code>Alt</code> shortcuts exist
              but only log; a real implementation needs clipboard + move semantics and belongs to P5 / P8).
            </li>
            <li>Export / import, tags, autosave, history diff view — parked in P8.</li>
          </ul>
        </q-card-section>
      </q-card>

      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1">More documentation</div>
          <p class="q-mb-none">
            The repository README carries the long Markdown tour (KaTeX, Mermaid, Graphviz examples) and
            <code>docs/</code> holds the setup notes, the baseline smoke checklists and the phased plan:
            <a href="https://github.com/boucaron/NoteNode" target="_blank" rel="noopener">
              github.com/boucaron/NoteNode </a
            >.
          </p>
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>
