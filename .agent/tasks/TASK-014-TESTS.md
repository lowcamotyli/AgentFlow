Expanded the existing tests to use Node’s built-in `node:test` runner and cover more edge cases in `hello-world.test.js:1`. Added scenarios that confirm greetings for standard names, whitespace/punctuation preservation, and Unicode-safe behavior (`hello-world.test.js:5`, `hello-world.test.js:10`, `hello-world.test.js:15`). Strengthened error-path coverage by explicitly asserting the thrown `TypeError` for empty strings and a suite of non-string inputs (`hello-world.test.js:20`, `hello-world.test.js:26`).

Tests: `node --test hello-world.test.js`.

Next steps: 
1. Update `package.json` with a `test` script (e.g., `node --test hello-world.test.js`) if you want to integrate these into your usual workflow.
