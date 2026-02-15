/**
 * Generate a technical specification from a task description.
 * Uses Gemini 2.5 Flash (free tier: 250 requests/day).
 */
export declare function generateSpec(taskYaml: string): Promise<string>;
/**
 * Review code changes and provide feedback.
 * Uses Gemini 2.5 Flash (free tier).
 */
export declare function reviewCode(taskTitle: string, diff: string): Promise<string>;
/**
 * Implement a task by generating code.
 * Uses Gemini 2.5 Flash (free tier) — ideal for high-volume implementation work.
 */
export declare function implement(title: string, description: string, affectedFiles: string[]): Promise<string>;
//# sourceMappingURL=gemini.d.ts.map