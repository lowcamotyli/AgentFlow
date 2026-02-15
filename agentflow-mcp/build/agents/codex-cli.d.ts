/**
 * Check if Codex CLI is available.
 */
export declare function isAvailable(): Promise<boolean>;
/**
 * Implement a task using Codex CLI.
 */
export declare function implement(title: string, description: string, affectedFiles: string[]): Promise<string>;
/**
 * Review code changes using Codex CLI.
 */
export declare function reviewCode(title: string, implementationLog: string): Promise<string>;
/**
 * Generate tests using Codex CLI.
 */
export declare function writeTests(title: string, affectedFiles: string[], workspaceRoot: string): Promise<string>;
//# sourceMappingURL=codex-cli.d.ts.map