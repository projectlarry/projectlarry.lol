import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  // Relative asset paths work on GitHub Pages project sites and custom domains.
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(process.cwd(), './src') } },
});
