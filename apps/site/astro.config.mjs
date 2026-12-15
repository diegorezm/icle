import { defineConfig } from "astro/config";

// Site de divulgação: HTML estático, servido junto do endpoint de lista de espera.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || "https://icle.morzen.com.br",
  output: "static",
  build: { format: "directory" },
});
