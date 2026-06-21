import * as vscode from 'vscode';

const SECTION = 'dockerComposeStudio';

export interface ExtensionConfig {
  composeCommand: string;
  pollingInterval: number;
  logBufferSize: number;
  autoDetectFiles: boolean;
}

export function getConfig(): ExtensionConfig {
  const cfg = vscode.workspace.getConfiguration(SECTION);
  return {
    composeCommand: cfg.get<string>('composeCommand', 'docker compose'),
    pollingInterval: cfg.get<number>('pollingInterval', 2000),
    logBufferSize: cfg.get<number>('logBufferSize', 5000),
    autoDetectFiles: cfg.get<boolean>('autoDetectFiles', true),
  };
}

export function onConfigChange(callback: (e: vscode.ConfigurationChangeEvent) => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(SECTION)) {
      callback(e);
    }
  });
}
