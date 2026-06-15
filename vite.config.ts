import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { LEARN_DEV_HOST, LEARN_DEV_PORT } from "./src/lib/devPorts";

function profileManifestPlugin(): Plugin {
  const isPublic = process.env.VITE_APP_PROFILE === "public";
  return {
    name: "learn-profile-manifest",
    closeBundle() {
      if (!isPublic) return;
      const manifestPath = path.resolve(__dirname, "dist/manifest.json");
      if (!fs.existsSync(manifestPath)) return;
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
        name?: string;
        short_name?: string;
        description?: string;
      };
      manifest.name = "Learn v2 Foundations";
      manifest.short_name = "Learn";
      manifest.description =
        "Math, CS, and probability foundations — local-first study on your device.";
      fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/",
  plugins: [react(), tailwindcss(), profileManifestPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: LEARN_DEV_PORT,
    host: LEARN_DEV_HOST,
    strictPort: true,
  },
  preview: {
    port: LEARN_DEV_PORT,
    host: LEARN_DEV_HOST,
    strictPort: true,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("katex")) return "vendor-katex";
          if (
            id.includes("react-dom") ||
            id.includes("react-router") ||
            id.includes("/react/")
          ) {
            return "vendor-react";
          }
          if (id.includes("lucide-react")) return "vendor-icons";
          return "vendor-misc";
        },
      },
    },
  },
});
