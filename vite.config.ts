import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { mediaAssets } from "./vite/media.ts";
import { pages } from "./vite/pages.ts";
import { compiledPosts } from "./vite/posts.ts";

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), tailwindcss(), mediaAssets(), compiledPosts(), pages()],
  build: {
    target: "es2022",
    assetsInlineLimit: 2048,
    manifest: true,
  },
});
