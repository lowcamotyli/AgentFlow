import { exec } from "child_process";
import * as util from "util";

const execAsync = util.promisify(exec);

interface CodexFeatures {
    hasSandbox: boolean;
    hasAskForApproval: boolean;
    hasSkipGitCheck: boolean;
    isGitRepo: boolean;
    version: string;
}

let cachedFeatures: CodexFeatures | null = null;

/**
 * Detect available Codex CLI features and environment state.
 */
async function detectFeatures(): Promise<CodexFeatures> {
    if (cachedFeatures) return cachedFeatures;

    let version = "unknown";
    try {
        const { stdout } = await execAsync("codex --version");
        version = stdout.trim();
    } catch (e) { }

    let helpOutput = "";
    try {
        const { stdout } = await execAsync("codex exec --help");
        helpOutput = stdout;
    } catch (e) { }

    let isGitRepo = false;
    try {
        await execAsync("git rev-parse --is-inside-work-tree");
        isGitRepo = true;
    } catch (e) { }

    cachedFeatures = {
        hasSandbox: helpOutput.match(/--sandbox| -s[ ,\n]/) !== null,
        hasAskForApproval: helpOutput.match(/--ask-for-approval| -a[ ,\n]/) !== null,
        hasSkipGitCheck: helpOutput.includes("--skip-git-repo-check"),
        isGitRepo,
        version
    };

    console.log(`Detected Codex Features: Sandbox=${cachedFeatures.hasSandbox}, AskForApproval=${cachedFeatures.hasAskForApproval}, SkipGitCheck=${cachedFeatures.hasSkipGitCheck}, GitRepo=${cachedFeatures.isGitRepo}`);

    return cachedFeatures;
}

/**
 * Check if Codex CLI is available.
 */
export async function isAvailable(): Promise<boolean> {
    try {
        await execAsync("codex --version");
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Builds the codex command with appropriate flags based on feature detection.
 */
async function buildCodexCommand(subcommand: string, prompt: string): Promise<string> {
    const features = await detectFeatures();
    const globalFlags: string[] = [];
    const subcommandFlags: string[] = [];

    if (features.hasSandbox) {
        subcommandFlags.push("--sandbox workspace-write");
    }

    if (features.hasAskForApproval) {
        // Use short alias -a if available as it's more common across versions, 
        // but prefer long flag if we detected it specifically.
        subcommandFlags.push("--ask-for-approval never");
    }

    if (features.hasSkipGitCheck && !features.isGitRepo) {
        subcommandFlags.push("--skip-git-repo-check");
    }

    const safePrompt = prompt.replace(/"/g, '\\"');

    return `codex ${globalFlags.join(" ")} ${subcommand} ${subcommandFlags.join(" ")} "${safePrompt}"`.replace(/\s+/g, " ");
}

/**
 * Implement a task using Codex CLI.
 */
export async function implement(
    title: string,
    description: string,
    affectedFiles: string[]
): Promise<string> {
    const context = affectedFiles.length > 0 ? `Files to modify: ${affectedFiles.join(", ")}` : "";
    const prompt = `TASK: ${title}\nDESCRIPTION: ${description}\n${context}\nPlease implement the changes directly in the workspace. Verify your changes.`;

    try {
        const command = await buildCodexCommand("exec", prompt);
        console.log(`Executing Codex Command: ${command}`);
        const { stdout, stderr } = await execAsync(command);
        return `Codex Output:\n${stdout}\n\nErrors:\n${stderr}`;
    } catch (e: any) {
        return `Error running Codex: ${e.message}\n${e.stderr || ""}`;
    }
}

/**
 * Review code changes using Codex CLI.
 */
export async function reviewCode(
    title: string,
    implementationLog: string
): Promise<string> {
    const prompt = `Review changes for task: ${title}`;

    try {
        console.log("Running Codex Review...");
        const command = await buildCodexCommand("review", prompt);
        const { stdout } = await execAsync(command);
        return stdout;
    } catch (e: any) {
        return `Error reviewing: ${e.message}`;
    }
}

/**
 * Generate tests using Codex CLI.
 */
export async function writeTests(
    title: string,
    affectedFiles: string[],
    workspaceRoot: string
): Promise<string> {
    const context = affectedFiles.length > 0 ? `Focus on files: ${affectedFiles.join(", ")}` : "";
    const prompt = `Write unit tests for task: ${title}. ${context}. Create new test files if needed.`;

    try {
        console.log("Running Codex Test Generation...");
        const command = await buildCodexCommand("exec", prompt);
        const { stdout } = await execAsync(command);
        return stdout;
    } catch (e: any) {
        return `Error generating tests: ${e.message}`;
    }
}
