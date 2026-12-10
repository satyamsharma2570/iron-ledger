// Stand-in for src/config.js under Jest (the real file reads Vite's import.meta.env).
export const config = {
  appName: 'Iron Ledger',
  apiBaseUrl: 'https://wger.de/api/v2',
  apiTimeout: 10000,
  isProduction: false,
  baseUrl: '/',
  routerBasename: '',
};
