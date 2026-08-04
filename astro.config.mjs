import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

// Hybrid: static by default; the Bridge API routes opt into on-demand
// rendering with `export const prerender = false`.
export default defineConfig({
  output: "hybrid",
  adapter: cloudflare({
    imageService: "cloudflare",
  }),
  vite: {
    plugins: [tailwindcss()],
  },
});
