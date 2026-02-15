import * as vscode from 'vscode';
import { TaskManager } from './orchestrator/TaskManager';

let taskManager: TaskManager;

export function activate(context: vscode.ExtensionContext) {
    console.log('AgentFlow activated!');

    taskManager = new TaskManager();

    // Command: Create Task
    context.subscriptions.push(
        vscode.commands.registerCommand('agentflow.createTask', async () => {
            const title = await vscode.window.showInputBox({
                prompt: 'Task title',
                placeHolder: 'e.g., Add user authentication'
            });
            if (!title) return;

            const description = await vscode.window.showInputBox({
                prompt: 'Task description',
                placeHolder: 'What and why'
            });
            if (!description) return;

            const task = await taskManager.createTask(title, description);
            vscode.window.showInformationMessage(`✅ Task ${task.task_id} created!`);
            
            // Open task file
            const doc = await vscode.workspace.openTextDocument(task.filePath);
            await vscode.window.showTextDocument(doc);
        })
    );

    // Command: Generate Spec
    context.subscriptions.push(
        vscode.commands.registerCommand('agentflow.generateSpec', async () => {
            const tasks = await taskManager.listTasks();
            if (tasks.length === 0) {
                vscode.window.showInformationMessage('No tasks. Create one first!');
                return;
            }

            const selected = await vscode.window.showQuickPick(
                tasks.map(t => ({ label: t.task_id, description: t.title, task: t })),
                { placeHolder: 'Select task' }
            );
            if (!selected) return;

            await taskManager.generateSpec(selected.task.filePath);
        })
    );

    // Command: Implement
    context.subscriptions.push(
        vscode.commands.registerCommand('agentflow.implementTask', () => {
            vscode.window.showInformationMessage('💻 Select subtask file to implement');
        })
    );

    // Command: Run Tests
    context.subscriptions.push(
        vscode.commands.registerCommand('agentflow.runTests', async () => {
            await taskManager.runTests('npm test');
        })
    );

    // Command: Review
    context.subscriptions.push(
        vscode.commands.registerCommand('agentflow.reviewChanges', () => {
            vscode.window.showInformationMessage('👀 Review command - select task');
        })
    );

    vscode.window.showInformationMessage('🤖 AgentFlow ready! Use Ctrl+Shift+P');
}

export function deactivate() {
    console.log('AgentFlow deactivated');
}
