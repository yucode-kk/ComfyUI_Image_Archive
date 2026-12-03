import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// ComfyUI loads /extensions/<node>/archive.js as an ES module, so the two
// ComfyUI runtime modules stay external and are imported at runtime.
export default defineConfig({
  plugins: [react()],
  define: {
    // React 19 emits `process.env.NODE_ENV` guards; the browser has no `process`,
    // so inline the production literal and let esbuild drop the dev branches.
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "../web",
    emptyOutDir: false,
    target: "es2020",
    lib: { entry: "src/main.ts", formats: ["es"], fileName: () => "archive.js" },
    rollupOptions: {
      external: ["../../scripts/app.js", "../../scripts/api.js"],
      output: {
        inlineDynamicImports: true,
        assetFileNames: "assets/[name][extname]",
      },
    },
    cssCodeSplit: false,
    minify: "esbuild",
    sourcemap: false,
  },
});
