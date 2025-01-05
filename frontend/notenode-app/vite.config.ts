import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },    
    }
  },

  plugins: [vue()],
  // Optional: If you're using external dependencies like Vditor and PrimeVue
  optimizeDeps: {
    include: ['vditor', 'primevue']
  }
})
