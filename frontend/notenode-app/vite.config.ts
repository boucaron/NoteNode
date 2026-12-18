import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { quasar, transformAssetUrls } from '@quasar/vite-plugin';

// https://vite.dev/config/
// No host is hardcoded here: the backend target comes from VITE_BACKEND_URL
// (.env / .env.local, see .env.example) and defaults to localhost.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  // Bracket spelling for `noPropertyAccessFromIndexSignature` (P4.9 Stage 8, cluster 15): `loadEnv()` answers a
  // `Record<string, string>`, so no env name is a declared property. Under `noUncheckedIndexedAccess` (already ON
  // since 1109444) the bracket read is `string | undefined`, which is the first time this line's own `||` fallback
  // is doing the job it always claimed to do - the dot form handed it a `string` that could not be trusted.
  const backendTarget = env['VITE_BACKEND_URL'] || 'http://localhost:8085';

  // LLM PROXY TARGET (2026-12-18, at the owner's word "there is a cors joke to allow the
  // assistant to connect to localhost:8080, can you fix that ?"): the assistant module
  // (src/features/assistant/, the ScopedChat2 port) routes every endpoint whose origin
  // equals its build-time PROXY_ORIGIN through the same-origin dev proxy -- its llm.ts
  // names the mount `/v1` and the name VITE_ENDPOINT, and useSession's default endpoint is
  // `http://localhost:8080/v1`. This host never mounted it, so every assistant call went
  // DIRECT to 8080, which answers 0 Access-Control headers (measured 18 Dec: GET /models
  // 200 and an OPTIONS preflight 204, 0 ACAO lines either way) -- that is the joke. The
  // mount lands here in the ScopedChat2 side's own shape: only the origin is kept (any
  // trailing path is dropped; the /v1 carried by the REQUEST path is what the model server
  // answers), loopback stays CORS-free, and a REMOTE endpoint typed into the assistant's
  // own settings stays direct under the module's own precedence. Unset default: the
  // loopback server at 8080 -- `.env.example` line 5 already says this machine's 8080 IS
  // the OpenAI-compatible server.
  const llmProxyTarget = (() => {
    const ep = env['VITE_ENDPOINT'];
    if (!ep) {
      return 'http://127.0.0.1:8080';
    }
    // 0 `new URL` here: this file's own tsconfig.node.json spells `lib: ["ES2023"]`
    // with 0 DOM lib and 0 node types on the project, so URL is not declared in this
    // type world -- measured, not guessed: TS2304 `Cannot find name 'URL'` at the gate
    // of 20261218-094918. The read below keeps the exact shape the ScopedChat2 side
    // keeps: the protocol//host prefix survives, any trailing path is dropped.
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
        // NEW TEXT 14 Nov 2026, ON THE OWNER'S WORD VERBATIM "A" (`docs/DEPLOY-PLAN.md` ASK 215): the
        // `rewrite: (path) => path.replace(/^\/api/, '')` line that used to sit in this block is GONE. The wall it
        // created was measured on this box in the same hour: this file's own target is the stack's app HOST at 8086,
        // which ALREADY strips `/api` itself at `deploy/nginx.conf` `location /api/`, so the request arrived with no
        // `/api` left, matched the SPA location over there, and every app read answered the web page instead of data
        // -- `5173/api/notenodes/` answered 200 text/html 473 B, `5173/api/attachments/download/<a real sha>` answered
        // 200 text/html 473 B, and a POST answered **405** because nginx refuses a POST to a static file, which is the
        // 405 the harness measured at `e2e/uploadInsert.spec.ts:314`. The doors beside it name the shape that works:
        // `8086/api/attachments/upload` -> 401 (the app, reached with `/api` intact), `8086/attachments/upload` -> 200
        // HTML (the shape the old rewrite produced), `8085/attachments/upload` and `8087/attachments/upload` -> 401
        // (the application's own mapping, reached with no `/api` at all).
        //
        // THE COUPLING THIS CREATES, SAID OUT LOUD BECAUSE A PROXY RULE THAT IS ONLY RIGHT FOR ONE TARGET IS A TRAP:
        // the `/api` prefix now travels ONCE and is cut ONCE, by the half that carries a `location /api/` block --
        // which is the host at 8086, the value `frontend/notenode-app/.env.local` puts on `VITE_BACKEND_URL` today
        // (measured from these answers, 0 byte of that file opened). If `VITE_BACKEND_URL` is ever set to a RAW
        // application door -- `8085` native, or the container's published `8087` -- those halves map their routes
        // with NO `/api` prefix, and this line has to grow a `rewrite` again. The same warning covers the fallback
        // above: the `http://localhost:8085` default beside 0 `rewrite` is a shape that would need it back, and
        // changing that standing default is a ruling this file does not take on its own. 0 host is written here
        // either way (no-hardcode rule, `docs/DEPLOY-PLAN.md` section 7).
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          /* 2026-12-18 (14 Nov wall re-taken the other way, at the owner's words "start the whole
             backend in notenode" + "mmh I have a redirect to 8086 check the frontend" + "mmh something
             is odd, recheck the conf"): the standing `.env.local` now names the RAW native door 8085,
             and the coupling warning above this block says a raw target "has to grow a `rewrite`
             again" -- it grows one here. Proven, not inferred: `@GetMapping("/notes")`-class bare
             mappings fill the backend (grep over src/main/java answers 0 `/api` mapping), so without
             this line every proxied data call aims at a door the application does not map. If the
             standing target ever names a stripping host again (the 8086 shape), THIS LINE AND ONLY
             THIS LINE comes back out -- 14 Nov measured that pairing's failure. */
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
        // NEW TEXT 25 Nov 2026, ON THE OWNER'S WORD VERBATIM "C" (the vite dev-door ASK, `docs/STATE.md` section 34):
        // the two doors an OAuth2 sign-in needs, so a browser on the dev server can start a login and receive its own
        // callback instead of being answered vite's index page. The defect these two lines answer is written in this
        // repository already: `src/api/client.ts:45`-`:50` names `5173/oauth2/authorization/keycloak` answered 200 HTML
        // by vite itself, and `e2e/noLogin.spec.ts:14` records the same chain reaching the backend's own port instead.
        //
        // WHY THESE TWO NAMES AND NO OTHER. They are the two names the deployed host already hands to the backend --
        // `deploy/nginx.conf:95` (`location ~ ^/(check-auth|logout|login|error)(/|$)`) and `deploy/nginx.conf:103`
        // (`location ~ ^/oauth2/`) -- and the SPA has no route under either name (`src/router/index.ts:34`-`:47` lists
        // `/`, `/home`, `/help`, `/browse` and a catch-all), so 0 client-side route is hidden behind them.
        //
        // NO `rewrite` IS ADDED HERE, AND 0 NUMBER IS INHERITED. The coupling warning above this block is about `/api`
        // alone. Measured at this stop with `curl`, 0 login typed and 0 credential read: `8086/oauth2/authorization/keycloak`
        // -> 302 and `8086/login/oauth2/code/keycloak` -> 302 (that host maps both names with 0 prefix stripping), and
        // `8085` answers 302 on both names natively, as does the container's published `8087`. So the `rewrite` that
        // warning promises stays unowed by these two lines, whichever door `VITE_BACKEND_URL` names.
        //
        // `changeOrigin` IS FALSE HERE, AND THAT IS THE WHOLE POINT OF THE ROW. `changeOrigin: true` (the shape `/api`
        // above carries, and the shape vite fills in for an entry written as a bare string -- `node_modules/vite/dist/
        // node/chunks/node.js:19855`-`:19858`) rewrites the `Host` header to the target's, and the backend builds its
        // OAuth2 `redirect_uri` from that `Host`. Measured at this stop on the running stack, 0 proxy involved:
        //   `Host: localhost:8086` -> `redirect_uri=http://localhost:8086/login/oauth2/code/keycloak`
        //   `Host: localhost:5173` -> `redirect_uri=http://localhost:5173/login/oauth2/code/keycloak` -- at 8086, 8085 and 8087
        // Keeping `Host` is what makes a sign-in started on 5173 come back to 5173. That address is what the Keycloak
        // client `notenode_backend` has to be told about before a dev-door login can complete: measured at this stop,
        // Keycloak answers 200 for a `redirect_uri` naming 8085 or 8086 and 400 for one naming 5173. 0 Keycloak value
        // is read or changed here -- that half is the owner's, as is restarting vite.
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
        // P2.2: re-enabled for @quasar/vite-plugin 2.x (needs the loadPaths above).
        // Plugin default is `true` = Quasar's own defaults, and it then aliases
        // quasar/src/css/index.sass to the prebuilt quasar/dist/quasar.css. Passing a
        // file switches to compiling Quasar CSS from source.
        // Verified equivalent today: dist hashes identical before/after (index-BRFGYcJD.css),
        // build 797 ms -> 803 ms, because src/quasar-variables.sass only sets
        // $primary: #1976d2, which already is the Quasar default, and no .vue file has a
        // <style lang="sass|scss"> block yet. Kept so P3 theming needs no re-plumbing.
        sassVariables: 'src/quasar-variables.sass',
      }),
    ],

    optimizeDeps: {
      include: ['vditor'], // PrimeVue was removed; Quasar handles its own deps
    },
  };
});
