import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import * as path from "path";

async function test() {
    console.log("=== AgentFlow MCP Server — Pipeline Test ===\n");

    const transport = new StdioClientTransport({
        command: "node",
        args: [path.resolve("build/index.js")],
        env: {
            ...process.env,
            AGENTFLOW_WORKSPACE: path.resolve(".."),
        },
    });

    const client = new Client({ name: "test-client", version: "1.0.0" });
    await client.connect(transport);
    console.log("✅ Connected to server\n");

    console.log("--- Test: run_auto_pipeline (Gemini Spec -> Gemini Implement) ---");
    console.log("Note: Claude/Codex steps will accept fallback if CLIs are missing/unauth.\n");

    const result = await client.request(
        {
            method: "tools/call",
            params: {
                name: "run_auto_pipeline",
                arguments: {
                    title: "Create Hello World file",
                    description: "Create a simple hello.txt file with 'Hello AgentFlow' content.",
                    affected_files: ["hello.txt"],
                    test_command: "type hello.txt",
                },
            },
        },
        CallToolResultSchema,
        { timeout: 300_000 } // 5 minutes timeout
    );

    const log = (result.content as any)[0].text;
    console.log(log);

    console.log("\n=== TEST COMPLETE ===");
    await client.close();
    process.exit(0);
}

test().catch((err) => {
    console.error("Test failed:", err);
    process.exit(1);
});
