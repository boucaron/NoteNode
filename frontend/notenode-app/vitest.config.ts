import { defineConfig } from 'vitest/config';

// P4.0c - the Vitest harness, proven with a test for an existing pure util before any
// split code exists.
//
// This is a SEPARATE config on purpose: `vite.config.ts` carries the Quasar plugin with
// `sassVariables` (gotcha G28), which is load-bearing for the app build and is not needed -
// and not wanted - for unit tests of pure functions. Vitest picks this file when both exist.
// The tests target `src/**` only; nothing here starts the dev server, touches the backend or
// reads `application-dev.yaml`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
