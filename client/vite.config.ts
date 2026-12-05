import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // shared/ (reglas de planificación comunes con el conector MCP) vive fuera de client/
    fs: { allow: [".."] },
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
  build: {
    outDir: process.env.VITE_OUT_DIR || "../server/public",
    emptyOutDir: true,
    sourcemap: false,
  },
});
