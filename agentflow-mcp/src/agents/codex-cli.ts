import { exec } from "child_process";
import * as util from "util";
import * as os from "os";

const execAsync = util.promisify(exec);

interface CodexFeatures {
    hasSandbox: boolean;
    hasAskForApproval: boolean;
    hasDangerousBypass: boolean;
    hasSkipGitCheck: boolean;
    hasFullAuto: boolean;
    isGitRepo: boolean;
    isWindows: boolean;
    needsDangerousBypass: boolean;
    version: string;
}

let cachedFeatures: CodexFeatures | null = null;

/**
 * Detect available Codex CLI features and environment state.
 * On Windows, workspace-write sandbox is non-functional (v0.101.0).
 */
async function detectFeatures(): Promise<CodexFeatures> {
    if (cachedFeatures) return cachedFeatures;

    const isWindows = os.platform() === "win32";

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

    const hasSandbox = helpOutput.match(/--sandbox| -s[ ,\n]/) !== null;
    const hasAskForApproval = helpOutput.match(/--ask-for-approval| -a[ ,\n]/) !== null;
    const hasDangerousBypass = helpOutput.includes("--dangerously-bypass-approvals-and-sandbox");
    const hasSkipGitCheck = helpOutput.includes("--skip-git-repo-check");
    const hasFullAuto = helpOutput.includes("--full-auto");
    const needsDangerousBypass = isWindows && hasDangerousBypass;

    cachedFeatures = {
        hasSandbox, hasAskForApproval, hasDangerousBypass,
        hasSkipGitCheck, hasFullAuto, isGitRepo, isWindows,
        needsDangerousBypass, version
    };

    console.log(`[codex-cli] Features: ${JSON.stringify(cachedFeatures)}`);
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
 * Build codex exec command with appropriate flags.
 * 
 * On Windows: uses --dangerously-bypass-approvals-and-sandbox
 * On Linux/macOS: uses --sandbox workspace-write + --ask-for-approval never
 */
async function buildExecCommand(prompt: string): Promise<string> {
    const features = await detectFeatures();
    const flags: string[] = [];

    if (features.needsDangerousBypass) {
        flags.push("--dangerously-bypass-approvals-and-sandbox");
    } else {
        if (features.hasSandbox) flags.push("--sandbox workspace-write");
        if (features.hasAskForApproval) flags.push("--ask-for-approval never");
    }

    if (features.hasSkipGitCheck && !features.isGitRepo) {
        flags.push("--skip-git-repo-check");
    }

    const safePrompt = prompt.replace(/"/g, '\\"');
    return `codex exec ${flags.join(" ")} "${safePrompt}"`.replace(/\s+/g, " ");
}

/**
 * Build codex review command.
 * Review has its own flag set: --uncommitted, --title, --base, --commit.
 * Does NOT support --sandbox or --dangerously-bypass.
 */
function buildReviewCommand(title: string): string {
    return `codex review --uncommitted --title "${title.replace(/"/g, '\\"')}"`;
}

/**
 * Implement a task using Codex CLI.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export async function implement(
    title: string,
    description: string,
    affectedFiles: string[],
    cwd?: string
): Promise<string> {
    const context = affectedFiles.length > 0 ? `Files to modify: ${affectedFiles.join(", ")}` : "";
    const prompt = `TASK: ${title}\nDESCRIPTION: ${description}\n${context}\nPlease implement the changes directly in the workspace. Verify your changes.`;

    try {
        const command = await buildExecCommand(prompt);
        console.log(`[codex-cli] Executing: ${command}`);
        const opts: Record<string, any> = { timeout: 180_000, encoding: "utf-8" };
        if (cwd) opts.cwd = cwd;
        const { stdout, stderr } = await execAsync(command, opts);
        return `Codex Output:\n${stdout}\n\nErrors:\n${stderr}`;
    } catch (e: any) {
        return `Error running Codex: ${e.message}\n${e.stderr || ""}`;
    }
}

/**
 * Review code changes using Codex CLI.
 * Uses `codex review --uncommitted` to review recent uncommitted changes.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export async function reviewCode(
    title: string,
    implementationLog: string,
    cwd?: string
): Promise<string> {
    try {
        const command = buildReviewCommand(title);
        console.log(`[codex-cli] Executing: ${command}`);
        const opts: Record<string, any> = { timeout: 180_000, encoding: "utf-8" };
        if (cwd) opts.cwd = cwd;
        const { stdout } = await execAsync(command, opts);
        return stdout as string;
    } catch (e: any) {
        return `Error reviewing: ${e.message}`;
    }
}

/**
 * Generate tests using Codex CLI.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export async function writeTests(
    title: string,
    affectedFiles: string[],
    workspaceRoot: string
): Promise<string> {
    const context = affectedFiles.length > 0 ? `Focus on files: ${affectedFiles.join(", ")}` : "";
    const prompt = `Write unit tests for task: ${title}. ${context}. Create new test files if needed.`;

    try {
        const command = await buildExecCommand(prompt);
        console.log(`[codex-cli] Executing: ${command}`);
        const { stdout } = await execAsync(command, { timeout: 180_000, cwd: workspaceRoot, encoding: "utf-8" });
        return stdout;
    } catch (e: any) {
        return `Error generating tests: ${e.message}`;
    }
}
