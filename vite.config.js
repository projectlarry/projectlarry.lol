import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

// Discord caches link previews by image URL, so give og.png a version that changes with its contents.
const ogVersion = () => ({
  name: 'og-version',
  transformIndexHtml(html) {
    try {
      const buf = fs.readFileSync(path.resolve(process.cwd(), 'public/og.png'));
      const v = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
      return html.replaceAll('/og.png"', `/og.png?v=${v}"`);
    } catch {
      return html;
    }
  },
});

export default defineConfig({
  // Relative asset paths work on GitHub Pages project sites and custom domains.
  base: './',
  plugins: [react(), ogVersion()],
  resolve: { alias: { '@': path.resolve(process.cwd(), './src') } },
});
