import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

/**
 * ClaudeAdapter - Integration with Claude Code
 * Pattern: Create prompt file → User runs Claude Code → Verify results
 */
export class ClaudeAdapter {
    private workspaceRoot: string;

    constructor() {
        const workspace = vscode.workspace.workspaceFolders?.[0];
        if (!workspace) throw new Error('No workspace folder');
        this.workspaceRoot = workspace.uri.fsPath;
    }

    async generateSpec(taskFile: string): Promise<void> {
        const promptPath = taskFile.replace('.yaml', '-PROMPT-spec.md');
        const prompt = `# Generate Spec\n\nRead ${taskFile} and fill in:\n- technical_approach\n- acceptance_criteria\n- risk_level`;
        
        fs.writeFileSync(promptPath, prompt, 'utf-8');
        
        const doc = await vscode.workspace.openTextDocument(promptPath);
        await vscode.window.showTextDocument(doc);
        
        await vscode.window.showInformationMessage(
            'Run Claude Code. Click when done.',
            { modal: true },
            'Done'
        );
    }

    async reviewChanges(taskId: string, diff: string): Promise<void> {
        const promptPath = path.join(this.workspaceRoot, '.agent', 'tasks', `${taskId}-PROMPT-review.md`);
        const prompt = `# Review\n\nDiff:\n\`\`\`\n${diff}\n\`\`\`\n\nCreate review.yaml with risk_score and findings.`;
        
        fs.writeFileSync(promptPath, prompt, 'utf-8');
        
        const doc = await vscode.workspace.openTextDocument(promptPath);
        await vscode.window.showTextDocument(doc);
        
        await vscode.window.showInformationMessage(
            'Run Claude Code. Click when done.',
            { modal: true },
            'Done'
        );
    }
}
