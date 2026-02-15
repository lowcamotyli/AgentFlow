import * as vscode from 'vscode';
import { TaskManager } from '../orchestrator/TaskManager';

export class DashboardView implements vscode.WebviewViewProvider {
    public static readonly viewType = 'agentflow.dashboard';
    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly _taskManager: TaskManager
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // Subscribe to changes
        const changeSubscription = this._taskManager.onDidUpdateState(() => {
            if (this._view) {
                this._view.webview.postMessage({
                    type: 'syncState',
                    logs: this._taskManager.logs
                });
            }
        });

        webviewView.onDidDispose(() => {
            changeSubscription.dispose();
        });

        webviewView.webview.onDidReceiveMessage(data => {
            switch (data.type) {
                case 'createTask':
                    vscode.commands.executeCommand('agentflow.createTask');
                    break;
                case 'runTests':
                    vscode.commands.executeCommand('agentflow.runTests');
                    break;
            }
        });
    }

    public refresh() {
        if (this._view) {
            this._view.webview.postMessage({ type: 'refresh' });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        if (!this._taskManager.hasWorkspace()) {
            return `<!DOCTYPE html>
            <html lang="en">
            <body style="padding: 20px; color: var(--vscode-foreground); font-family: var(--vscode-font-family);">
                <div style="text-align: center; margin-top: 50px;">
                    <div style="font-size: 40px; margin-bottom: 20px;">📂</div>
                    <h3>No Workspace Open</h3>
                    <p style="opacity: 0.7;">Open a folder to start using AgentFlow.</p>
                </div>
            </body>
            </html>`;
        }
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        :root {
            --glass: rgba(255, 255, 255, 0.05);
            --glass-border: rgba(255, 255, 255, 0.1);
            --accent: #4facfe;
            --secondary: #00f2fe;
            --bg: var(--vscode-sideBar-background);
            --fg: var(--vscode-foreground);
        }
        body {
            padding: 20px;
            color: var(--fg);
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            background-color: var(--bg);
            margin: 0;
            user-select: none;
            overflow-x: hidden;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 30px;
            padding: 20px;
            background: var(--glass);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            border: 1px solid var(--glass-border);
        }
        .title-group h1 {
            margin: 0;
            font-size: 24px;
            background: linear-gradient(135deg, var(--accent), var(--secondary));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #4caf50;
            display: inline-block;
            margin-right: 6px;
            box-shadow: 0 0 10px #4caf50;
        }
        
        .agent-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-bottom: 30px;
        }
        .agent-card {
            background: var(--glass);
            backdrop-filter: blur(5px);
            border: 1px solid var(--glass-border);
            border-radius: 14px;
            padding: 16px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            overflow: hidden;
        }
        .agent-card:hover {
            transform: translateY(-4px);
            border-color: var(--accent);
            background: rgba(255, 255, 255, 0.08);
        }
        .agent-card::before {
            content: '';
            position: absolute;
            top: 0; left: 0; width: 4px; height: 100%;
            background: var(--accent);
            opacity: 0;
            transition: opacity 0.3s;
        }
        .agent-card:hover::before { opacity: 1; }
        
        .agent-info { display: flex; align-items: center; margin-bottom: 12px; }
        .agent-icon { font-size: 24px; margin-right: 10px; }
        .agent-name { font-weight: 600; font-size: 14px; }
        .agent-status { font-size: 10px; margin-left: auto; color: #888; text-transform: uppercase; }

        .log-panel {
            background: #000;
            border-radius: 12px;
            border: 1px solid var(--glass-border);
            height: 250px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            font-family: 'Fira Code', monospace;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .log-header {
            padding: 8px 15px;
            background: #1a1a1a;
            font-size: 11px;
            color: #666;
            display: flex;
            justify-content: space-between;
        }
        #log-entries {
            flex: 1;
            padding: 15px;
            font-size: 12px;
            overflow-y: auto;
            color: #aaa;
        }
        .log-line { margin-bottom: 4px; display: flex; }
        .log-time { color: #444; margin-right: 10px; min-width: 70px; }
        .log-agent { font-weight: bold; margin-right: 10px; min-width: 60px; }
        .agent-SYSTEM { color: #888; }
        .agent-CLAUDE { color: #6e40c9; }
        .agent-CODEX { color: #238636; }
        .agent-MANUS { color: #d73a49; }
        .log-msg { color: #ccc; }

        .btn {
            background: linear-gradient(135deg, var(--accent), var(--secondary));
            color: white; border: none; padding: 8px 16px; border-radius: 8px;
            cursor: pointer; font-weight: 600; font-size: 13px;
            transition: opacity 0.2s;-webkit-font-smoothing: antialiased;
        }
        .btn:hover { opacity: 0.9; }
        .btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title-group">
                <h1>AgentFlow</h1>
                <div style="font-size: 11px; opacity: 0.6;"><span class="status-dot"></span>System Operational</div>
            </div>
            <button class="btn" onclick="postMessage('createTask')">+ New Task</button>
        </div>

        <div class="agent-grid">
            <div class="agent-card">
                <div class="agent-info">
                    <span class="agent-icon">🧠</span>
                    <span class="agent-name">Claude</span>
                    <span class="agent-status" id="claude-status">Idle</span>
                </div>
                <div style="font-size: 11px; color: #888;">Orchestrator</div>
            </div>
            <div class="agent-card">
                <div class="agent-info">
                    <span class="agent-icon">⚙️</span>
                    <span class="agent-name">Codex</span>
                    <span class="agent-status" id="codex-status">Idle</span>
                </div>
                <div style="font-size: 11px; color: #888;">Developer</div>
            </div>
            <div class="agent-card">
                <div class="agent-info">
                    <span class="agent-icon">🧪</span>
                    <span class="agent-name">Manus</span>
                    <span class="agent-status" id="manus-status">Idle</span>
                </div>
                <div style="font-size: 11px; color: #888;">QA Engine</div>
            </div>
        </div>

        <div class="log-panel">
            <div class="log-header">
                <span>ORCHESTRATOR_LOGS</span>
                <span>v1.2.0</span>
            </div>
            <div id="log-entries">
                <!-- Logs will be injected here -->
            </div>
        </div>
        
        <div style="margin-top: 20px; display: flex; gap: 10px;">
            <button class="btn btn-secondary" style="flex: 1" onclick="postMessage('runTests')">Run Verification</button>
            <button class="btn btn-secondary" style="width: 40px;" title="Clear Logs" onclick="clearLogs()">🗑️</button>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const logContainer = document.getElementById('log-entries');

        function postMessage(type) {
            vscode.postMessage({ type });
        }

        function clearLogs() {
            logContainer.innerHTML = '';
        }

        window.addEventListener('message', event => {
            const m = event.data;
            if (m.type === 'syncState') {
                updateLogs(m.logs);
            }
        });

        function updateLogs(logs) {
            logContainer.innerHTML = '';
            logs.forEach(log => {
                const el = document.createElement('div');
                el.className = 'log-line';
                el.innerHTML = \`
                    <span class="log-time">\${log.timestamp}</span>
                    <span class="log-agent agent-\${log.agent}">[\${log.agent}]</span>
                    <span class="log-msg">\${log.message}</span>
                \`;
                logContainer.appendChild(el);
            });
            logContainer.scrollTop = logContainer.scrollHeight;
        }
    </script>
</body>
</html>`;
    }
}
