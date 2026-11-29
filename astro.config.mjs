// @ts-check
import { defineConfig } from 'astro/config';

// Static site (no adapter, no UI framework integrations). The output in dist/ can be
// deployed as-is to Cloudflare Pages or any static host. The dataset is read at build time
// by src/lib/data.ts (IMPULSAX_DATA or data/processed/tenders.json).
export default defineConfig({
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
});
