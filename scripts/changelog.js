// Generates docs/CHANGELOG.md
// Run this right after the npm version command.

const { EOL } = require('node:os');
const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const changelogPath = path.join(
  rootDir,
  'docs',
  'documentation',
  'CHANGELOG.md',
);
const P = EOL + EOL;

const git = (args) =>
  execFileSync('git', args, {
    cwd: rootDir,
    encoding: 'utf8',
  }).trim();

const tags = git(['tag', '--sort=v:refname']).split(/\r?\n/u).filter(Boolean);
const CURRENT_TAG = tags.at(-1) ?? '';
const PREVIOUS_TAG = tags.at(-2) ?? '';

/** This is a “major” release if the version is 0.x.0 or x.0.0 */
const IS_MAJOR = /^v?(0\.\d+\.0|\d+.0.0)$/u.test(CURRENT_TAG);

/** Tests for a `feat` commit type. */
const isFeature = (s) => /feat(\([^)]+\))?:/u.test(s);
/** Tests for commit types that don’t need adding to the CHANGELOG (like `docs` or `chore`). */
const isUninformative = (s) =>
  /(test|style|chore|docs|ci)(\([\w-]+\))?:/u.test(s);
/** Tests if this commit just bumped the version (via `npm version`). */
const isVersionBump = (s) => /^\w+\s\d+\.\d+\.\d+$/u.test(s);

const range = PREVIOUS_TAG ? `${PREVIOUS_TAG}..` : 'HEAD';
const changes = git(['log', '--oneline', range])
  .split(EOL)
  .filter((line) => line && !isUninformative(line) && !isVersionBump(line));

/**
 * Format an array of commit details and concatenate into a string.
 * @param {string[]} commitLines
 */
const formatChanges = (commitLines) =>
  commitLines
    .map((line) =>
      line
        // Strip standalone commit types ('feat:', 'fix:', etc.)
        .replace(/[a-z]+: /u, '')
        // Format scoped commit types ('feat(foo):' => 'foo:', etc.)
        .replace(/[a-z]+\(([^)]+)\)/u, '$1')
        // Linkify commit refs.
        .replace(
          /^(\w+)/u,
          '* [[$1](https://github.com/boardgameio/boardgame.io/commit/$1)]',
        )
        // Linkify PR references.
        .replace(
          /\(#(\d{3,})\)/u,
          '([#$1](https://github.com/boardgameio/boardgame.io/pull/$1))',
        ),
    )
    .join(EOL);

const features = formatChanges(changes.filter((line) => isFeature(line)));
const others = formatChanges(changes.filter((line) => !isFeature(line)));

let notes = `${IS_MAJOR ? '## ' : '### '}${CURRENT_TAG}${P}`;
if (features.length > 0) notes += `#### Features${P}${features}${P}`;
if (others.length > 0) notes += `#### Bugfixes${P}${others}${P}`;

process.stdout.write(notes);

const existingChangelog = readFileSync(changelogPath, 'utf8');
writeFileSync(changelogPath, notes + existingChangelog);
