import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // '/' locally; set VITE_BASE=/StayLantern-/ for GitHub Pages project hosting.
  base: process.env.VITE_BASE || '/',
  server: { fs: { allow: ['..'] } },
});
