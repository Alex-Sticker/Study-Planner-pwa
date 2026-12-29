import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  publicDir: "public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022"
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.js"]
  }
});
