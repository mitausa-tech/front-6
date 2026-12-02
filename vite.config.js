import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server na :3000 (ista adresa kao prije; WordPress CORS i testovi je očekuju).
// /api ide na server.js (:3001), kao što u produkciji isti Express poslužuje build i /api.
export default defineConfig({
  plugins: [react()],
  // Podmapa na hostingu: js/css/slike se učitavaju s /siladi/..., ne s korijena domene (mora se slagati s basename u index.jsx).
  base: '/siladi/',
  // Bootstrap 5 još koristi Sass @import i globalne funkcije; utišavamo samo ta poznata upozorenja.
  css: { preprocessorOptions: { scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function', 'mixed-decls'] } } },
  server: {
    port: 3000,
    strictPort: true,
    proxy: { '/api': { target: `http://localhost:${process.env.SERVER_PORT || 3001}`, changeOrigin: true } },
  },
  // `build/` ostaje izlazna mapa jer je poslužuje server.js. Bez source mapa (zadano), bez inline skripti (CSP).
  // SVG slike (placeholderi) ostaju zasebne datoteke: ne ulaze u JS paket i mogu se lijeno učitati.
  build: { outDir: 'build', sourcemap: false, assetsInlineLimit: (file) => (file.endsWith('.svg') ? false : undefined) },
});
