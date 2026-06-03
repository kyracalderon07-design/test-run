import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
//
// The production build is configured to emit a single, dependency-free IIFE
// bundle (no ES-module `import`/`export`, no code-splitting). A post-build
// step (scripts/build-standalone.mjs) inlines that bundle + the CSS into one
// self-contained HTML file that runs by double-clicking — no server, no npm,
// no internet. The dev server (`npm run dev`) is unaffected.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
  build: {
    cssCodeSplit: false,
    assetsDir: '',
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
      },
    },
  },
});
