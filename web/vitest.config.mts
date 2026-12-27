import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true }, // the `@/` alias comes from tsconfig.json
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    unstubGlobals: true, // a stubbed `fetch` never leaks into the next test
  },
});
