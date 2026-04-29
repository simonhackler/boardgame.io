import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, transformWithEsbuild } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(root, 'src'),
  plugins: [jsAsJsx(), react()],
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
