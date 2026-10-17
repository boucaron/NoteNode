import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'

// https://vite.dev/config/
// No host is hardcoded here: the backend target comes from VITE_BACKEND_URL
// (.env / .env.local, see .env.example) and defaults to localhost.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const backendTarget = env.VITE_BACKEND_URL || 'http://localhost:8080'

  return {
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
        // sassVariables: 'src/quasar-variables.sass' // re-enable in P2 if theming is needed
      }),
    ],

    optimizeDeps: {
      include: ['vditor'], // PrimeVue was removed; Quasar handles its own deps
    },
  }
})
