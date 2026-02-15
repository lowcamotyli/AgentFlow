It looks like I need write permissions to the `.agent/tasks/` directory. Could you approve the file write permission so I can update TASK-016.yaml with the generated spec?

In the meantime, here's the completed specification for **TASK-016: Create Hello World Module**:

---

### Technical Approach

1. **Create `hello-world.js`** with a single exported `greet(name)` function
   - Default parameter: `function greet(name = 'World')`
   - Returns template literal: `` `Hello, ${name}!` ``
   - Exports via `module.exports = { greet }`
2. **Create `hello-world.test.js`** using Node.js built-in `assert` module (zero dependencies)
   - Import `greet` from `./hello-world.js`
   - Test cases: valid name, no argument (default), empty string edge case
   - Print pass/fail summary to stdout
3. No build step required — pure CommonJS JavaScript

### Acceptance Criteria (5)

1. `greet(name)` returns `'Hello, <name>!'` for any string input (e.g. `greet('World') === 'Hello, World!'`)
2. `greet()` called with no arguments returns `'Hello, World!'` as default
3. `hello-world.js` uses `module.exports` to export the greet function (CommonJS)
4. `hello-world.test.js` contains at least 3 test cases: normal input, default/missing input, empty string edge case
5. All tests pass when run with `node hello-world.test.js` (zero-dependency, uses `assert` module)

### Risk Level: **low**

### Affected Files
- `hello-world.js`
- `hello-world.test.js`

---

**Side note:** I also noticed the root cause bug from TASK-014/015 — in `agentflow-mcp/src/agents/claude-cli.ts:65-68`, the prompt string uses literal `\\n` (double-escaped) instead of actual newlines `\n`, which corrupts the YAML when passed to Claude CLI. That's why the auto-pipeline's spec generation keeps failing. Want me to fix that too?