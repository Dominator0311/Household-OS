/**
 * Jest configuration for Household OS.
 *
 * Scope: pure-function unit tests for load-bearing logic only. We do NOT
 * test components, hooks that hit Supabase, or any code that requires the
 * native module bridge. The cost/value ratio for those is poor and they
 * are better verified via manual QA on a real device.
 *
 * We deliberately DO NOT use the `jest-expo` preset. That preset auto-
 * loads Expo SDK 54's "winter runtime" polyfill, which expects to be
 * running inside a real RN app context and crashes at module-eval time
 * inside Jest. Since the only files we test are pure TypeScript with
 * mocked native modules, we use plain `babel-jest` with the project's
 * existing babel.config.js (which already includes babel-preset-expo +
 * the module-resolver alias plugin).
 */
module.exports = {
  testEnvironment: 'node',
  // Limit test discovery to a dedicated naming pattern so we never
  // accidentally pick up snapshot files or fixtures elsewhere.
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  // Mirror the production tsconfig path alias so tests can import from `~/`.
  // The babel module-resolver plugin already handles this at transform time;
  // this is belt-and-braces in case Jest's resolver runs first.
  moduleNameMapper: {
    '^~/(.*)$': '<rootDir>/src/$1',
  },
  clearMocks: true,
};
