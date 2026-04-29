import react from '@vitejs/plugin-react';
import { defineConfig, transformWithEsbuild } from 'vite';

export default defineConfig({
  plugins: [jsAsJsx(), react()],
  test: {
    environment: 'jsdom',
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
