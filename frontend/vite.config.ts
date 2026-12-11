import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, '..', 'VITE_');
  const apiTarget = VITE_API_BASE_URL
    ? new URL(VITE_API_BASE_URL).origin
    : 'http://127.0.0.1:8000';

  return {
    envDir: '..',
    plugins: [react()],
    server: {
      proxy: {
        '/api/v1': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
