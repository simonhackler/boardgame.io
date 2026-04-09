# Changes

- Added a Jest setup file to polyfill `TextEncoder` and `TextDecoder`.
- Registered the setup file in Jest config so server tests can import `koa-body` correctly.
- Reran lint and the full test suite successfully.
