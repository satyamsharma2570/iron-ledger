/**
 * Central place for environment-driven settings (Lectures 79–84).
 * Vite replaces `import.meta.env.VITE_*` at build time, so values differ per
 * environment: .env.development, .env.production, or the host's dashboard
 * (Vercel / Netlify "Environment variables").
 */
const env = import.meta.env;

export const config = {
  appName: env.VITE_APP_NAME || 'Iron Ledger',
  apiBaseUrl: env.VITE_API_BASE_URL || 'https://wger.de/api/v2',
  apiTimeout: Number(env.VITE_API_TIMEOUT_MS) || 10000,
  isProduction: env.PROD,
  /** Vite's base path with trailing slash, e.g. '/' or '/sub-folder/'. */
  baseUrl: env.BASE_URL || '/',
  /** React Router basename: '' when served from the root, '/sub-folder' otherwise. */
  routerBasename: (env.BASE_URL || '/').replace(/\/$/, ''),
};
