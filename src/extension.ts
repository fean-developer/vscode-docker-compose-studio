import * as vscode from 'vscode';

const disposables: vscode.Disposable[] = [];

export function activate(context: vscode.ExtensionContext) {
  registerCommand(context, 'dockerComposeStudio.start', () => {
    vscode.window.showInformationMessage('Docker Compose: Starting stack...');
  });

  registerCommand(context, 'dockerComposeStudio.stop', () => {
    vscode.window.showInformationMessage('Docker Compose: Stopping stack...');
  });

  registerCommand(context, 'dockerComposeStudio.down', () => {
    vscode.window.showInformationMessage('Docker Compose: Downing stack...');
  });

  registerCommand(context, 'dockerComposeStudio.restart', () => {
    vscode.window.showInformationMessage('Docker Compose: Restarting stack...');
  });

  registerCommand(context, 'dockerComposeStudio.build', () => {
    vscode.window.showInformationMessage('Docker Compose: Building stack...');
  });

  registerCommand(context, 'dockerComposeStudio.openPanel', () => {
    vscode.window.showInformationMessage('Docker Compose: Opening panel...');
  });
}

function registerCommand(
  context: vscode.ExtensionContext,
  commandId: string,
  handler: (...args: unknown[]) => void
) {
  const disposable = vscode.commands.registerCommand(commandId, handler);
  context.subscriptions.push(disposable);
  disposables.push(disposable);
}

export function deactivate() {
  for (const d of disposables) {
    d.dispose();
  }
  disposables.length = 0;
}
