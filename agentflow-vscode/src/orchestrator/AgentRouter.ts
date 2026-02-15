export enum Agent {
    CLAUDE = 'claude',
    CODEX = 'codex',
    ANTIGRAVITY = 'antigravity',
    MANUS = 'manus'
}

export class AgentRouter {
    routeByFileCount(fileCount: number): Agent {
        if (fileCount <= 3) return Agent.CODEX;
        if (fileCount >= 5) return Agent.ANTIGRAVITY;
        
        // 3-5 files: default to Codex (safer)
        return Agent.CODEX;
    }

    routeByTaskType(type: string): Agent {
        const types: { [key: string]: Agent } = {
            'spec': Agent.CLAUDE,
            'review': Agent.CLAUDE,
            'implement': Agent.CODEX,
            'test': Agent.CODEX,
            'refactor': Agent.ANTIGRAVITY,
            'execute': Agent.MANUS,
            'deploy': Agent.MANUS
        };
        
        return types[type] || Agent.CODEX;
    }
}
