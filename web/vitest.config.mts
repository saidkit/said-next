import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true, // the `@/` alias comes from tsconfig.json
    // `server-only` throws outside a server bundle; its empty half is what Next loads on the server.
    alias: { "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    unstubGlobals: true, // a stubbed `fetch` never leaks into the next test
  },
});
