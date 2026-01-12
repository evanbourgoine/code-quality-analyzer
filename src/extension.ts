import * as vscode from 'vscode';
import { analyzeCode, CodeIssue } from './analyzer';
import { GitHubService } from './githubService';

let diagnosticCollection: vscode.DiagnosticCollection;
let statusBarItem: vscode.StatusBarItem;
let githubService: GitHubService;

export function activate(context: vscode.ExtensionContext) {
    console.log('Code Quality Analyzer is now active!');

    // Create diagnostic collection for showing issues
    diagnosticCollection = vscode.languages.createDiagnosticCollection('codeQuality');
    context.subscriptions.push(diagnosticCollection);

    // Create status bar item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'code-quality-analyzer.showReport';
    context.subscriptions.push(statusBarItem);
    statusBarItem.show();

    // Initialize GitHub service
    githubService = new GitHubService();

    // Command: Analyze current file
    let analyzeCommand = vscode.commands.registerCommand(
        'code-quality-analyzer.analyzeFile',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                analyzeDocument(editor.document);
            }
        }
    );

    // Command: Fetch GitHub metrics
    let githubCommand = vscode.commands.registerCommand(
        'code-quality-analyzer.fetchGitHubMetrics',
        async () => {
            await fetchGitHubMetrics();
        }
    );

    // Command: Show quality report
    let reportCommand = vscode.commands.registerCommand(
        'code-quality-analyzer.showReport',
        () => {
            showQualityReport();
        }
    );

    context.subscriptions.push(analyzeCommand, githubCommand, reportCommand);

    // Real-time analysis on document change
    vscode.workspace.onDidChangeTextDocument(event => {
        const config = vscode.workspace.getConfiguration('codeQualityAnalyzer');
        if (config.get('enableRealTimeAnalysis')) {
            analyzeDocument(event.document);
        }
    });

    // Analyze when document is opened
    vscode.workspace.onDidOpenTextDocument(doc => {
        analyzeDocument(doc);
    });

    // Analyze active document on activation
    if (vscode.window.activeTextEditor) {
        analyzeDocument(vscode.window.activeTextEditor.document);
    }
}

function analyzeDocument(document: vscode.TextDocument) {
    // Only analyze supported languages
    if (!['javascript', 'typescript', 'python'].includes(document.languageId)) {
        return;
    }

    const text = document.getText();
    const issues = analyzeCode(text, document.languageId);

    // Convert issues to VS Code diagnostics
    const diagnostics: vscode.Diagnostic[] = issues.map(issue => {
        const range = new vscode.Range(
            issue.line,
            issue.column,
            issue.line,
            issue.column + issue.length
        );

        const diagnostic = new vscode.Diagnostic(
            range,
            issue.message,
            issue.severity === 'error' 
                ? vscode.DiagnosticSeverity.Error 
                : vscode.DiagnosticSeverity.Warning
        );

        diagnostic.source = 'Code Quality Analyzer';
        diagnostic.code = issue.code;

        return diagnostic;
    });

    diagnosticCollection.set(document.uri, diagnostics);

    // Update status bar
    updateStatusBar(issues.length);
}

function updateStatusBar(issueCount: number) {
    if (issueCount === 0) {
        statusBarItem.text = '$(check) Code Quality: Good';
        statusBarItem.backgroundColor = undefined;
    } else {
        statusBarItem.text = `$(alert) Code Issues: ${issueCount}`;
        statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    }
}

