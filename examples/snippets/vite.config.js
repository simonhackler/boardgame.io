import path from 'node:path';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, transformWithEsbuild } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.join(root, 'src');
const input = Object.fromEntries(
  readdirSync(srcRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => [entry.name, path.join(srcRoot, entry.name, 'index.html')]),
);

export default defineConfig({
  root: srcRoot,
  base: '/documentation/snippets/',
  plugins: [
    jsAsJsx(),
    react(),
    svelte({
      compilerOptions: {
        runes: true,
      },
    }),
  ],
  resolve: {
    alias: [
      {
        find: /^boardgame\.io\/(.+)$/,
        replacement: path.resolve(root, '../../dist/esm/$1.mjs'),
      },
      {
        find: 'boardgame.io',
        replacement: path.resolve(root, '../../dist/esm/main.mjs'),
      },
    ],
  },
  build: {
    outDir: path.join(root, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input,
    },
  },
});

function jsAsJsx() {
  return {
    name: 'js-as-jsx',
    enforce: 'pre',
    transform(code, id) {
      if (!id.match(/src\/.*\.js$/)) return null;
      return transformWithEsbuild(code, id, {
        loader: 'jsx',
        jsx: 'automatic',
      });
    },
  };
}
