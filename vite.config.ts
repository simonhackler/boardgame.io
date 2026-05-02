import path from 'node:path';
import { builtinModules, createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');
const subpackages = require('./subpackages.js');

const root = path.dirname(fileURLToPath(import.meta.url));
const bundledDependencies = new Set(['@kaifronsdal/svelte-json-viewer']);

const entries = Object.fromEntries([
  ['main', path.resolve(root, 'packages/main.ts')],
  ...subpackages.map((name: string) => [
    name,
    path.resolve(root, `packages/${name}.ts`),
  ]),
  ['server', path.resolve(root, 'packages/server.ts')],
]);

const external = [
  ...new Set([
    ...builtinModules,
    ...builtinModules.map((name) => `node:${name}`),
    ...Object.keys(pkg.dependencies).filter(
      (name) => name !== 'svelte' && !bundledDependencies.has(name),
    ),
    'react',
    'socket.io-client',
  ]),
];

export default defineConfig({
  root,
  esbuild: {
    include: /\.[jt]sx?$/,
    loader: 'tsx',
  },
  plugins: [
    svelte({
      compilerOptions: {
        runes: true,
      },
      emitCss: false,
      extensions: ['.svelte'],
    }),
  ],
  resolve: {
    conditions: ['svelte'],
  },
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    minify: false,
    outDir: path.resolve(root, 'dist'),
    sourcemap: false,
    target: 'es2020',
    lib: {
      entry: entries,
      formats: ['es'],
    },
    rollupOptions: {
      external,
      output: {
        format: 'es',
        entryFileNames: 'esm/[name].mjs',
        chunkFileNames: 'esm/chunks/[name]-[hash].mjs',
        assetFileNames: 'esm/assets/[name]-[hash][extname]',
      },
    },
  },
});
