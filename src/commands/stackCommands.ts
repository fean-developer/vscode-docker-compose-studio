import * as vscode from 'vscode';
import { DockerService } from '../docker/dockerService';
import { StatusProvider } from '../providers/statusProvider';
import { ComposeFileDetector } from '../utils/fileUtils';

export class StackCommands implements vscode.Disposable {
  private busy = false;
  private statusBarItem: vscode.StatusBarItem;
  private disposables: vscode.Disposable[] = [];

  constructor(
    private readonly docker: DockerService,
    private readonly statusProvider: StatusProvider,
    private readonly fileDetector: ComposeFileDetector
  ) {
    this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.statusBarItem.name = 'Docker Composer Studio';
  }

  register(context: vscode.ExtensionContext) {
    this.disposables.push(
      vscode.commands.registerCommand('dockerComposeStudio.start', () => this.start()),
      vscode.commands.registerCommand('dockerComposeStudio.stop', () => this.stop()),
      vscode.commands.registerCommand('dockerComposeStudio.down', () => this.down()),
      vscode.commands.registerCommand('dockerComposeStudio.restart', () => this.restart()),
      vscode.commands.registerCommand('dockerComposeStudio.build', () => this.build()),
    );

    for (const d of this.disposables) {
      context.subscriptions.push(d);
    }
  }

  private async start() {
    const file = await this.selectComposeFile();
    if (!file) {
      return;
    }
    await this.runWithProgress('Starting stack...', async () => {
      const result = await this.docker.composeUp(file);
      if (result.success) {
        this.statusProvider.startPolling(file);
        vscode.window.showInformationMessage('Docker Compose: Stack started successfully');
      } else {
        vscode.window.showErrorMessage(`Docker Compose: Failed to start\n${result.stderr}`);
      }
    });
  }

  private async stop() {
    const file = await this.selectComposeFile();
    if (!file) {
      return;
    }
    await this.runWithProgress('Stopping stack...', async () => {
      const result = await this.docker.composeStop(file);
      if (result.success) {
        vscode.window.showInformationMessage('Docker Compose: Stack stopped');
      } else {
        vscode.window.showErrorMessage(`Docker Compose: Failed to stop\n${result.stderr}`);
      }
    });
  }

  private async down() {
    const file = await this.selectComposeFile();
    if (!file) {
      return;
    }
    await this.runWithProgress('Downing stack...', async () => {
      const result = await this.docker.composeDown(file);
      if (result.success) {
        this.statusProvider.stopPolling();
        vscode.window.showInformationMessage('Docker Compose: Stack removed');
      } else {
        vscode.window.showErrorMessage(`Docker Compose: Failed to down\n${result.stderr}`);
      }
    });
  }

  private async restart() {
    const file = await this.selectComposeFile();
    if (!file) {
      return;
    }
    await this.runWithProgress('Restarting stack...', async () => {
      const result = await this.docker.composeRestart(file);
      if (result.success) {
        vscode.window.showInformationMessage('Docker Compose: Stack restarted');
      } else {
        vscode.window.showErrorMessage(`Docker Compose: Failed to restart\n${result.stderr}`);
      }
    });
  }

  private async build() {
    const file = await this.selectComposeFile();
    if (!file) {
      return;
    }
    await this.runWithProgress('Building stack...', async () => {
      const result = await this.docker.composeBuild(file);
      if (result.success) {
        this.statusProvider.startPolling(file);
        vscode.window.showInformationMessage('Docker Compose: Stack built and started');
      } else {
        vscode.window.showErrorMessage(`Docker Compose: Build failed\n${result.stderr}`);
      }
    });
  }

  private async selectComposeFile(): Promise<string | undefined> {
    if (this.busy) {
      vscode.window.showWarningMessage('Docker Compose: An operation is already in progress');
      return undefined;
    }

    const files = this.fileDetector.getFiles();
    if (files.length === 0) {
      vscode.window.showWarningMessage('No Docker Compose files found in workspace');
      return undefined;
    }

    if (files.length === 1) {
      return files[0];
    }

    const pick = await vscode.window.showQuickPick(
      files.map((f) => ({
        label: f.split('/').pop() ?? f,
        description: f,
        file: f,
      })),
      { placeHolder: 'Select a Docker Compose file' }
    );

    return pick?.file;
  }

  private async runWithProgress(title: string, task: () => Promise<void>) {
    if (this.busy) {
      vscode.window.showWarningMessage('Docker Compose: An operation is already in progress');
      return;
    }

    this.busy = true;
    this.statusBarItem.text = `$(sync~spin) ${title}`;
    this.statusBarItem.show();

    try {
      await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title },
        () => task()
      );
    } finally {
      this.busy = false;
      this.statusBarItem.hide();
    }
  }

  dispose() {
    this.statusBarItem.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
