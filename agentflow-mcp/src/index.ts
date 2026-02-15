#!/usr/bin/env node

import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { exec } from "child_process";
import * as gemini from "./agents/gemini.js";
import * as claudeCli from "./agents/claude-cli.js";
import * as codexCli from "./agents/codex-cli.js";
import * as manus from "./agents/manus.js";

// ── Configuration ──────────────────────────────────────────────────────────
const WORKSPACE_ROOT = process.env.AGENTFLOW_WORKSPACE
    || path.resolve(process.cwd());

const AGENT_DIR = path.join(WORKSPACE_ROOT, ".agent");
const TASKS_DIR = path.join(AGENT_DIR, "tasks");

// ── Helpers ────────────────────────────────────────────────────────────────

function ensureDirectories(): void {
    for (const dir of [AGENT_DIR, TASKS_DIR]) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
}

function extractField(yaml: string, field: string): string {
    const match = yaml.match(new RegExp(`${field}:\\s*"(.+?)"`));
    return match ? match[1] : "";
}

interface Task {
    task_id: string;
    title: string;
    status: string;
    created_at: string;
    created_by: string;
    filePath: string;
}

function listAllTasks(): Task[] {
    if (!fs.existsSync(TASKS_DIR)) return [];

    return fs
        .readdirSync(TASKS_DIR)
        .filter((f) => f.endsWith(".yaml") && f.startsWith("TASK-"))
        .map((f) => {
            const filePath = path.join(TASKS_DIR, f);
            const content = fs.readFileSync(filePath, "utf-8");
            return {
                task_id: f.replace(".yaml", ""),
                title: extractField(content, "title"),
                status: extractField(content, "status"),
                created_at: extractField(content, "created_at"),
                created_by: "human",
                filePath,
            };
        });
}

function nextTaskId(): string {
    const tasks = listAllTasks();
    const maxId =
        tasks.length > 0
            ? Math.max(
                ...tasks.map((t) => parseInt(t.task_id.replace("TASK-", ""), 10))
            )
            : 0;
    return `TASK-${String(maxId + 1).padStart(3, "0")}`;
}

// ── MCP Server ─────────────────────────────────────────────────────────────

const server = new McpServer({
    name: "agentflow",
    version: "1.0.0",
});

// ── Tool: create_task ──────────────────────────────────────────────────────

server.tool(
    "create_task",
    "Create a new AgentFlow task. Returns the created task YAML content and metadata.",
    {
        title: z.string().describe("Short title for the task"),
        description: z.string().describe("Detailed description of what needs to be done"),
    },
    async ({ title, description }) => {
        ensureDirectories();
        const taskId = nextTaskId();
        const timestamp = new Date().toISOString();
        const filePath = path.join(TASKS_DIR, `${taskId}.yaml`);

        const yaml = `type: task_spec
version: "1.0"
task_id: "${taskId}"
title: "${title}"
status: "CREATED"
created_at: "${timestamp}"
created_by: "agent"

spec:
  description: |
    ${description}
  
  acceptance_criteria: []
  technical_approach: ""
  affected_files: []
  risk_level: ""

subtasks: []
`;

        fs.writeFileSync(filePath, yaml, "utf-8");

        return {
            content: [
                {
                    type: "text" as const,
                    text: `✅ Task ${taskId} created at ${filePath}\n\n${yaml}`,
                },
            ],
        };
    }
);

// ── Tool: list_tasks ───────────────────────────────────────────────────────

server.tool(
    "list_tasks",
    "List all AgentFlow tasks with their status.",
    {},
    async () => {
        ensureDirectories();
        const tasks = listAllTasks();

        if (tasks.length === 0) {
            return {
                content: [{ type: "text" as const, text: "No tasks found." }],
            };
        }

        const summary = tasks
            .map((t) => `• ${t.task_id}: ${t.title} [${t.status}]`)
            .join("\n");

        return {
            content: [
                {
                    type: "text" as const,
                    text: `Found ${tasks.length} task(s):\n\n${summary}`,
                },
            ],
        };
    }
);

// ── Tool: get_task ─────────────────────────────────────────────────────────

server.tool(
    "get_task",
    "Get the full YAML content of a specific task.",
    {
        task_id: z.string().describe("Task ID, e.g. TASK-001"),
    },
    async ({ task_id }) => {
        const filePath = path.join(TASKS_DIR, `${task_id}.yaml`);

        if (!fs.existsSync(filePath)) {
            return {
                content: [
                    { type: "text" as const, text: `❌ Task ${task_id} not found.` },
                ],
                isError: true,
            };
        }

        const content = fs.readFileSync(filePath, "utf-8");
        return {
            content: [{ type: "text" as const, text: content }],
        };
    }
);

