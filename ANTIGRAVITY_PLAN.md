# ANTIGRAVITY - Complete Plan

**Project**: AgentFlow  
**Location**: `C:\Users\barto\Documents\AgenticFrameWork`  
**Your role**: Finish integration, test the extension

---

## 🎯 PROJECT CONTEXT

AgentFlow is an AI agent orchestration framework for VS Code that automates development workflow:

**Human** creates task → **Claude Code** generates spec → **Codex 5.3** implements → **Manus** runs tests → **Claude Code** reviews → **Manus** creates PR

**Key principle**: All agents use **subscriptions** (zero API cost)

**Pattern**: Agent creates prompt file → Human runs the tool manually → Agent verifies results

---

## 📁 CURRENT PROJECT STRUCTURE

```
C:\Users\barto\Documents\AgenticFrameWork/
├── .agent/
│   ├── config.yaml              ✅ Agent settings
│   ├── tasks/                   ✅ Empty, ready
│   ├── evidence/                ✅ Empty, ready
│   ├── reviews/                 ✅ Empty, ready
│   └── templates/
│       └── task-template.yaml   ✅
│
├── agentflow-vscode/            ← YOUR WORKSPACE
│   ├── package.json             ✅ VS Code manifest
│   ├── tsconfig.json            ✅ TypeScript config
│   └── src/
│       ├── agents/
│       │   ├── ClaudeAdapter.ts     ✅ Claude Code integration
│       │   ├── CodexAdapter.ts      ✅ Codex 5.3 integration
│       │   ├── ManusAdapter.ts      ✅ Manus.im integration
│       │   └── README.md            ✅ Docs
│       ├── orchestrator/
│       │   ├── TaskManager.ts       ✅ Task CRUD + workflow
│       │   └── AgentRouter.ts       ✅ Routing logic
│       ├── views/                   (empty - future)
│       └── extension.ts             ✅ VS Code entry point
│
├── .vscode/                     ❌ MISSING - YOU CREATE THIS
│   └── launch.json              ❌ TASK 1
│
├── README.md                    ✅
├── STATUS.md                    ✅
├── QUICK_REFERENCE.md           ✅
└── SETUP.md                     ✅
```

---

## ✅ WHAT'S ALREADY DONE

### 1. Agent Adapters (100%)
All 3 adapters implemented with the same pattern:
```typescript
// Pattern: Prompt file → Manual execution → Verify
async method(input: string): Promise<void> {
    // 1. Create prompt file
    fs.writeFileSync(promptPath, prompt, 'utf-8');
    
    // 2. Open in VS Code
    const doc = await vscode.workspace.openTextDocument(promptPath);
    await vscode.window.showTextDocument(doc);
    
    // 3. Wait for user to run tool
    await vscode.window.showInformationMessage(
        'Run [Tool Name]. Click when done.',
        { modal: true },
        'Done'
    );
}
```

**ClaudeAdapter**: `generateSpec()`, `reviewChanges()`  
**CodexAdapter**: `implementSubtask()`, `writeTests()`  
**ManusAdapter**: `runTests()`, `createPR()`

### 2. TaskManager (100%)
Manages task lifecycle:
- `createTask(title, description)` - Creates YAML in `.agent/tasks/`
- `generateSpec(taskFile)` - Delegates to ClaudeAdapter
- `implementSubtask(subtaskFile)` - Delegates to CodexAdapter
- `runTests(command)` - Delegates to ManusAdapter
- `reviewChanges(taskId, diff)` - Delegates to ClaudeAdapter
- `createPR(taskId, branch)` - Delegates to ManusAdapter
- `listTasks()` - Returns all tasks

### 3. Extension Commands (80%)
5 commands registered in `extension.ts`:
- `agentflow.createTask` ✅ Full implementation
- `agentflow.generateSpec` ✅ Full implementation
- `agentflow.implementTask` ⚠️ Placeholder
- `agentflow.runTests` ✅ Full implementation
- `agentflow.reviewChanges` ⚠️ Placeholder

---

## 🎯 YOUR TASKS (15 minutes total)

### TASK 1: Create .vscode/launch.json (2 min)

**Why**: VS Code needs this to debug/run the extension

**Action**: Create file at project root (same level as agentflow-vscode/)

**Path**: `C:\Users\barto\Documents\AgenticFrameWork\.vscode\launch.json`

