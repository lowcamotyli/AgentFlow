/**
 * Check if Codex CLI is available.
 */
export declare function isAvailable(): Promise<boolean>;
/**
 * Implement a task using Codex CLI.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export declare function implement(title: string, description: string, affectedFiles: string[], cwd?: string): Promise<string>;
/**
 * Review code changes using Codex CLI.
 * Uses `codex review --uncommitted` to review recent uncommitted changes.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export declare function reviewCode(title: string, implementationLog: string, cwd?: string): Promise<string>;
/**
 * Generate tests using Codex CLI.
 * @param cwd - Working directory for Codex (should be workspace root)
 */
export declare function writeTests(title: string, affectedFiles: string[], workspaceRoot: string): Promise<string>;
//# sourceMappingURL=codex-cli.d.ts.map