import { exec } from "child_process";

/**
 * Claude Code CLI adapter.
 * Primary role: ARCHITECTURE & SPEC generation (Claude is best at this).
 * Uses `claude -p` (--print) mode — single query, exits immediately.
 * Requires Claude Pro subscription and `claude` CLI installed.
 */

/**
 * Run a Claude CLI command and return the response.
 */
function runClaude(prompt: string, cwd: string): Promise<string> {
    return new Promise((resolve) => {
        let cmd = `claude -p --output-format text "${prompt.replace(/"/g, '\\"')}"`;

        // Windows hang workaround: pipe empty input via shell
        // Confirmed via debug-claude-2.js that 'echo. | claude ...' works on Windows
        if (process.platform === 'win32') {
            cmd = `echo. | ${cmd}`;
        } else {
            cmd = `echo "" | ${cmd}`;
        }

        exec(
            cmd,
            {
                cwd,
                timeout: 60_000,
                maxBuffer: 1024 * 1024 * 10,
                env: { ...process.env },
            },
            (error, stdout, stderr) => {
                if (error) {
                    if (
                        error.message.includes("not recognized") ||
                        error.message.includes("not found") ||
                        error.message.includes("ENOENT")
                    ) {
                        resolve(
                            "⚠️ Claude CLI not found. Install: npm install -g @anthropic-ai/claude-code\n" +
                            "Then: claude login"
                        );
                        return;
                    }
                    resolve(`⚠️ Claude CLI error: ${error.message}\nStderr: ${stderr}`);
                    return;
                }
                resolve(stdout.trim());
            }
        );
    });
}

/**
 * Generate a technical specification / architecture plan.
 * This is Claude's strength — strategic thinking, architecture, spec design.
 * Low token usage = optimal for limited subscription.
 */
export async function generateSpec(
    taskYaml: string,
    cwd: string
): Promise<string> {
    const prompt =
        `You are a senior software architect. Analyze this task and generate a detailed technical specification.\\n\\n` +
        `Fill in: technical_approach, acceptance_criteria (3+), risk_level, affected_files.\\n\\n` +
        `TASK YAML:\\n${taskYaml}\\n\\n` +
        `Return ONLY the updated YAML with all fields filled.`;

    return runClaude(prompt, cwd);
}

/**
 * Review architecture decisions.
 * Uses Claude's strength in reasoning about system design.
 */
export async function reviewArchitecture(
    description: string,
    cwd: string
): Promise<string> {
    const prompt =
        `Review this architecture decision. Identify risks, suggest improvements, and rate confidence 1-10.\\n\\n` +
        `${description}`;

    return runClaude(prompt, cwd);
}

/**
 * Check if Claude CLI is available.
 */
export async function isAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
        exec("claude --version", { timeout: 5000 }, (error) => {
            resolve(!error);
        });
    });
}