// ── Tool: update_task_status ───────────────────────────────────────────────

server.tool(
    "update_task_status",
    "Update the status of an existing task.",
    {
        task_id: z.string().describe("Task ID, e.g. TASK-001"),
        status: z
            .enum([
                "CREATED",
                "SPEC_READY",
                "IN_PROGRESS",
                "TESTING",
                "REVIEW",
                "DONE",
                "BLOCKED",
            ])
            .describe("New status for the task"),
    },
    async ({ task_id, status }) => {
        const filePath = path.join(TASKS_DIR, `${task_id}.yaml`);

        if (!fs.existsSync(filePath)) {
            return {
                content: [
                    { type: "text" as const, text: `❌ Task ${task_id} not found.` },
                ],
                isError: true,
            };
        }

        let content = fs.readFileSync(filePath, "utf-8");
        content = content.replace(/status:\s*"[^"]*"/, `status: "${status}"`);
        fs.writeFileSync(filePath, content, "utf-8");

        return {
            content: [
                {
                    type: "text" as const,
                    text: `✅ Task ${task_id} status updated to "${status}"`,
                },
            ],
        };
    }
);

// ── Tool: generate_spec ────────────────────────────────────────────────────

server.tool(
    "generate_spec",
    "Generate a specification prompt file for a task. Returns the prompt content that should be sent to an AI agent for spec generation.",
    {
        task_id: z.string().describe("Task ID to generate spec for, e.g. TASK-001"),
    },
    async ({ task_id }) => {
        const taskFilePath = path.join(TASKS_DIR, `${task_id}.yaml`);

        if (!fs.existsSync(taskFilePath)) {
            return {
                content: [
                    { type: "text" as const, text: `❌ Task ${task_id} not found.` },
                ],
                isError: true,
            };
        }

        const taskContent = fs.readFileSync(taskFilePath, "utf-8");
        const promptPath = path.join(
            TASKS_DIR,
            `${task_id}-PROMPT-spec.md`
        );

        const prompt = `# Generate Specification for ${task_id}

## Task YAML

\`\`\`yaml
${taskContent}
\`\`\`

## Instructions

Read the task above and fill in:
- **technical_approach**: How to implement this task
- **acceptance_criteria**: List of testable criteria  
- **risk_level**: low / medium / high
- **affected_files**: List of files that need changes

Return the updated YAML with all fields filled in.
`;

        fs.writeFileSync(promptPath, prompt, "utf-8");

        // Update task status to SPEC_READY
        let updatedContent = taskContent.replace(
            /status:\s*"[^"]*"/,
            `status: "SPEC_READY"`
        );
        fs.writeFileSync(taskFilePath, updatedContent, "utf-8");

        return {
            content: [
                {
                    type: "text" as const,
                    text: `✅ Spec prompt created at ${promptPath}\n\nTask status updated to SPEC_READY.\n\n---\n\n${prompt}`,
                },
            ],
        };
    }
);

// ── Tool: run_pipeline ─────────────────────────────────────────────────────
// 🚀 THE ORCHESTRATOR — one call does everything

