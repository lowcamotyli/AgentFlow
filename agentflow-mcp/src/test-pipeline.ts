import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import * as path from "path";

async function test() {
    console.log("=== AgentFlow MCP — Full Pipeline E2E Test ===");
    console.log("All agents: Claude (spec) → Codex (implement+tests+review) → Manus (complex)\n");

    const transport = new StdioClientTransport({
        command: "node",
        args: [path.resolve("build/index.js")],
        env: {
            ...process.env,
            AGENTFLOW_WORKSPACE: path.resolve(".."),
        },
    });

    const client = new Client({ name: "e2e-test-client", version: "1.0.0" });
    await client.connect(transport);
    console.log("✅ Connected to MCP server\n");

    console.log("--- Calling run_auto_pipeline with ALL agents ---\n");

    const startTime = Date.now();
    const result = await client.request(
        {
            method: "tools/call",
            params: {
                name: "run_auto_pipeline",
                arguments: {
                    title: "Create Hello World Module",
                    description:
                        "Create a simple hello-world.js file in the workspace root that exports a greet(name) function returning 'Hello, <name>!' string. Also create a hello-world.test.js file with basic tests.",
                    affected_files: ["hello-world.js", "hello-world.test.js"],
                    test_command: "node hello-world.test.js",
                    use_manus: false, // Skip Manus for speed — set true if you want
                },
            },
        },
        CallToolResultSchema,
        { timeout: 600_000 } // 10 minutes timeout
    );

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const log = (result.content as any)[0].text;

    console.log("=== PIPELINE OUTPUT ===\n");
    console.log(log);
    console.log(`\n=== TEST COMPLETE (${elapsed}s) ===`);

    await client.close();
    process.exit(0);
}

test().catch((err) => {
    console.error("Test failed:", err);
    process.exit(1);
});
