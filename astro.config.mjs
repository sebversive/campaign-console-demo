// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Static, front-end-only build. No SSR adapter needed — output is plain HTML/JS
// suitable for Netlify's static publish directory (`dist`).
export default defineConfig({
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
