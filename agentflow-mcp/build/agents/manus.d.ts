/**
 * Manus API adapter.
 * Docs: https://manus.im → Settings → API → Documentation
 *
 * POST https://api.manus.im/v1/tasks
 * Header: API_KEY: <key>
 */
interface ManusTaskResponse {
    task_id: string;
    task_title: string;
    task_url: string;
    share_url?: string;
}
/**
 * Create a task in Manus.im via API.
 *
 * @param prompt - Task description / instructions
 * @param options - Additional options
 * @returns Task metadata from Manus
 */
export declare function createTask(prompt: string, options?: {
    agentProfile?: "manus-1.6" | "manus-1.6-lite" | "manus-1.6-max";
    taskMode?: "chat" | "adaptive" | "agent";
    connectors?: string[];
}): Promise<ManusTaskResponse>;
/**
 * Check if Manus API key is configured.
 */
export declare function isAvailable(): boolean;
export {};
//# sourceMappingURL=manus.d.ts.map