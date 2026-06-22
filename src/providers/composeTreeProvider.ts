import * as vscode from 'vscode';
import * as path from 'path';
import { StatusProvider } from './statusProvider';
import { ComposeFileDetector } from '../utils/fileUtils';
import type { ContainerInfo, ContainerStatus } from '../types';

type TreeItemType = 'file' | 'service';

interface ComposeTreeItem {
  type: TreeItemType;
  label: string;
  filePath?: string;
  container?: ContainerInfo;
}

const STATUS_ICONS: Record<ContainerStatus, vscode.ThemeIcon> = {
  running: new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('testing.iconPassed')),
  stopped: new vscode.ThemeIcon('circle-outline', new vscode.ThemeColor('disabledForeground')),
  unhealthy: new vscode.ThemeIcon('warning', new vscode.ThemeColor('editorWarning.foreground')),
  starting: new vscode.ThemeIcon('sync~spin', new vscode.ThemeColor('charts.purple')),
  stopping: new vscode.ThemeIcon('sync~spin', new vscode.ThemeColor('charts.purple')),
  restarting: new vscode.ThemeIcon('sync~spin', new vscode.ThemeColor('charts.purple')),
  exited: new vscode.ThemeIcon('circle-slash', new vscode.ThemeColor('errorForeground')),
};

export class ComposeTreeProvider implements vscode.TreeDataProvider<ComposeTreeItem>, vscode.Disposable {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<ComposeTreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
  private disposables: vscode.Disposable[] = [];

  constructor(
    private readonly fileDetector: ComposeFileDetector,
    private readonly statusProvider: StatusProvider
  ) {
    this.disposables.push(
      fileDetector.onFilesChanged(() => this.refresh()),
      statusProvider.onStatusChange(() => this.refresh())
    );
  }

  refresh() {
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: ComposeTreeItem): vscode.TreeItem {
    if (element.type === 'file') {
      const item = new vscode.TreeItem(
        element.label,
        vscode.TreeItemCollapsibleState.Expanded
      );
      item.iconPath = new vscode.ThemeIcon('file');
      item.contextValue = 'composeFile';
      item.tooltip = element.filePath;
      return item;
    }

    // Service/container item
    const container = element.container!;
    const item = new vscode.TreeItem(
      container.service || container.name,
      vscode.TreeItemCollapsibleState.None
    );
    item.iconPath = STATUS_ICONS[container.status] ?? STATUS_ICONS.stopped;
    item.contextValue = 'composeService';
    item.description = container.status;

    const portInfo = container.ports.map((p) => `${p.host}:${p.container}`).join(', ');
    item.tooltip = new vscode.MarkdownString(
      `**${container.service}**\n\n` +
      `- **Image:** ${container.image}\n` +
      `- **Status:** ${container.status}\n` +
      `- **Ports:** ${portInfo || 'none'}\n` +
      `- **Uptime:** ${container.uptime}`
    );

    return item;
  }

  getChildren(element?: ComposeTreeItem): ComposeTreeItem[] {
    if (!element) {
      // Root level: compose files
      const files = this.fileDetector.getFiles();
      if (files.length === 0) {
        return [];
      }
      return files.map((f) => ({
        type: 'file' as const,
        label: path.basename(f),
        filePath: f,
      }));
    }

    if (element.type === 'file') {
      // File level: show containers for this file
      const containers = this.statusProvider.getContainers();
      return containers.map((c) => ({
        type: 'service' as const,
        label: c.service || c.name,
        container: c,
      }));
    }

    return [];
  }

  dispose() {
    this._onDidChangeTreeData.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
