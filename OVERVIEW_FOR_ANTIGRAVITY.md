# AgentFlow - Project Overview for Antigravity

## 🎯 What is this project?

VS Code extension that orchestrates AI agents (Claude Code, Codex 5.3, Manus) to automate software development.

## 📊 Current State

**Code**: 100% ✅  
**Integration**: 100% ✅  
**Testing**: 0% ⏳ ← **YOU DO THIS**

## 🎯 Your Goal

Make the extension work. Test it. Report results.

**Time**: 15 minutes  
**Difficulty**: Easy (just follow steps)

## 📖 Where to Start

### Option 1: Detailed (Recommended)
Read `ANTIGRAVITY_PLAN.md` - Complete guide with context, troubleshooting, examples

### Option 2: Quick
Read `ANTIGRAVITY_START.md` - Just the checklist

### Option 3: Template
Use `ANTIGRAVITY_REPORT_TEMPLATE.md` to report what you did

## 🗺️ File Map

```
📄 ANTIGRAVITY_PLAN.md          ← START HERE (full guide)
📄 ANTIGRAVITY_START.md         ← Quick checklist
📄 ANTIGRAVITY_REPORT_TEMPLATE.md  ← Report results here
📄 README.md                    ← This file
📄 STATUS.md                    ← Progress tracker
📄 SETUP.md                     ← User setup guide
```

## 🎯 Success Definition

Extension works when:
1. You press F5 → New window opens
2. You run "AgentFlow: New Task" → YAML file created
3. You run "AgentFlow: Generate Spec" → Prompt file created

**That's it!** If these 3 work → SUCCESS! 🎉

## 🧠 Key Concepts (Quick)

**Agent**: AI tool (Claude Code, Codex 5.3, Manus)  
**Adapter**: Code that integrates an agent into VS Code  
**TaskManager**: Coordinates agents to execute workflow  
**Extension**: VS Code plugin that provides commands

## 📁 Where Are Things?

**Code you'll work with**:
- `.vscode/launch.json` ← CREATE THIS (Task 1)
- `agentflow-vscode/` ← RUN npm install HERE (Task 2-3)

**Code that's done** (don't modify):
- `agentflow-vscode/src/agents/` ← Agent adapters
- `agentflow-vscode/src/orchestrator/` ← TaskManager
- `agentflow-vscode/src/extension.ts` ← Entry point

**Data folders** (created automatically):
- `.agent/tasks/` ← Task YAML files go here
- `.agent/evidence/` ← Test results
- `.agent/reviews/` ← Code reviews

## 🚀 The 6 Tasks (Preview)

1. Create `.vscode/launch.json` (2 min)
2. Run `npm install` (3 min)
3. Run `npm run compile` (2 min)
4. Press F5 to launch (1 min)
5. Test "Create Task" command (5 min)
6. Test "Generate Spec" command (2 min)

**Total**: 15 minutes

## ✅ What Success Looks Like

After Task 5:
```
📁 .agent/tasks/
  └── TASK-001.yaml ✅ (this file proves it works!)
```

After Task 6:
```
📄 TASK-001-PROMPT-spec.md ✅ (this file proves it works!)
```

## 🆘 If Something Goes Wrong

**ANTIGRAVITY_PLAN.md** has a Troubleshooting section with solutions for:
- npm install fails
- TypeScript compile errors
- F5 doesn't launch
- Commands don't appear
- etc.

## 📊 After You Finish

1. Fill in `ANTIGRAVITY_REPORT_TEMPLATE.md`
2. Update `STATUS.md` to say "Testing: 100%"
3. Celebrate! 🎉

## 🎓 Why This Matters

This is the foundation for automating:
- Feature implementation
- Test generation
- Code review
- PR creation
- Deployment

All with AI agents, minimal human time.

**Once this works → you can build features in 30 min instead of 4 hours!**

---

**Ready?** Open `ANTIGRAVITY_PLAN.md` and start Task 1! 🚀

**Questions?** Everything is explained in the plan.

**Stuck?** Check Troubleshooting section.

**Done?** Report in `ANTIGRAVITY_REPORT_TEMPLATE.md`

---

**You got this!** 💪
