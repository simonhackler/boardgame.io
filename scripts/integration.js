const { renameSync, rmSync } = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const integrationDir = path.join(rootDir, 'integration');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const run = (args, cwd) => {
  execFileSync(npmCommand, args, {
    cwd,
    env: process.env,
    stdio: 'inherit',
  });
};

const runAndCapture = (args, cwd) =>
  execFileSync(npmCommand, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
  })
    .trim()
    .split(/\r?\n/u)
    .at(-1);

rmSync(path.join(rootDir, 'dist'), { force: true, recursive: true });
const packed = runAndCapture(['pack'], rootDir);

renameSync(path.join(rootDir, packed), path.join(integrationDir, packed));
rmSync(path.join(integrationDir, 'node_modules'), {
  force: true,
  recursive: true,
});

run(['install'], integrationDir);
run(['install', `./${packed}`], integrationDir);
rmSync(path.join(integrationDir, packed), { force: true });

run(['test'], integrationDir);
run(['run', 'build'], integrationDir);
