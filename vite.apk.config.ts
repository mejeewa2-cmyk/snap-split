import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function stripCrossorigin(): Plugin {
  return {
    name: "strip-crossorigin",
    transformIndexHtml(html) {
      return html.replace(/ crossorigin/g, "");
    },
  };
}

export default defineConfig({
  root: resolve("apk"),
  plugins: [react(), tailwindcss(), stripCrossorigin()],
  resolve: {
    alias: { "@": resolve("src") },
  },
  build: {
    outDir: resolve("dist-apk"),
    emptyOutDir: true,
    modulePreload: false,
  },
  base: "./",
});
