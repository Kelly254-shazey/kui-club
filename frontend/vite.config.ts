import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Preview environments proxy through a rotating *.e2b.app host; allow any host
    // rather than hard-coding one preview origin.
    allowedHosts: true,
    proxy: { '/api': { target: env.LARAVEL_ORIGIN || 'http://127.0.0.1:8000', changeOrigin: true }, '/app': { target: env.REVERB_ORIGIN || 'http://127.0.0.1:8080', ws: true, changeOrigin: false } },
  },
  }
})
