import { defineConfig } from "vitest/config";
export default defineConfig({
  root: "build/code-structure/server",
  resolve: { alias: { "@app/shared": new URL("./build/code-structure/shared/src/index.ts", import.meta.url).pathname } },
  test: { include: ["src/**/*.vitest.ts"] }
});
