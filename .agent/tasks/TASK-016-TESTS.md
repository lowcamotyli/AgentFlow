**Tests Added**
- `hello-world.test.js:1` now uses Node’s built-in `node:test` runner with strict assertions so failures surface cleanly without maintaining a custom harness.
- `hello-world.test.js:5-34` expanded coverage for greet(): explicit name, implicit default, empty string handling, coercion of non-string values (number + custom `toString`), and preservation of whitespace/punctuation including the trailing exclamation point.

**Next Steps**
- Run `node hello-world.test.js` to verify in your environment (already executed here and currently green).
