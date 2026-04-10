# Changes

- Refreshed a broad set of dependency versions in `package.json` and regenerated `package-lock.json`.
- Upgraded `@koa/cors` to `5.0.0` and `nodemon` to `3.1.14`.
- Removed the unused `rollup-plugin-node-builtins` dependency.
- Added an override for `serialize-javascript` so `rollup-plugin-terser` resolves to `7.0.5`.
- Reduced `npm audit` findings from 41 total issues to 27, including a drop from 13 high-severity findings to 4.

# Verification

- `npm run lint` passed.
- `npm run build` passed.
- `npm test` was mostly green, but server tests that bind sockets failed in the sandbox with `listen EPERM`, so the remaining failures are environment-related rather than dependency-resolution regressions.

# Recommended Next Changes

- Completed: replaced `react-cookies` with a small local cookie helper in the lobby UI, removing the package’s unresolved `cookie` vulnerability from the dependency graph.
- Replace or remove `koa-socket-2`, which still pins vulnerable `socket.io`, `engine.io`, `ws`, and `socket.io-parser` versions.
- Modernize the docs toolchain away from `docsify-cli` / legacy `docsify`, which still pulls vulnerable `marked`, `dompurify`, and `got` transitive dependencies.
- Plan a Jest and Svelte test-stack upgrade, since `jest@27` and `svelte@3` still account for a large share of the remaining audit findings.
