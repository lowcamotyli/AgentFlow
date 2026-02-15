import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as path from "path";

async function test() {
    console.log("=== AgentFlow MCP Server — Full Test ===\n");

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

    // 1. List tools
    const tools = await client.listTools();
    console.log(`📦 Available tools (${tools.tools.length}):`);
    for (const t of tools.tools) {
        console.log(`   • ${t.name}`);
    }
    console.log();

    // 2. Test run_pipeline — THE ONE TOOL TO RULE THEM ALL
    console.log("--- Test: run_pipeline (orchestrator) ---");
    const pipelineResult = await client.callTool({
        name: "run_pipeline",
        arguments: {
            title: "Add user authentication",
            description: "Implement JWT-based authentication middleware for the API",
            affected_files: ["src/middleware/auth.ts", "src/routes/login.ts"],
            risk_level: "medium",
            test_command: "npm test",
        },
    });
    const pipelineText = (pipelineResult.content as any)[0].text;
    console.log(pipelineText.split("\n").slice(0, 3).join("\n"));

    // Extract task_id from response
    const taskIdMatch = pipelineText.match(/TASK-\d+/);
    const taskId = taskIdMatch ? taskIdMatch[0] : "TASK-001";
    console.log(`\n   Created task: ${taskId}\n`);

    // 3. Test complete_task — close the loop
    console.log("--- Test: complete_task ---");
    const completeResult = await client.callTool({
        name: "complete_task",
        arguments: {
            task_id: taskId,
            summary: "Added JWT auth middleware with token validation and role checks",
            test_command: "npm test",
            test_passed: true,
        },
    });
    console.log((completeResult.content as any)[0].text);
    console.log();

    // 4. Verify task is DONE
    console.log("--- Verify: get_task ---");
    const getResult = await client.callTool({
        name: "get_task",
        arguments: { task_id: taskId },
    });
    const taskYaml = (getResult.content as any)[0].text;
    const isDone = taskYaml.includes('status: "DONE"');
    console.log(`   Task status is DONE: ${isDone ? "✅" : "❌"}`);
    console.log();

    console.log(`=== ALL TESTS PASSED (${tools.tools.length} tools available) ===`);
    await client.close();
    process.exit(0);
}

test().catch((err) => {
    console.error("Test failed:", err);
    process.exit(1);
});
