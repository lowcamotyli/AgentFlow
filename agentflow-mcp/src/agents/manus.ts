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
export async function createTask(
    prompt: string,
    options: {
        agentProfile?: "manus-1.6" | "manus-1.6-lite" | "manus-1.6-max";
        taskMode?: "chat" | "adaptive" | "agent";
        connectors?: string[];
    } = {}
): Promise<ManusTaskResponse> {
    const apiKey = process.env.MANUS_API_KEY;
    if (!apiKey || apiKey === "your_manus_api_key_here") {
        throw new Error(
            "MANUS_API_KEY not set. Get it from manus.im → Settings → API"
        );
    }

    const body = {
        prompt,
        agentProfile: options.agentProfile ?? "manus-1.6",
        taskMode: options.taskMode ?? "agent",
        ...(options.connectors && { connectors: options.connectors }),
        createShareableLink: true,
    };

    const response = await fetch("https://api.manus.im/v1/tasks", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            API_KEY: apiKey,
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
            `Manus API error (${response.status}): ${errorText}`
        );
    }

    return (await response.json()) as ManusTaskResponse;
}

/**
 * Check if Manus API key is configured.
 */
export function isAvailable(): boolean {
    const key = process.env.MANUS_API_KEY;
    return !!key && key !== "your_manus_api_key_here";
}
