import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: true, proxy: { '/api': 'http://localhost:8080' } },
  // Objetivo amplio: funciona también en iPhones con iOS 14/15 (el valor por defecto de Vite 7 exige iOS 16+)
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 800, target: ['es2019', 'safari14', 'chrome87', 'firefox78', 'edge88'], cssTarget: ['safari14', 'chrome87'] },
});