server.tool(
    "run_pipeline",
    "🚀 FULL PIPELINE: Create task → Generate spec → Return implementation instructions. " +
    "Call this ONE tool and it will orchestrate the entire workflow automatically. " +
    "After you finish implementing, call 'complete_task' to close the loop.",
    {
        title: z.string().describe("Short title for the task"),
        description: z.string().describe("Detailed description of what needs to be done"),
        affected_files: z.array(z.string()).optional().describe("Optional list of files that will be affected"),
        risk_level: z.enum(["low", "medium", "high"]).optional().describe("Risk level of the change"),
        test_command: z.string().optional().describe("Command to run tests, e.g. 'npm test'"),
    },
    async ({ title, description, affected_files, risk_level, test_command }) => {
        ensureDirectories();

        // ── Step 1: Create Task ──
        const taskId = nextTaskId();
        const timestamp = new Date().toISOString();
        const taskFilePath = path.join(TASKS_DIR, `${taskId}.yaml`);

        const affectedFilesYaml = affected_files && affected_files.length > 0
            ? affected_files.map(f => `    - "${f}"`).join("\n")
            : "  []";

        const yaml = `type: task_spec
version: "1.0"
task_id: "${taskId}"
title: "${title}"
status: "IN_PROGRESS"
created_at: "${timestamp}"
created_by: "agent"

spec:
  description: |
    ${description}
  
  acceptance_criteria:
    - "Implementation matches description"
    - "No regressions introduced"
${test_command ? `    - "Tests pass: ${test_command}"` : ""}
  technical_approach: "AI-assisted implementation via MCP pipeline"
  affected_files:
${affectedFilesYaml}
  risk_level: "${risk_level || "medium"}"

subtasks: []
`;

        fs.writeFileSync(taskFilePath, yaml, "utf-8");

        // ── Step 2: Generate Spec Prompt ──
        const specPromptPath = path.join(TASKS_DIR, `${taskId}-PROMPT-spec.md`);
        const specPrompt = `# Specification for ${taskId}: ${title}

## Description
${description}

## Affected Files
${affected_files ? affected_files.map(f => `- \`${f}\``).join("\n") : "- To be determined by agent"}

## Risk Level
${risk_level || "medium"}

## Acceptance Criteria
- Implementation matches the description above
- No regressions introduced
${test_command ? `- Tests pass: \`${test_command}\`` : ""}
`;
        fs.writeFileSync(specPromptPath, specPrompt, "utf-8");

        // ── Step 3: Generate Implementation Prompt ──
        const implPromptPath = path.join(TASKS_DIR, `${taskId}-PROMPT-implement.md`);
        const implPrompt = `# Implementation Instructions for ${taskId}: ${title}

## What to do
${description}

## Files to modify
${affected_files ? affected_files.map(f => `- \`${f}\``).join("\n") : "- Determine based on the description above"}

## Constraints
- Risk level: ${risk_level || "medium"}
- Follow existing code patterns and conventions
- Add comments where logic is non-obvious

## When done
After implementing, call the \`complete_task\` tool with:
- task_id: "${taskId}"
- summary: A brief description of what you changed
${test_command ? `- test_command: "${test_command}"` : ""}
`;
        fs.writeFileSync(implPromptPath, implPrompt, "utf-8");

        // ── Step 4: Create Pipeline Log ──
        const logPath = path.join(TASKS_DIR, `${taskId}-pipeline.log`);
        const log = `[${timestamp}] Pipeline started for ${taskId}: ${title}
[${timestamp}] Task YAML created: ${taskFilePath}
[${timestamp}] Spec prompt created: ${specPromptPath}
[${timestamp}] Implementation prompt created: ${implPromptPath}
[${timestamp}] Status: IN_PROGRESS — waiting for agent to implement
`;
        fs.writeFileSync(logPath, log, "utf-8");

        // ── Return everything the agent needs ──
        return {
            content: [
                {
                    type: "text" as const,
                    text: [
                        `🚀 Pipeline started for ${taskId}: "${title}"`,
                        ``,
                        `## Files Created`,
                        `- Task: \`${taskFilePath}\``,
                        `- Spec: \`${specPromptPath}\``,
                        `- Instructions: \`${implPromptPath}\``,
                        `- Log: \`${logPath}\``,
                        ``,
                        `## Your Instructions`,
                        ``,
                        description,
                        ``,
                        affected_files && affected_files.length > 0
                            ? `## Files to Modify\n${affected_files.map(f => `- \`${f}\``).join("\n")}`
                            : "",
                        ``,
                        `## When You're Done`,
                        `Call \`complete_task\` with:`,
                        `- task_id: "${taskId}"`,
                        `- summary: "what you changed"`,
                        test_command ? `- test_command: "${test_command}"` : "",
                    ].filter(Boolean).join("\n"),
                },
            ],
        };
    }
);

// ── Tool: complete_task ────────────────────────────────────────────────────

