import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ClaudeAdapter } from '../agents/ClaudeAdapter';
import { CodexAdapter } from '../agents/CodexAdapter';
import { ManusAdapter } from '../agents/ManusAdapter';

export interface Task {
    task_id: string;
    title: string;
    status: string;
    created_at: string;
    created_by: string;
    filePath: string;
}

export class TaskManager {
    private workspaceRoot: string;
    private agentDir: string;
    private tasksDir: string;
    
    private claude: ClaudeAdapter;
    private codex: CodexAdapter;
    private manus: ManusAdapter;

    constructor() {
        const workspace = vscode.workspace.workspaceFolders?.[0];
        if (!workspace) throw new Error('No workspace folder');
        
        this.workspaceRoot = workspace.uri.fsPath;
        this.agentDir = path.join(this.workspaceRoot, '.agent');
        this.tasksDir = path.join(this.agentDir, 'tasks');
        
        this.claude = new ClaudeAdapter();
        this.codex = new CodexAdapter();
        this.manus = new ManusAdapter();
        
        this.ensureDirectories();
    }

    private ensureDirectories() {
        [this.agentDir, this.tasksDir].forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        });
    }

    async createTask(title: string, description: string): Promise<Task> {
        const taskId = await this.generateTaskId();
        const timestamp = new Date().toISOString();
        const filePath = path.join(this.tasksDir, `${taskId}.yaml`);

        const yaml = `type: task_spec
version: "1.0"
task_id: "${taskId}"
title: "${title}"
status: "CREATED"
created_at: "${timestamp}"
created_by: "human"

spec:
  description: |
    ${description}
  
  acceptance_criteria: []
  technical_approach: ""
  affected_files: []
  risk_level: ""

subtasks: []
`;

        fs.writeFileSync(filePath, yaml, 'utf-8');

        return {
            task_id: taskId,
            title,
            status: 'CREATED',
            created_at: timestamp,
            created_by: 'human',
            filePath
        };
    }

    async generateSpec(taskFile: string): Promise<void> {
        await this.claude.generateSpec(taskFile);
    }

    async implementSubtask(subtaskFile: string): Promise<void> {
        await this.codex.implementSubtask(subtaskFile);
    }

    async runTests(command: string): Promise<void> {
        await this.manus.runTests(command);
    }

    async reviewChanges(taskId: string, diff: string): Promise<void> {
        await this.claude.reviewChanges(taskId, diff);
    }

    async createPR(taskId: string, branch: string): Promise<void> {
        await this.manus.createPR(taskId, branch);
    }

    async listTasks(): Promise<Task[]> {
        if (!fs.existsSync(this.tasksDir)) return [];
        
        const files = fs.readdirSync(this.tasksDir)
            .filter(f => f.endsWith('.yaml') && f.startsWith('TASK-'));
        
        return files.map(f => {
            const filePath = path.join(this.tasksDir, f);
            const content = fs.readFileSync(filePath, 'utf-8');
            const taskId = f.replace('.yaml', '');
            
            return {
                task_id: taskId,
                title: this.extractTitle(content),
                status: this.extractStatus(content),
                created_at: this.extractCreatedAt(content),
                created_by: 'human',
                filePath
            };
        });
    }

    private async generateTaskId(): Promise<string> {
        const tasks = await this.listTasks();
        const maxId = tasks.length > 0 
            ? Math.max(...tasks.map(t => parseInt(t.task_id.replace('TASK-', ''))))
            : 0;
        return `TASK-${String(maxId + 1).padStart(3, '0')}`;
    }

    private extractTitle(yaml: string): string {
        const match = yaml.match(/title:\s*"(.+)"/);
        return match ? match[1] : 'Unknown';
    }

    private extractStatus(yaml: string): string {
        const match = yaml.match(/status:\s*"(.+)"/);
        return match ? match[1] : 'UNKNOWN';
    }

    private extractCreatedAt(yaml: string): string {
        const match = yaml.match(/created_at:\s*"(.+)"/);
        return match ? match[1] : '';
    }
}
