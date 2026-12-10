/** Jest configuration (Lectures 73–78) */
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.js'],
  testMatch: ['<rootDir>/src/__tests__/**/*.test.{js,jsx}'],
  restoreMocks: true,
  moduleNameMapper: {
    '\\.(css|svg|png|jpg)$': '<rootDir>/src/test/fileStub.js',
  },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/test/**', '!src/__tests__/**', '!src/main.jsx', '!src/config.js'],
};