**Content**:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Run Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": [
        "--extensionDevelopmentPath=${workspaceFolder}/agentflow-vscode"
      ],
      "outFiles": [
        "${workspaceFolder}/agentflow-vscode/out/**/*.js"
      ],
      "preLaunchTask": "npm: compile"
    }
  ]
}
```

**Verification**: File exists at `.vscode\launch.json`

---

### TASK 2: Install Dependencies (3 min)

**Action**: Open PowerShell in `agentflow-vscode/` folder

```powershell
cd C:\Users\barto\Documents\AgenticFrameWork\agentflow-vscode
npm install
```

**Expected output**:
```
added 145 packages in 15s
```

**Verification**: 
- `node_modules/` folder created
- `package-lock.json` created

---

### TASK 3: Compile TypeScript (2 min)

**Action**: Same PowerShell window

```powershell
npm run compile
```

**Expected output**:
```
> agentflow@1.0.0 compile
> tsc -p ./
```

**Verification**: 
- `out/` folder created with compiled `.js` files
- Check: `out/extension.js` exists
- Check: `out/agents/ClaudeAdapter.js` exists

---

### TASK 4: Launch Extension (1 min)

**Action**: 

1. Open VS Code:
```powershell
cd ..
code .
```

2. In VS Code, press **F5** (or Debug → Start Debugging)

**Expected**: New window opens titled **"[Extension Development Host]"**

**If error**: Check `launch.json` path is correct

---

### TASK 5: Test "Create Task" Command (5 min)

**Action**: In the Extension Development Host window:

1. Press **Ctrl+Shift+P** (Command Palette)
2. Type: `AgentFlow: New Task`
3. Press Enter
4. Enter task title: `Test Authentication`
5. Enter description: `Add JWT authentication middleware`
6. Click OK

**Expected Results**:

✅ Notification: "Task TASK-001 created!"  
✅ File opens: `TASK-001.yaml`  
✅ File location: `.agent/tasks/TASK-001.yaml`  
✅ File contains:
```yaml
type: task_spec
version: "1.0"
task_id: "TASK-001"
title: "Test Authentication"
status: "CREATED"
```

---

### TASK 6: Test "Generate Spec" Command (2 min)

**Action**: In Extension Development Host:

1. Press **Ctrl+Shift+P**
2. Type: `AgentFlow: Generate Spec`
3. Select: `TASK-001 - Test Authentication`
4. Click OK

**Expected Results**:

✅ New file opens: `TASK-001-PROMPT-spec.md`  
✅ Contains instructions for Claude Code  
✅ Modal appears: "Run Claude Code. Click when done."

**Don't actually run Claude Code yet** - just verify the prompt file is created.

Click "Done" to dismiss.

---

## ✅ SUCCESS CRITERIA

After completing all 6 tasks, you should have:

- [x] `.vscode/launch.json` exists
- [x] `node_modules/` folder exists
- [x] `out/` folder with compiled JS
- [x] Extension launches (F5 works)
- [x] "Create Task" command works
- [x] Task YAML file created in `.agent/tasks/`
- [x] "Generate Spec" command creates prompt file

**If all checked**: ✅ Extension is working! Framework is ready!

---

## 🆘 TROUBLESHOOTING

### Problem: npm install fails

**Solution**:
```powershell
# Check Node.js version
node --version  # Should be 18+

# Clear cache
npm cache clean --force
npm install
```

### Problem: TypeScript compile errors

**Solution**:
```powershell
# Install TypeScript globally
npm install -g typescript

# Try compile again
npm run compile
```

### Problem: F5 doesn't launch extension

**Solution**:
1. Check `.vscode/launch.json` exists at **project root** (not inside agentflow-vscode/)
2. Check path in launch.json: `${workspaceFolder}/agentflow-vscode`
3. Restart VS Code
4. Try F5 again

### Problem: Command palette doesn't show AgentFlow commands

**Solution**:
1. Check Extension Development Host window is active
2. Try reloading: Ctrl+Shift+P → "Developer: Reload Window"
3. Check console for errors: Help → Toggle Developer Tools

---

## 📊 TIME ESTIMATE

| Task | Time | Cumulative |
|------|------|------------|
| Create launch.json | 2 min | 2 min |
| npm install | 3 min | 5 min |
| npm compile | 2 min | 7 min |
| Launch extension | 1 min | 8 min |
| Test create task | 5 min | 13 min |
| Test generate spec | 2 min | **15 min** |

**Total**: 15 minutes to fully working extension!

---

## 🚀 AFTER SUCCESS

Once all tests pass, the extension is ready for:

1. **Real workflow testing**: Create actual tasks
2. **Agent integration**: Use Claude Code, Codex 5.3 in real scenarios
3. **Documentation**: Update STATUS.md with results
4. **Next features**: Add more commands, polish UI

---

## 📝 NOTES

- **Windows paths**: Use `\` in paths, but `${workspaceFolder}/` works in JSON
- **Terminal**: Use PowerShell (not CMD or bash)
- **VS Code**: Make sure you open the **parent folder** (AgenticFrameWork), not agentflow-vscode/
- **F5**: Must be pressed in the **main VS Code window**, not Extension Development Host

---

## ✨ FINAL CHECKLIST

Before you finish, verify:

```
✅ launch.json created
✅ npm install completed
✅ TypeScript compiled (out/ folder exists)
✅ Extension launches (F5)
✅ Task created successfully
✅ Prompt file generated successfully
✅ No console errors
```

**If all ✅**: Post results in STATUS.md and celebrate! 🎉

**Status after your work**: MVP-1 Complete (70% → 90%)

---

**Good luck! You're 15 minutes away from a working AI agent framework!** 🚀