server.tool(
    "complete_task",
    "Mark a task as DONE and log the completion. Call this after you finish implementing a task from run_pipeline.",
    {
        task_id: z.string().describe("Task ID to complete, e.g. TASK-001"),
        summary: z.string().describe("Brief summary of what was implemented"),
        test_command: z.string().optional().describe("If provided, the test command that was run"),
        test_passed: z.boolean().optional().describe("Whether tests passed"),
    },
    async ({ task_id, summary, test_command, test_passed }) => {
        const taskFilePath = path.join(TASKS_DIR, `${task_id}.yaml`);

        if (!fs.existsSync(taskFilePath)) {
            return {
                content: [
                    { type: "text" as const, text: `❌ Task ${task_id} not found.` },
                ],
                isError: true,
            };
        }

        // Update task status
        let content = fs.readFileSync(taskFilePath, "utf-8");
        const newStatus = test_passed === false ? "BLOCKED" : "DONE";
        content = content.replace(/status:\s*"[^"]*"/, `status: "${newStatus}"`);
        fs.writeFileSync(taskFilePath, content, "utf-8");

        // Append to pipeline log
        const logPath = path.join(TASKS_DIR, `${task_id}-pipeline.log`);
        const timestamp = new Date().toISOString();
        const logEntry = [
            `[${timestamp}] Implementation complete`,
            `[${timestamp}] Summary: ${summary}`,
            test_command ? `[${timestamp}] Test command: ${test_command}` : null,
            test_passed !== undefined ? `[${timestamp}] Tests passed: ${test_passed}` : null,
            `[${timestamp}] Final status: ${newStatus}`,
        ].filter(Boolean).join("\n") + "\n";

        if (fs.existsSync(logPath)) {
            fs.appendFileSync(logPath, logEntry);
        } else {
            fs.writeFileSync(logPath, logEntry, "utf-8");
        }

        // Create completion report
        const reportPath = path.join(TASKS_DIR, `${task_id}-REPORT.md`);
        const report = `# Task ${task_id} — Completion Report

**Status**: ${newStatus}  
**Completed at**: ${timestamp}

## Summary
${summary}

${test_command ? `## Tests\n- Command: \`${test_command}\`\n- Passed: ${test_passed ?? "not verified"}` : ""}

## Pipeline Log
See \`${task_id}-pipeline.log\` for full timeline.
`;
        fs.writeFileSync(reportPath, report, "utf-8");

        const emoji = newStatus === "DONE" ? "🎉" : "⚠️";
        return {
            content: [
                {
                    type: "text" as const,
                    text: `${emoji} Task ${task_id} marked as ${newStatus}\n\nSummary: ${summary}\nReport: ${reportPath}`,
                },
            ],
        };
    }
);

// ── Tool: run_auto_pipeline ────────────────────────────────────────────────
// 🤖 FULL AUTOMATION — agents do the work, not humans

interface ShellResult {
    output: string;
    exitCode: number;
}

function runShellCommand(cmd: string, cwd: string): Promise<ShellResult> {
    return new Promise((resolve) => {
        exec(cmd, { cwd, timeout: 120_000, maxBuffer: 1024 * 1024 * 5 }, (error, stdout, stderr) => {
            if (error) {
                resolve({
                    output: `❌ Error: ${error.message}\nStderr: ${stderr}`,
                    exitCode: (error as any).code ?? 1
                });
            } else {
                resolve({
                    output: stdout.trim() || stderr.trim() || "(no output)",
                    exitCode: 0
                });
            }
        });
    });
}

