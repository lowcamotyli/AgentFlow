- Reworked the suite to use Node’s native test runner and broadened coverage for whitespace handling plus a matrix of invalid inputs, ensuring both the happy path and error paths are verified (`hello-world.test.js:1-31`).
- Tests: `node --test hello-world.test.js`.

Next step: 1) Wire `node --test` into whatever task runner/CI you’re using so these checks run automatically.
