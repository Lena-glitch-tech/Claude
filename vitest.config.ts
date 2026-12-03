import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/test/**/*.test.ts", "app/**/*.test.ts"],
    environment: "node",
  },
  resolve: { alias: { "~": new URL("./app", import.meta.url).pathname } },
});
