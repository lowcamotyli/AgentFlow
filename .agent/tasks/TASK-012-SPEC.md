I see — this is the **AgentFlow** project, an AI agent orchestration framework. But your task YAML is empty:

```yaml
type: task_spec
```

There's no task defined. Please provide the actual task you want me to spec out. For example:

```yaml
type: task_spec
title: Add retry logic to MCP server connections
description: When the MCP server drops a connection, the agent should automatically retry with exponential backoff.
```

Once you give me the task title/description, I'll generate a full spec with:
- **technical_approach** — architecture and implementation strategy
- **acceptance_criteria** — 3+ testable criteria
- **risk_level** — low/medium/high with justification
- **affected_files** — specific files that need changes

What's the task?