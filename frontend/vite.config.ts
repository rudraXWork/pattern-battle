import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  build: {
    rollupOptions: {
      output: {
        // keep the editor and router vendor code out of the initial bundle
        manualChunks(id: string) {
          if (id.includes("monaco")) return "monaco";
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler"))
            return "vendor";
          return undefined;
        },
      },
    },
  },
  server: { port: 5173 },
});
