import { defineConfig } from 'vite'
import names from './app/src/characters/cast.json'
import { pinyin } from 'pinyin-pro'
export default defineConfig({
  define: {
    __SPELLINGS__: JSON.stringify(names.map((name) => pinyin(name, { type: 'array', toneType: 'none' }))),
  },

  root: 'app',
  base: './',
  build: { target: 'es2020', outDir: '../dist', assetsDir: 'pack', emptyOutDir: true },
  server: { fs: { strict: true } },
})
