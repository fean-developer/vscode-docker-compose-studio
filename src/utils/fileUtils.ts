import * as vscode from 'vscode';

const COMPOSE_PATTERNS = [
  '**/compose.yaml',
  '**/compose.yml',
  '**/docker-compose.yaml',
  '**/docker-compose.yml',
];

const COMPOSE_GLOB = '{**/compose.yaml,**/compose.yml,**/docker-compose.yaml,**/docker-compose.yml}';

export class ComposeFileDetector implements vscode.Disposable {
  private files: string[] = [];
  private watcher: vscode.FileSystemWatcher | undefined;
  private readonly _onFilesChanged = new vscode.EventEmitter<string[]>();
  readonly onFilesChanged = this._onFilesChanged.event;

  async scan(): Promise<string[]> {
    const uris = await vscode.workspace.findFiles(COMPOSE_GLOB, '**/node_modules/**');
    this.files = uris.map((u) => u.fsPath).sort();
    return this.files;
  }

  startWatching(): void {
    if (this.watcher) {
      return;
    }
    this.watcher = vscode.workspace.createFileSystemWatcher(COMPOSE_GLOB);

    this.watcher.onDidCreate(() => this.refresh());
    this.watcher.onDidDelete(() => this.refresh());
    this.watcher.onDidChange(() => this._onFilesChanged.fire(this.files));
  }

  getFiles(): string[] {
    return this.files;
  }

  addFile(file: string): string[] {
    this.files = Array.from(new Set([...this.files, file])).sort();
    this._onFilesChanged.fire(this.files);
    return this.files;
  }

  private async refresh() {
    await this.scan();
    this._onFilesChanged.fire(this.files);
  }

  dispose() {
    this.watcher?.dispose();
    this._onFilesChanged.dispose();
  }
}

export function isComposeFile(filePath: string): boolean {
  const name = filePath.split('/').pop()?.toLowerCase() ?? '';
  return (
    name === 'compose.yaml' ||
    name === 'compose.yml' ||
    name === 'docker-compose.yaml' ||
    name === 'docker-compose.yml'
  );
}
