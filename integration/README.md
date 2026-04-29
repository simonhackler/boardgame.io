# boardgame.io integration fixture

This app is used by `npm run test:integration` in the repository root. The
script packs the local `boardgame.io` package, installs it into this fixture,
runs the Vitest smoke test, and verifies the Vite production build.
