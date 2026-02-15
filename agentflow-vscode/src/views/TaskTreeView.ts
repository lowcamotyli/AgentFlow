import * as vscode from 'vscode';
import { TaskManager, Task } from '../orchestrator/TaskManager';

export class TaskTreeView implements vscode.TreeDataProvider<TaskItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<TaskItem | undefined | void> = new vscode.EventEmitter<TaskItem | undefined | void>();
    readonly onDidChangeTreeData: vscode.Event<TaskItem | undefined | void> = this._onDidChangeTreeData.event;

    constructor(private taskManager: TaskManager) { }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: TaskItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: TaskItem): Promise<TaskItem[]> {
        if (element) {
            return [];
        } else {
            const tasks = await this.taskManager.listTasks();
            return tasks.map(task => new TaskItem(
                task.task_id,
                task.title,
                task.status,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'vscode.open',
                    title: 'Open Task File',
                    arguments: [vscode.Uri.file(task.filePath)]
                }
            ));
        }
    }
}

class TaskItem extends vscode.TreeItem {
    constructor(
        public readonly id: string,
        public readonly title: string,
        public readonly status: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly command?: vscode.Command
    ) {
        super(title, collapsibleState);
        this.tooltip = `${this.id}: ${this.status}`;
        this.description = this.id;
        this.contextValue = 'task';

        // Set icon based on status
        switch (status) {
            case 'CREATED':
                this.iconPath = new vscode.ThemeIcon('new-file');
                break;
            case 'IN_PROGRESS':
                this.iconPath = new vscode.ThemeIcon('sync~spin');
                break;
            case 'COMPLETED':
                this.iconPath = new vscode.ThemeIcon('check');
                break;
            default:
                this.iconPath = new vscode.ThemeIcon('question');
                break;
        }
    }
}
