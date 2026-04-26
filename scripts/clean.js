/*
 * Copyright 2019 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

const { readdirSync, rmSync } = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');

rmSync(path.join(rootDir, 'dist'), { force: true, recursive: true });

for (const entry of readdirSync(rootDir)) {
  if (/^boardgame\.io-.*\.tgz$/u.test(entry)) {
    rmSync(path.join(rootDir, entry), { force: true });
  }
}
