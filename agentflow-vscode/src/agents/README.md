# Agent Adapters

## Pattern
All adapters use: **Prompt file → Manual execution → Verification**

## ClaudeAdapter ✅
- `generateSpec()` - Creates prompt, waits for Claude Code
- `reviewChanges()` - Review prompt for Claude Code

## CodexAdapter ✅
- `implementSubtask()` - Implementation prompt for Codex 5.3
- `writeTests()` - Test writing prompt for Codex 5.3

## ManusAdapter ✅
- `runTests()` - Execute tests via terminal
- `createPR()` - Create PR via GitHub CLI

## Usage
```typescript
import { ClaudeAdapter } from './ClaudeAdapter';

const claude = new ClaudeAdapter();
await claude.generateSpec('task.yaml');
```

## Next Steps
1. Wire adapters to TaskManager
2. Add to extension.ts commands
3. Test end-to-end
