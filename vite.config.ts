import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    {
      name: 'readyroom-prod-csp',
      transformIndexHtml(html) {
        if (mode !== 'production') return html;
        return html.replace(
          "script-src 'self' 'unsafe-inline' 'unsafe-eval';",
          "script-src 'self';"
        );
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
  },
}));
