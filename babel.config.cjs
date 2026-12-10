// Used only by Jest (NODE_ENV=test) to turn modern JS + JSX into something Node can run.
// Vite has its own transform for dev/build, so it is left alone.
module.exports = (api) => {
  const isTest = api.env('test');
  return isTest
    ? {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
      }
    : {};
};
