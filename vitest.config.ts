import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // "server-only" sengaja melempar galat di luar server Next.js.
      "server-only": path("./tests/kosong.ts"),
    },
  },
});
