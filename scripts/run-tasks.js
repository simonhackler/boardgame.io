const { spawn } = require('node:child_process');

const [, , mode, ...tasks] = process.argv;

if (!['parallel'].includes(mode) || tasks.length === 0) {
  console.error('Usage: node scripts/run-tasks.js parallel <task> [task...]');
  process.exit(1);
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = new Set();
let shuttingDown = false;

const stopChildren = (signal = 'SIGTERM') => {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
};

const exitWithCode = (code) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  stopChildren();
  process.exit(code);
};

process.on('SIGINT', () => exitWithCode(130));
process.on('SIGTERM', () => exitWithCode(143));

let completed = 0;

for (const task of tasks) {
  const child = spawn(npmCommand, ['run', task], {
    env: process.env,
    stdio: 'inherit',
  });

  children.add(child);

  child.on('exit', (code, signal) => {
    children.delete(child);

    if (shuttingDown) {
      return;
    }

    if (signal) {
      exitWithCode(1);
      return;
    }

    if (code !== 0) {
      exitWithCode(code ?? 1);
      return;
    }

    completed += 1;

    if (completed === tasks.length) {
      process.exit(0);
    }
  });

  child.on('error', () => {
    children.delete(child);
    exitWithCode(1);
  });
}
