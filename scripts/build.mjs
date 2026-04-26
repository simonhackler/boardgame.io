import path from 'node:path';
import { builtinModules, createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');
const subpackages = require('../subpackages');

const watch = process.argv.includes('--watch');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const entries = Object.fromEntries(
  [
    ['main', path.resolve(root, 'packages/main.ts')],
    ...subpackages.map((name) => [name, path.resolve(root, `packages/${name}.ts`)]),
    ['server', path.resolve(root, 'packages/server.ts')],
  ]
);

const external = [
  ...new Set([
    ...builtinModules,
    ...builtinModules.map((name) => `node:${name}`),
    ...Object.keys(pkg.dependencies).filter((name) => name !== 'svelte'),
    'react',
    'socket.io-client',
  ]),
];

const baseConfig = {
  root,
  logLevel: 'silent',
  esbuild: {
    include: /\.[jt]sx?$/,
    loader: 'tsx',
  },
  plugins: [
    svelte({
      compilerOptions: {
        compatibility: {
          componentApi: 4,
        },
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
    minify: false,
    sourcemap: false,
    target: 'es2020',
    watch: watch ? {} : null,
  },
};

async function run() {
  await build({
    ...baseConfig,
    build: {
      ...baseConfig.build,
      emptyOutDir: true,
      lib: {
        entry: entries,
        formats: ['es'],
      },
      rollupOptions: {
        external,
        output: {
          dir: path.resolve(root, 'dist/esm'),
          format: 'es',
          entryFileNames: '[name].mjs',
          chunkFileNames: 'chunks/[name]-[hash].mjs',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
  });

  await build({
    ...baseConfig,
    build: {
      ...baseConfig.build,
      emptyOutDir: false,
      lib: {
        entry: entries,
        formats: ['cjs'],
      },
      rollupOptions: {
        external,
        output: {
          dir: path.resolve(root, 'dist/cjs'),
          format: 'cjs',
          exports: 'named',
          entryFileNames: '[name].js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
  });

  await build({
    ...baseConfig,
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      ...baseConfig.build,
      emptyOutDir: false,
      minify: 'esbuild',
      lib: {
        entry: path.resolve(root, 'packages/main.ts'),
        formats: ['umd'],
        name: 'BoardgameIO',
        fileName: () => 'boardgameio.min',
      },
      rollupOptions: {
        external,
        output: {
          globals: {
            react: 'React',
            'socket.io-client': 'io',
          },
        },
      },
      outDir: path.resolve(root, 'dist'),
    },
  });
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
