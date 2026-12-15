import { defineConfig } from 'vite'
export default defineConfig({
  root: 'app',
  base: './',
  build: { target: 'es2020', outDir: '../dist', assetsDir: 'pack', emptyOutDir: true },
  server: { fs: { strict: true } },
})