server.tool(
    "run_auto_pipeline",
    "🤖 FULLY AUTOMATED PIPELINE: Real AI agents do the work. " +
    "Gemini generates spec → Claude implements → Tests run → Gemini reviews → Manus handles complex tasks. " +
    "Requires API keys in .env file.",
    {
        title: z.string().describe("Short title for the task"),
        description: z.string().describe("Detailed description of what needs to be done"),
        affected_files: z.array(z.string()).optional().describe("Files to modify"),
        test_command: z.string().optional().describe("Command to run tests, e.g. 'npm test'"),
        use_manus: z.boolean().optional().describe("Whether to also create a Manus task for complex work"),
    },
    async ({ title, description, affected_files, test_command, use_manus }) => {
        ensureDirectories();
        const logs: string[] = [];
        const timestamp = new Date().toISOString();
        const taskId = nextTaskId();
        const taskFilePath = path.join(TASKS_DIR, `${taskId}.yaml`);

        const logPath = path.join(TASKS_DIR, `${taskId}-auto-pipeline.log`);
        const appendLog = (msg: string) => {
            logs.push(msg);
            fs.appendFileSync(logPath, msg + "\n", "utf-8");
        };

        // Initialize log file
        fs.writeFileSync(logPath, "", "utf-8");

        appendLog(`🚀 [${timestamp}] Auto-pipeline started: ${taskId} — "${title}"`);

        // ── Step 0: Create task YAML ──
        const yaml = `type: task_spec\nversion: "1.0"\ntask_id: "${taskId}"\ntitle: "${title}"\nstatus: "IN_PROGRESS"\ncreated_at: "${timestamp}"\ncreated_by: "auto-pipeline"\n\nspec:\n  description: |\n    ${description}\n  acceptance_criteria: []\n  technical_approach: ""\n  affected_files: ${affected_files ? JSON.stringify(affected_files) : "[]"}\n  risk_level: ""\n\nsubtasks: []\n`;
        fs.writeFileSync(taskFilePath, yaml, "utf-8");
        appendLog(`📝 Task YAML created`);

        // ── Step 1: Claude CLI → Generate Spec (architecture is Claude's strength) ──
        let specResult = "";
        const claudeAvailable = await claudeCli.isAvailable();
        if (claudeAvailable) {
            try {
                appendLog(`🏛️ Step 1: Calling Claude to generate spec (architecture)...`);
                specResult = await claudeCli.generateSpec(yaml, WORKSPACE_ROOT);
                const specPath = path.join(TASKS_DIR, `${taskId}-SPEC.md`);
                fs.writeFileSync(specPath, specResult, "utf-8");
                appendLog(`✅ Claude spec generated (${specResult.length} chars)`);

                // Update task YAML with spec
                if (specResult.includes("technical_approach")) {
                    fs.writeFileSync(taskFilePath, specResult, "utf-8");
                    appendLog(`📝 Task YAML updated with spec`);
                }
            } catch (e: any) {
                appendLog(`⚠️ Claude spec failed: ${e.message}`);
                specResult = description;
            }
        } else {
            appendLog(`⏭️ Step 1: Claude CLI not available, using Gemini for spec...`);
            // Fallback to Gemini for spec
            try {
                specResult = await gemini.generateSpec(yaml);
                const specPath = path.join(TASKS_DIR, `${taskId}-SPEC.md`);
                fs.writeFileSync(specPath, specResult, "utf-8");
                appendLog(`✅ Gemini spec generated (fallback, ${specResult.length} chars)`);
            } catch (e: any) {
                appendLog(`⚠️ Gemini spec also failed: ${e.message}`);
                specResult = description;
            }
        }

        // ── Step 2: Codex 5.3 → Implement ──
        let implementResult = "";
        try {
            appendLog(`💻 Step 2: Calling Codex 5.3 to implement...`);

            if (await codexCli.isAvailable()) {
                // Codex writes files directly in the workspace
                implementResult = await codexCli.implement(
                    title,
                    specResult || description,
                    affected_files || [],
                    WORKSPACE_ROOT
                );
                const implPath = path.join(TASKS_DIR, `${taskId}-IMPLEMENTATION.md`);
                fs.writeFileSync(implPath, implementResult, "utf-8");
                appendLog(`✅ Codex implementation complete`);
                appendLog(`📝 Output logged to ${implPath}`);
            } else {
                appendLog(`⚠️ Codex CLI not found. Falling back to Gemini...`);
                await new Promise(resolve => setTimeout(resolve, 5000));
                implementResult = await gemini.implement(
                    title,
                    specResult || description,
                    affected_files || []
                );
                // Note: Fallback parsing logic omitted for brevity in this switch
                appendLog(`✅ Gemini implementation complete (fallback, check logs)`);
            }

        } catch (e: any) {
            appendLog(`⚠️ Implementation failed: ${e.message}`);
        }

        // ── Step 3: Codex 5.3 → Write Tests ──
        let codexResult = "";
        if (await codexCli.isAvailable()) {
            try {
                appendLog(`📝 Step 3: Calling Codex to write tests...`);
                codexResult = await codexCli.writeTests(title, affected_files || [], WORKSPACE_ROOT);
                const testsPath = path.join(TASKS_DIR, `${taskId}-TESTS.md`);
                fs.writeFileSync(testsPath, codexResult, "utf-8");
                appendLog(`✅ Codex tests generated`);
            } catch (e: any) {
                appendLog(`⚠️ Codex test generation failed: ${e.message}`);
            }
        } else {
            appendLog(`⏭️ Step 3: Codex CLI not available, skipping test generation`);
        }

        // ── Step 4: Run Tests ──
        let testResult = "";
        let testPassed = true;
        if (test_command) {
            appendLog(`🧪 Step 4: Running tests: ${test_command}`);
            const testShellResult = await runShellCommand(test_command, WORKSPACE_ROOT);
            testResult = testShellResult.output;
            testPassed = testShellResult.exitCode === 0;
            appendLog(testPassed ? `✅ Tests passed` : `❌ Tests failed (exit code: ${testShellResult.exitCode})`);
        } else {
            appendLog(`⏭️ Step 4: No test command provided, skipping`);
        }

        // ── Step 5: Codex 5.3 → Code Review ──
        let reviewResult = "";
        if (implementResult && implementResult.length > 50) {
            try {
                if (await codexCli.isAvailable()) {
                    appendLog(`🔍 Step 5: Calling Codex for code review...`);
                    reviewResult = await codexCli.reviewCode(title, implementResult, WORKSPACE_ROOT);
                } else {
                    appendLog(`🔍 Step 5: Calling Gemini for code review (fallback)...`);
                    reviewResult = await gemini.reviewCode(title, implementResult);
                }
                const reviewPath = path.join(TASKS_DIR, `${taskId}-REVIEW.md`);
                fs.writeFileSync(reviewPath, reviewResult, "utf-8");
                appendLog(`✅ Code review complete`);
            } catch (e: any) {
                appendLog(`⚠️ Review failed: ${e.message}`);
            }
        } else {
            appendLog(`⏭️ Step 5: No implementation to review, skipping`);
        }


        // ── Step 6 (optional): Manus → Complex Task ──
        let manusResult = "";
        if (use_manus && manus.isAvailable()) {
            try {
                appendLog(`🌐 Step 6: Creating Manus task...`);
                const manusTask = await manus.createTask(
                    `[AgentFlow] ${title}\n\n${description}`,
                    { taskMode: "agent" }
                );
                manusResult = `Manus task: ${manusTask.task_id}\nURL: ${manusTask.task_url}`;
                if (manusTask.share_url) {
                    manusResult += `\nShare: ${manusTask.share_url}`;
                }
                appendLog(`✅ Manus task created: ${manusTask.task_url}`);
            } catch (e: any) {
                appendLog(`⚠️ Manus failed: ${e.message}`);
            }
        } else if (use_manus) {
            appendLog(`⏭️ Step 6: MANUS_API_KEY not set, skipping`);
        }

        // ── Finalize ──
        const finalStatus = testPassed ? "DONE" : "BLOCKED";
        let content = fs.readFileSync(taskFilePath, "utf-8");
        content = content.replace(/status:\s*"[^"]*"/, `status: "${finalStatus}"`);
        fs.writeFileSync(taskFilePath, content, "utf-8");

        // Report generation
        const reportPath = path.join(TASKS_DIR, `${taskId}-REPORT.md`);
        const report = `# ${taskId}: ${title} — Auto Pipeline Report\n\n**Status**: ${finalStatus}\n**Completed**: ${new Date().toISOString()}\n\n## Pipeline Log\n${logs.map(l => `- ${l}`).join("\n")}\n\n${specResult ? `## Spec\n${specResult.slice(0, 500)}...\n` : ""}\n${reviewResult ? `## Review\n${reviewResult.slice(0, 500)}...\n` : ""}\n${manusResult ? `## Manus\n${manusResult}\n` : ""}`;
        fs.writeFileSync(reportPath, report, "utf-8");

        appendLog(`\n🏁 Pipeline complete. Status: ${finalStatus}`);

        return {
            content: [
                {
                    type: "text" as const,
                    text: logs.join("\n"),
                },
            ],
        };
    }
);

// ── Resources ──────────────────────────────────────────────────────────────

server.resource(
    "tasks-list",
    "agentflow://tasks",
    async (uri) => {
        ensureDirectories();
        const tasks = listAllTasks();

        return {
            contents: [
                {
                    uri: uri.href,
                    mimeType: "application/json",
                    text: JSON.stringify(tasks, null, 2),
                },
            ],
        };
    }
);

server.resource(
    "task-template",
    "agentflow://template",
    async (uri) => {
        const templatePath = path.join(AGENT_DIR, "templates", "task-template.yaml");
        let content = "# No template found";
        if (fs.existsSync(templatePath)) {
            content = fs.readFileSync(templatePath, "utf-8");
        }

        return {
            contents: [
                {
                    uri: uri.href,
                    mimeType: "text/yaml",
                    text: content,
                },
            ],
        };
    }
);

// ── Start Server ───────────────────────────────────────────────────────────

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("🤖 AgentFlow MCP server running on stdio");
}

main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
