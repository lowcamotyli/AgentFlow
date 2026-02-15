import * as codexCli from "./src/agents/codex-cli.js";
import * as path from "path";
import * as fs from "fs";

async function main() {
    console.log("🚀 Starting Codex Integration Test");

    const available = await codexCli.isAvailable();
    console.log(`Codex available: ${available}`);

    if (!available) {
        console.error("❌ Codex CLI not found! Test aborted.");
        return;
    }

    const title = "Create Hello World";
    const description = "Create a file named hello-codex.ts that prints 'Hello from Codex 5.3' to the console.";
    const workspaceRoot = process.cwd();

    // 1. Implement
    console.log("\n1️⃣  Testing Implement...");
    try {
        const implResult = await codexCli.implement(title, description, []);
        console.log("Implementation Result (Log):");
        console.log(implResult);

        // Check if file exists
        if (fs.existsSync(path.join(workspaceRoot, "hello-codex.ts"))) {
            console.log("✅ hello-codex.ts created!");
            console.log("Content:", fs.readFileSync("hello-codex.ts", "utf-8"));
        } else {
            console.error("❌ hello-codex.ts NOT created.");
        }
    } catch (e) {
        console.error("Implementation failed:", e);
    }

    // 2. Tests
    console.log("\n2️⃣  Testing Write Tests...");
    try {
        const testResult = await codexCli.writeTests(title, ["hello-codex.ts"], workspaceRoot);
        console.log("Tests Result (Log):");
        console.log(testResult);
    } catch (e) {
        console.error("Write Tests failed:", e);
    }

    // 3. Review
    console.log("\n3️⃣  Testing Review...");
    try {
        const reviewResult = await codexCli.reviewCode(title, "Check hello-codex.ts");
        console.log("Review Result:");
        console.log(reviewResult);
    } catch (e) {
        console.error("Review failed:", e);
    }

    console.log("\n🏁 Test Complete");
}

main().catch(console.error);
