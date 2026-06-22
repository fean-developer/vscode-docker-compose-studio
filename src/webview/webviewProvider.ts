import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import type { WebviewMessage } from '../types';

export class LauncherViewProvider implements vscode.WebviewViewProvider {
  static readonly viewType = 'dockerComposeStudio.launcher';

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this.getLauncherHtml();

    webviewView.webview.onDidReceiveMessage((message) => {
      if (message?.command === 'open') {
        vscode.commands.executeCommand('workbench.action.closeSidebar');
        vscode.commands.executeCommand('dockerComposeStudio.openPanel');
      }
    });

    webviewView.onDidChangeVisibility(() => {
      if (webviewView.visible) {
        vscode.commands.executeCommand('dockerComposeStudio.openPanel');
      }
    });

    setTimeout(() => vscode.commands.executeCommand('dockerComposeStudio.openPanel'), 100);
  }

  private getLauncherHtml(): string {
    const nonce = getNonce();
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <style>
    body { padding: 16px; color: var(--vscode-foreground); font-family: var(--vscode-font-family); }
    button { width: 100%; padding: 8px 10px; cursor: pointer; border-radius: 4px; border: 1px solid var(--vscode-button-border, transparent); color: var(--vscode-button-foreground); background: var(--vscode-button-background); }
    button:hover { background: var(--vscode-button-hoverBackground); }
    p { color: var(--vscode-descriptionForeground); font-size: 12px; line-height: 1.4; }
  </style>
</head>
<body>
  <button id="open">Abrir Docker Composer Studio</button>
  <p>Use este launcher para abrir o Compose Manager como painel principal.</p>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.getElementById('open').addEventListener('click', () => vscode.postMessage({ command: 'open' }));
  </script>
</body>
</html>`;
  }
}

export class WebviewProvider implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private readonly _onMessage = new vscode.EventEmitter<WebviewMessage>();
  readonly onMessage = this._onMessage.event;
  private disposables: vscode.Disposable[] = [];

  constructor(private readonly extensionUri: vscode.Uri) {}

  createOrShowPanel(): vscode.WebviewPanel {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      return this.panel;
    }

    this.panel = vscode.window.createWebviewPanel(
      'dockerComposeStudio',
      'Docker Composer Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(this.extensionUri, 'webview-ui', 'build'),
        ],
      }
    );

    this.panel.webview.html = this.getHtml(this.panel.webview);

    this.panel.webview.onDidReceiveMessage(
      (message: WebviewMessage) => {
        this._onMessage.fire(message);
      },
      undefined,
      this.disposables
    );

    this.panel.onDidDispose(
      () => {
        this.panel = undefined;
      },
      undefined,
      this.disposables
    );

    return this.panel;
  }

  postMessage(message: WebviewMessage) {
    this.panel?.webview.postMessage(message);
  }

  private getHtml(webview: vscode.Webview): string {
    const buildPath = path.join(this.extensionUri.fsPath, 'webview-ui', 'build');

    const scriptUri = webview.asWebviewUri(
      vscode.Uri.file(path.join(buildPath, 'assets', 'index.js'))
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.file(path.join(buildPath, 'assets', 'index.css'))
    );

    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src ${webview.cspSource};">
  <link rel="stylesheet" href="${styleUri}">
  <title>Docker Composer Studio</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }

  dispose() {
    this.panel?.dispose();
    this._onMessage.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}

function getNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let nonce = '';
  for (let i = 0; i < 32; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}
