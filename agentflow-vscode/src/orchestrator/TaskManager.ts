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

export interface LogEntry {
    timestamp: string;
    agent: string;
    message: string;
    level: 'info' | 'warn' | 'error';
}

export class TaskManager {
    private workspaceRoot: string | undefined;
    private agentDir: string | undefined;
    private tasksDir: string | undefined;

    private claude: ClaudeAdapter;
    private codex: CodexAdapter;
    private manus: ManusAdapter;

    private _onDidUpdateState = new vscode.EventEmitter<void>();
    public readonly onDidUpdateState = this._onDidUpdateState.event;

    private _logs: LogEntry[] = [];
    public get logs() { return this._logs; }

    constructor() {
        console.log('[AgentFlow] TaskManager initializing...');
        const workspace = vscode.workspace.workspaceFolders?.[0];
        console.log('[AgentFlow] Workspace found:', workspace?.uri.fsPath || 'NONE');

        if (workspace) {
            this.workspaceRoot = workspace.uri.fsPath;
            this.agentDir = path.join(this.workspaceRoot, '.agent');
            this.tasksDir = path.join(this.agentDir, 'tasks');
            console.log('[AgentFlow] Setting dirs:', this.agentDir, this.tasksDir);
            this.ensureDirectories();
            this.log('SYSTEM', `Workspace initialized: ${this.workspaceRoot}`);
        } else {
            console.warn('[AgentFlow] No workspace folder detected during TaskManager init.');
        }

        this.claude = new ClaudeAdapter();
        this.log('CLAUDE', 'Agent ready to orchestrate');
        this.codex = new CodexAdapter();
        this.log('CODEX', 'Developer engine online (v5.3)');
        this.manus = new ManusAdapter();
        this.log('MANUS', 'QA System listening for events');
    }

    private ensureDirectories() {
        if (!this.agentDir || !this.tasksDir) return;
        [this.agentDir, this.tasksDir].forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
                this.log('SYSTEM', `Created directory: ${dir}`);
            }
        });
    }

    public log(agent: string, message: string, level: 'info' | 'warn' | 'error' = 'info') {
        const entry: LogEntry = {
            timestamp: new Date().toLocaleTimeString(),
            agent,
            message,
            level
        };
        this._logs.push(entry);
        if (this._logs.length > 100) this._logs.shift();
        this._onDidUpdateState.fire();
        console.log(`[${agent}] ${message}`);
    }

    public hasWorkspace(): boolean {
        return !!this.workspaceRoot;
    }

    async createTask(title: string, description: string): Promise<Task> {
        if (!this.tasksDir) throw new Error('No workspace folder open');

        this.log('SYSTEM', `Creating task: ${title}`);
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
        this.log('CLAUDE', `Generating specification for ${path.basename(taskFile)}...`);
        await this.claude.generateSpec(taskFile);
        this.log('CLAUDE', 'Specification generated successfully.', 'info');
    }

    async implementSubtask(subtaskFile: string): Promise<void> {
        this.log('CODEX', `Implementing subtask: ${path.basename(subtaskFile)}...`);
        await this.codex.implementSubtask(subtaskFile);
        this.log('CODEX', 'Implementation phase initialized.', 'info');
    }

    async runTests(command: string): Promise<void> {
        this.log('MANUS', `Running verification command: ${command}`);
        await this.manus.runTests(command);
        this.log('MANUS', 'Verification complete.', 'info');
    }

    async reviewChanges(taskId: string, diff: string): Promise<void> {
        this.log('CLAUDE', `Reviewing changes for ${taskId}...`);
        await this.claude.reviewChanges(taskId, diff);
        this.log('CLAUDE', 'Review complete. Check reviews folder.', 'info');
    }

    async createPR(taskId: string, branch: string): Promise<void> {
        await this.manus.createPR(taskId, branch);
    }

    async listTasks(): Promise<Task[]> {
        if (!this.tasksDir || !fs.existsSync(this.tasksDir)) return [];

        const files = fs.readdirSync(this.tasksDir)
            .filter(f => f.endsWith('.yaml') && f.startsWith('TASK-'));

        return files.map(f => {
            const filePath = path.join(this.tasksDir!, f);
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
