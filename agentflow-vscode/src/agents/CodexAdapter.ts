import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

/**
 * CodexAdapter - Integration with Codex 5.3
 * Pattern: Create prompt file → User runs Codex → Verify results
 */
export class CodexAdapter {
    private workspaceRoot: string;

    constructor() {
        const workspace = vscode.workspace.workspaceFolders?.[0];
        if (!workspace) throw new Error('No workspace folder');
        this.workspaceRoot = workspace.uri.fsPath;
    }

    async implementSubtask(subtaskFile: string): Promise<void> {
        const promptPath = subtaskFile.replace('.yaml', '-PROMPT-implement.md');
        const subtask = fs.readFileSync(subtaskFile, 'utf-8');
        
        const prompt = `# Implement Subtask\n\nSubtask:\n\`\`\`yaml\n${subtask}\n\`\`\`\n\nCreate/modify files as specified.\nFollow constraints and context.`;
        
        fs.writeFileSync(promptPath, prompt, 'utf-8');
        
        const doc = await vscode.workspace.openTextDocument(promptPath);
        await vscode.window.showTextDocument(doc);
        
        await vscode.window.showInformationMessage(
            'Run Codex 5.3. Click when done.',
            { modal: true },
            'Done'
        );
    }

    async writeTests(subtaskFile: string): Promise<void> {
        const promptPath = subtaskFile.replace('.yaml', '-PROMPT-tests.md');
        const subtask = fs.readFileSync(subtaskFile, 'utf-8');
        
        const prompt = `# Write Tests\n\nSubtask:\n\`\`\`yaml\n${subtask}\n\`\`\`\n\nCreate test files with:\n- Happy path\n- Edge cases\n- Error handling`;
        
        fs.writeFileSync(promptPath, prompt, 'utf-8');
        
        const doc = await vscode.workspace.openTextDocument(promptPath);
        await vscode.window.showTextDocument(doc);
        
        await vscode.window.showInformationMessage(
            'Run Codex 5.3 to write tests. Click when done.',
            { modal: true },
            'Done'
        );
    }
}
