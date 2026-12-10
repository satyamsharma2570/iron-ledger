import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Lectures 79–84: environment variables + production config.
 *
 * Only variables prefixed with VITE_ are exposed to the browser (never put secrets there).
 *   VITE_BASE_PATH  where the app is served from
 *                   '/'  Vercel, Netlify, local dev (default)
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    plugins: [react()],
    base: env.VITE_BASE_PATH || '/',

    build: {
      sourcemap: mode !== 'production', // keep production output small
      chunkSizeWarningLimit: 450,
      rollupOptions: {
        output: {
          // Code splitting (Lectures 73–78): long-lived vendor libraries get their own
          // files so the browser caches them across deploys. Page chunks come from React.lazy().
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            state: ['@reduxjs/toolkit', 'react-redux'],
            charts: ['chart.js'],
            http: ['axios'],
          },
        },
      },
    },
  };
});
