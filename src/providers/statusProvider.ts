import * as vscode from 'vscode';
import { DockerService } from '../docker/dockerService';
import type { ContainerInfo } from '../types';

const DEFAULT_POLL_INTERVAL = 2000;

export class StatusProvider implements vscode.Disposable {
  private containers: ContainerInfo[] = [];
  private pollTimer: ReturnType<typeof setInterval> | undefined;
  private activeFile: string | undefined;
  private readonly _onStatusChange = new vscode.EventEmitter<ContainerInfo[]>();
  readonly onStatusChange = this._onStatusChange.event;

  constructor(private readonly docker: DockerService) {}

  startPolling(file: string, interval = DEFAULT_POLL_INTERVAL) {
    this.stopPolling();
    this.activeFile = file;
    this.poll();
    this.pollTimer = setInterval(() => this.poll(), interval);
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
    this.activeFile = undefined;
  }

  getContainers(): ContainerInfo[] {
    return this.containers;
  }

  private async poll() {
    if (!this.activeFile) {
      return;
    }
    try {
      const newContainers = await this.docker.composePs(this.activeFile);
      const changed = JSON.stringify(newContainers) !== JSON.stringify(this.containers);
      this.containers = newContainers;
      if (changed) {
        this._onStatusChange.fire(this.containers);
      }
    } catch {
      // Silently skip poll errors — next poll will retry
    }
  }

  dispose() {
    this.stopPolling();
    this._onStatusChange.dispose();
  }
}
