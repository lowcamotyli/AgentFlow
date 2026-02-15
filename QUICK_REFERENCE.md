# AgentFlow - Quick Reference

## 📍 Location
```
C:\Users\barto\Documents\AgenticFrameWork
```

## 🚀 Quick Start

```powershell
cd C:\Users\barto\Documents\AgenticFrameWork
code .
```

In VS Code:
1. Open Terminal
2. `cd agentflow-vscode`
3. `npm install`
4. `npm run compile`
5. Press `F5` to launch extension
6. `Ctrl+Shift+P` → "AgentFlow: New Task"

## 📋 Commands

| Command | What it does |
|---------|-------------|
| `AgentFlow: New Task` | Create new task |
| `AgentFlow: Generate Spec` | Claude Code generates spec |
| `AgentFlow: Implement` | Codex 5.3 implements code |
| `AgentFlow: Run Tests` | Manus runs tests |
| `AgentFlow: Review` | Claude Code reviews |

## 📁 Files

```
AgenticFrameWork/
├── .agent/              # Agent data
│   ├── config.yaml      # Settings
│   ├── tasks/           # Task files
│   └── templates/       # YAML templates
├── agentflow-vscode/    # VS Code extension
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       └── extension.ts
└── README.md
```

## 🤖 Agents

- **Claude Code**: Spec + review (subscription)
- **Codex 5.3**: Implementation (subscription)
- **Manus**: Automation (subscription)

**Monthly cost**: $0 (all subscriptions) ✅

## 📚 Documentation

- `README.md` - Overview
- `STATUS.md` - Current progress
- `QUICK_REFERENCE.md` - This file

---

**All files are in Documents - visible in Windows Explorer!** ✅
