'use strict';

const { spawnSync } = require('node:child_process');

function readStdin() {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    input += chunk;
  });
  process.stdin.on('end', () => {
    let payload = {};

    if (input.trim()) {
      try {
        payload = JSON.parse(input);
      } catch {
        payload = {};
      }
    }

    run(payload);
  });
}

function writeJson(value) {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

function run(payload) {
  const result = spawnSync('npm', ['run', 'test'], {
    cwd: payload.cwd || process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  });

  if (result.stdout) {
    process.stderr.write(result.stdout);
  }

  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  if (result.status === 0) {
    writeJson({ continue: true });
    return;
  }

  if (payload.stop_hook_active) {
    writeJson({
      continue: false,
      stopReason: 'npm test failed after one Stop-hook continuation.',
      systemMessage:
        'Repo tests still fail after the automatic continuation pass.',
    });
    return;
  }

  writeJson({
    decision: 'block',
    reason:
      'npm run test failed. Review the failures, fix them, and run the test suite again before stopping.',
  });
}

readStdin();
