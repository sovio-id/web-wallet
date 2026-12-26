import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    manifest: true, // for scripts/route-size.mjs
    assetsInlineLimit: 0 // a strict CSP blocks data: fonts
  }
});
