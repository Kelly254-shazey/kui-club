import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, '..', 'VITE_');

  return {
    envDir: '..',
    plugins: [react()],
    server: {
      proxy: VITE_API_BASE_URL
        ? {
            '/api/v1': {
              target: new URL(VITE_API_BASE_URL).origin,
              changeOrigin: true,
            },
          }
        : undefined,
    },
  };
});