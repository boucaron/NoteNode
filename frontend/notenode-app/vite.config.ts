import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { quasar, transformAssetUrls } from '@quasar/vite-plugin';

// https://vite.dev/config/
// No host is hardcoded here: the backend target comes from VITE_BACKEND_URL
// (.env / .env.local, see .env.example) and defaults to localhost.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  // Bracket spelling for `noPropertyAccessFromIndexSignature` (P4.9 Stage 8): `loadEnv()` answers a
  // `Record<string, string>`, so no env name is a declared property. Under `noUncheckedIndexedAccess` the
  // bracket read is `string | undefined`, which is what this line's own `||` fallback exists for - the dot
  // form would hand it a `string` that could not be trusted.
  const backendTarget = env['VITE_BACKEND_URL'] || 'http://localhost:8085';

  // LLM PROXY TARGET: the assistant module (src/features/assistant/, the ScopedChat2 port) routes every
  // endpoint whose origin equals its build-time PROXY_ORIGIN through the same-origin dev proxy; its llm.ts
  // names the mount `/v1` and the env name VITE_ENDPOINT. Before this mount existed every assistant call
  // went DIRECT to 8080, which answers 0 Access-Control headers - that is the CORS defect this fixes. The
  // mount lands in the ScopedChat2 side's own shape: only the origin is kept (any trailing path is dropped;
  // the /v1 carried by the REQUEST path is what the model server answers), loopback stays CORS-free, and a
  // REMOTE endpoint typed into the assistant's own settings stays direct under the module's own precedence.
  // Unset default: the loopback server at 8080 - `.env.example` names this machine's 8080 as the
  // OpenAI-compatible server.
  const llmProxyTarget = (() => {
    const ep = env['VITE_ENDPOINT'];
    if (!ep) {
      return 'http://127.0.0.1:8080';
    }
    // 0 `new URL` here: this file's own tsconfig.node.json spells `lib: ["ES2023"]` with 0 DOM lib and 0
    // node types on the project, so URL is not declared in this type world (measured, not guessed: TS2304).
    // The read below keeps the exact shape the ScopedChat2 side keeps: the protocol//host prefix survives,
    // any trailing path is dropped.
    const origin = /^(https?:\/\/[^/]+)/i.exec(ep)?.[1];
    return origin ?? ep;
  })();

  return {
    css: {
      // Required by the custom sassVariables file below (gotcha G28): with
      // @quasar/vite-plugin 2.x a string sassVariables makes the plugin compile
      // Quasar's CSS from source and inject
      //   @import 'src/quasar-variables.sass', 'quasar/src/css/variables.sass'
      // into node_modules/quasar/src/css/index.sass. Sass then resolves that import
      // relative to the imported file (inside node_modules) and the build dies with
      // "Can't find stylesheet to import" unless the project root is a load path.
      // '.' = the Vite root = this directory.
      preprocessorOptions: {
        sass: { loadPaths: ['.'] },
        scss: { loadPaths: ['.'] },
      },
    },

    server: {
      proxy: {
        // ASK 215 (A), `docs/DEPLOY-PLAN.md`: the `rewrite: (path) => path.replace(/^\/api/, '')` line
        // that used to sit in this block is GONE. Measured when that ruling was taken: the standing target
        // was the app HOST at 8086, which ALREADY strips `/api` itself (`deploy/nginx.conf`
        // `location /api/`), so the request arrived with no `/api` left, matched the SPA location over
        // there, and every app read answered the web page instead of data (200 text/html; a POST answered
        // 405 because nginx refuses a POST to a static file).
        //
        // THE COUPLING THIS CREATES, said out loud because a proxy rule that is only right for one target
        // is a trap: the `/api` prefix now travels ONCE and is cut ONCE, by the half that carries a
        // `location /api/` block. If `VITE_BACKEND_URL` is ever set to a RAW application door - 8085
        // native, or the container's published 8087 - those halves map their routes with NO `/api`
        // prefix, and this line has to grow a `rewrite` again (the entry below now carries one). 0 host
        // is written here either way (no-hardcode rule, `docs/DEPLOY-PLAN.md` section 7).
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          /* The standing `.env.local` now names the RAW native door 8085, and the coupling warning above
             this block says a raw target "has to grow a `rewrite` again" - it grows one here. Proven, not
             inferred: the backend's bare `@GetMapping`-class mappings fill it (0 `/api` mappings in its
             source), so without this line every proxied data call aims at a door the application does not
             map. If the standing target ever names a stripping host again (the 8086 shape), THIS LINE AND
             ONLY THIS LINE comes back out - both pairings' failures were measured. */
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
        // The two doors an OAuth2 sign-in needs on the dev door (owner ruling "C", the vite dev-door
        // ASK, `docs/STATE.md` section 34): without them a browser on the dev server is answered vite's
        // index page instead of starting a login - `5173/oauth2/authorization/keycloak` answered 200 HTML
        // by vite itself, and `e2e/noLogin.spec.ts` records the same chain reaching the backend's own port.
        //
        // WHY THESE TWO NAMES AND NO OTHER: they are the two names the deployed host already hands to the
        // backend (`deploy/nginx.conf`: the `check-auth|logout|login|error` location and the `/oauth2/`
        // location), and the SPA has no route under either name, so 0 client-side route is hidden behind
        // them.
        //
        // NO `rewrite` IS ADDED HERE, AND 0 NUMBER IS INHERITED: the coupling warning above this block is
        // about `/api` alone. Measured with curl: 8086 answers 302 on both names with 0 prefix stripping,
        // and 8085 and 8087 answer 302 on both names natively - so the `rewrite` that warning promises
        // stays unowed by these two lines, whichever door `VITE_BACKEND_URL` names.
        //
        // `changeOrigin` IS FALSE HERE, AND THAT IS THE WHOLE POINT OF THE ROW: `changeOrigin: true` (the
        // shape `/api` above carries) rewrites the `Host` header to the target's, and the backend builds
        // its OAuth2 `redirect_uri` from that `Host`. Measured on the running stack: `Host:
        // localhost:8086` yields `redirect_uri` naming 8086, `Host: localhost:5173` yields one naming 5173
        // - at 8086, 8085 and 8087 alike. Keeping `Host` is what makes a sign-in started on 5173 come back
        // to 5173; that address is what the Keycloak client has to be told about before a dev-door login
        // can complete (Keycloak answers 200 for a `redirect_uri` naming 8085 or 8086 and 400 for one
        // naming 5173). 0 Keycloak value is read or changed here - that half is the owner's, as is
        // restarting vite.
        '/oauth2': {
          target: backendTarget,
          changeOrigin: false,
        },
        // The assistant's CORS-free loopback mount, same origin rule as the ScopedChat2
        // side: only `/v1` is forwarded; 0 rewrite -- the model server answers the /v1
        // path the request already carries (18 Dec 2026, beside the target block above).
        '/v1': {
          target: llmProxyTarget,
          changeOrigin: true,
        },
        '/login': {
          target: backendTarget,
          changeOrigin: false,
        },
      },
    },

    plugins: [
      vue({
        template: { transformAssetUrls },
      }),
      quasar({
        // P2.2: re-enabled for @quasar/vite-plugin 2.x (needs the loadPaths above). Plugin default is
        // `true` = Quasar's own defaults, which aliases quasar/src/css/index.sass to the prebuilt
        // quasar/dist/quasar.css; passing a file switches to compiling Quasar CSS from source. Verified
        // equivalent today: dist hashes identical before/after, build 797 ms -> 803 ms -
        // src/quasar-variables.sass only sets $primary: #1976d2, which already is the Quasar default, and
        // no .vue file has a <style lang="sass|scss"> block yet. Kept so P3 theming needs no re-plumbing.
        sassVariables: 'src/quasar-variables.sass',
      }),
    ],

    optimizeDeps: {
      include: ['vditor'], // PrimeVue was removed; Quasar handles its own deps
    },
  };
});