async function fetchGitHubMetrics() {
    const config = vscode.workspace.getConfiguration('codeQualityAnalyzer');
    const token = config.get<string>('githubToken');

    if (!token) {
        const result = await vscode.window.showErrorMessage(
            'GitHub token not configured. Would you like to set it now?',
            'Yes', 'No'
        );
        if (result === 'Yes') {
            vscode.commands.executeCommand('workbench.action.openSettings', 'codeQualityAnalyzer.githubToken');
        }
        return;
    }

    // Get current workspace Git info
    const gitExtension = vscode.extensions.getExtension('vscode.git');
    if (!gitExtension) {
        vscode.window.showErrorMessage('Git extension not found');
        return;
    }

    const git = gitExtension.exports.getAPI(1);
    const repo = git.repositories[0];

    if (!repo) {
        vscode.window.showErrorMessage('No Git repository found in workspace');
        return;
    }

    try {
        // Extract owner/repo from remote URL
        const remotes = repo.state.remotes;
        if (remotes.length === 0) {
            vscode.window.showErrorMessage('No Git remotes found');
            return;
        }

        const remoteUrl = remotes[0].fetchUrl || remotes[0].pushUrl;
        const match = remoteUrl?.match(/github\.com[:/](.+?)\/(.+?)(\.git)?$/);
        
        if (!match) {
            vscode.window.showErrorMessage('Could not parse GitHub repository info');
            return;
        }

        const [, owner, repoName] = match;
        
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "Fetching GitHub metrics...",
            cancellable: false
        }, async () => {
            const metrics = await githubService.getRepositoryMetrics(owner, repoName, token);
            showGitHubMetrics(metrics);
        });

    } catch (error) {
        vscode.window.showErrorMessage(`Failed to fetch GitHub metrics: ${error}`);
    }
}

function showGitHubMetrics(metrics: any) {
    const panel = vscode.window.createWebviewPanel(
        'githubMetrics',
        'GitHub Repository Metrics',
        vscode.ViewColumn.Two,
        {}
    );

    panel.webview.html = getMetricsHtml(metrics);
}

function getMetricsHtml(metrics: any): string {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { 
                    font-family: var(--vscode-font-family);
                    padding: 20px;
                    color: var(--vscode-foreground);
                }
                .metric {
                    background: var(--vscode-editor-background);
                    border: 1px solid var(--vscode-panel-border);
                    padding: 15px;
                    margin: 10px 0;
                    border-radius: 5px;
                }
                .metric-label {
                    font-weight: bold;
                    color: var(--vscode-textLink-foreground);
                }
                .metric-value {
                    font-size: 24px;
                    margin-top: 5px;
                }
            </style>
        </head>
        <body>
            <h1>${metrics.name}</h1>
            <p>${metrics.description || 'No description'}</p>
            
            <div class="metric">
                <div class="metric-label">Stars</div>
                <div class="metric-value">⭐ ${metrics.stargazers_count}</div>
            </div>
            
            <div class="metric">
                <div class="metric-label">Forks</div>
                <div class="metric-value">🍴 ${metrics.forks_count}</div>
            </div>
            
            <div class="metric">
                <div class="metric-label">Open Issues</div>
                <div class="metric-value">🐛 ${metrics.open_issues_count}</div>
            </div>
            
            <div class="metric">
                <div class="metric-label">Watchers</div>
                <div class="metric-value">👁️ ${metrics.watchers_count}</div>
            </div>
            
            <div class="metric">
                <div class="metric-label">Language</div>
                <div class="metric-value">${metrics.language || 'N/A'}</div>
            </div>
            
            <div class="metric">
                <div class="metric-label">Last Updated</div>
                <div class="metric-value">${new Date(metrics.updated_at).toLocaleDateString()}</div>
            </div>
        </body>
        </html>
    `;
}

function showQualityReport() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showInformationMessage('No active editor');
        return;
    }

    const doc = editor.document;
    const text = doc.getText();
    const issues = analyzeCode(text, doc.languageId);

    const report = `
Code Quality Report for ${doc.fileName}

Total Issues: ${issues.length}
- Errors: ${issues.filter(i => i.severity === 'error').length}
- Warnings: ${issues.filter(i => i.severity === 'warning').length}

Issues by Type:
${getIssuesByType(issues)}
    `;

    vscode.window.showInformationMessage(report, { modal: true });
}

function getIssuesByType(issues: CodeIssue[]): string {
    const typeCount: { [key: string]: number } = {};
    
    issues.forEach(issue => {
        typeCount[issue.code] = (typeCount[issue.code] || 0) + 1;
    });

    return Object.entries(typeCount)
        .map(([code, count]) => `  ${code}: ${count}`)
        .join('\n');
}

export function deactivate() {
    if (diagnosticCollection) {
        diagnosticCollection.dispose();
    }
    if (statusBarItem) {
        statusBarItem.dispose();
    }
}