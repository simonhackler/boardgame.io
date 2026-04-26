/*
 * Copyright 2019 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

const subpackages = require('../subpackages');
const path = require('path');
const { mkdirSync, writeFileSync } = require('fs');

function packageJson(name) {
  const pkg = {
    name: `boardgame.io/${name}`,
    private: true,
    types: './index.d.ts',
    main: './index.js',
    module: './index.mjs',
    exports: {
      '.': {
        types: './index.d.ts',
        import: './index.mjs',
        require: './index.js',
      },
    },
  };

  return JSON.stringify(pkg, null, 2) + '\n';
}

function makeSubpackage(name) {
  const dir = path.resolve(__dirname, `../${name}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/package.json`, packageJson(name));
  writeFileSync(
    `${dir}/index.js`,
    `module.exports = { ...require('../dist/cjs/${name}.js') };\n`
  );
  writeFileSync(
    `${dir}/index.mjs`,
    `export * from '../dist/esm/${name}.mjs';\n`
  );
  writeFileSync(
    `${dir}/index.d.ts`,
    `export * from '../dist/types/packages/${name}';\n`
  );
}

[...subpackages, 'server'].forEach((name) => {
  makeSubpackage(name);
});
