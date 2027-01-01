import { defineConfig } from 'astro/config';

// Vercel indica el dominio de producción al compilar; en local se usa localhost.
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: dominio ? `https://${dominio}` : 'http://localhost:4321',
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
