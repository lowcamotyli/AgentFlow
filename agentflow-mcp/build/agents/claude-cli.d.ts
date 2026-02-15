/**
 * Generate a technical specification / architecture plan.
 * This is Claude's strength — strategic thinking, architecture, spec design.
 * Low token usage = optimal for limited subscription.
 */
export declare function generateSpec(taskYaml: string, cwd: string): Promise<string>;
/**
 * Review architecture decisions.
 * Uses Claude's strength in reasoning about system design.
 */
export declare function reviewArchitecture(description: string, cwd: string): Promise<string>;
/**
 * Check if Claude CLI is available.
 */
export declare function isAvailable(): Promise<boolean>;
//# sourceMappingURL=claude-cli.d.ts.map