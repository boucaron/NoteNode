import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { quasar, transformAssetUrls } from '@quasar/vite-plugin';

// https://vite.dev/config/
// No host is hardcoded here: the backend target comes from VITE_BACKEND_URL
// (.env / .env.local, see .env.example) and defaults to localhost.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const backendTarget = env.VITE_BACKEND_URL || 'http://localhost:8085';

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
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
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
