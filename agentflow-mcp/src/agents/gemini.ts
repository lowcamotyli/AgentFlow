import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
    if (!ai) {
        const key = process.env.GEMINI_API_KEY;
        if (!key || key === "your_gemini_api_key_here") {
            throw new Error(
                "GEMINI_API_KEY not set. Get a free key at https://aistudio.google.com/apikey"
            );
        }
        ai = new GoogleGenAI({ apiKey: key });
    }
    return ai;
}

/**
 * Generate a technical specification from a task description.
 * Uses Gemini 2.5 Flash (free tier: 250 requests/day).
 */
export async function generateSpec(taskYaml: string): Promise<string> {
    const client = getClient();

    const response = await client.models.generateContent({
        model: "gemini-2.0-flash",
        contents: `You are a senior software architect. Given the following task YAML, generate a detailed technical specification.

Fill in these fields:
- technical_approach: Step-by-step implementation plan
- acceptance_criteria: List of testable criteria (at least 3)
- risk_level: low / medium / high with justification
- affected_files: List of files that need changes

TASK YAML:
\`\`\`yaml
${taskYaml}
\`\`\`

Return ONLY the updated YAML with all fields filled in. No extra commentary.`,
    });

    return response.text ?? "Error: No response from Gemini";
}

/**
 * Review code changes and provide feedback.
 * Uses Gemini 2.5 Flash (free tier).
 */
export async function reviewCode(
    taskTitle: string,
    diff: string
): Promise<string> {
    const client = getClient();

    const response = await client.models.generateContent({
        model: "gemini-2.0-flash",
        contents: `You are a senior code reviewer. Review the following code changes for task: "${taskTitle}".

CODE DIFF:
\`\`\`
${diff}
\`\`\`

Provide a concise review with:
1. **Risk score**: 1-10
2. **Issues found**: List any bugs, security issues, or code smells
3. **Suggestions**: Improvements
4. **Verdict**: APPROVE / REQUEST_CHANGES / NEEDS_DISCUSSION

Be concise and actionable.`,
    });

    return response.text ?? "Error: No response from Gemini";
}

/**
 * Implement a task by generating code.
 * Uses Gemini 2.5 Flash (free tier) — ideal for high-volume implementation work.
 */
export async function implement(
    title: string,
    description: string,
    affectedFiles: string[]
): Promise<string> {
    const client = getClient();

    const response = await client.models.generateContent({
        model: "gemini-2.0-flash",
        contents: `You are a senior software engineer. Implement the following task.

TASK: ${title}

DESCRIPTION:
${description}

FILES TO MODIFY:
${affectedFiles.map(f => `- ${f}`).join("\n")}

For each file, provide the complete updated code. Use code blocks with the file path as a comment on the first line.
Follow existing code patterns and conventions. Be precise and complete.`,
    });

    return response.text ?? "Error: No response from Gemini";
}
