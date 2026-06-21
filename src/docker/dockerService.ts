import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';
import type { CommandResult, ComposeOptions, ContainerInfo, ContainerStatus, DownOptions, PortMapping } from '../types';

const TIMEOUT_MS = 30_000;

export class DockerService {
  private composeCommand: string;

  constructor(composeCommand = 'docker compose') {
    this.composeCommand = composeCommand;
  }

  setComposeCommand(command: string) {
    this.composeCommand = command;
  }

  async composeUp(file: string, options?: ComposeOptions): Promise<CommandResult> {
    const args = ['up', '-d'];
    if (options?.build) {
      args.push('--build');
    }
    if (options?.forceRecreate) {
      args.push('--force-recreate');
    }
    if (options?.services?.length) {
      args.push(...options.services);
    }
    return this.runCommand(file, args);
  }

  async composeStop(file: string, services?: string[]): Promise<CommandResult> {
    const args = ['stop'];
    if (services?.length) {
      args.push(...services);
    }
    return this.runCommand(file, args);
  }

  async composeDown(file: string, options?: DownOptions): Promise<CommandResult> {
    const args = ['down'];
    if (options?.removeVolumes) {
      args.push('-v');
    }
    if (options?.removeOrphans) {
      args.push('--remove-orphans');
    }
    return this.runCommand(file, args);
  }

  async composeRestart(file: string, services?: string[]): Promise<CommandResult> {
    const args = ['restart'];
    if (services?.length) {
      args.push(...services);
    }
    return this.runCommand(file, args);
  }

  async composeBuild(file: string, services?: string[]): Promise<CommandResult> {
    const args = ['up', '--build', '-d'];
    if (services?.length) {
      args.push(...services);
    }
    return this.runCommand(file, args);
  }

  async composePs(file: string): Promise<ContainerInfo[]> {
    const result = await this.runCommand(file, ['ps', '--format', 'json']);
    if (!result.success || !result.stdout.trim()) {
      return [];
    }
    return this.parseContainerList(result.stdout);
  }

  composeLogs(file: string, service: string, tail = 100): ChildProcess {
    const parts = this.composeCommand.split(' ');
    const cmd = parts[0];
    const baseArgs = parts.slice(1);
    const cwd = path.dirname(file);
    const fileName = path.basename(file);

    return spawn(cmd, [...baseArgs, '-f', fileName, 'logs', '-f', '--tail', String(tail), service], {
      cwd,
      shell: true,
    });
  }

  async composeScale(file: string, service: string, replicas: number): Promise<CommandResult> {
    return this.runCommand(file, ['up', '-d', '--scale', `${service}=${replicas}`, service]);
  }

  private runCommand(file: string, args: string[]): Promise<CommandResult> {
    return new Promise((resolve) => {
      const parts = this.composeCommand.split(' ');
      const cmd = parts[0];
      const baseArgs = parts.slice(1);
      const cwd = path.dirname(file);
      const fileName = path.basename(file);
      const fullArgs = [...baseArgs, '-f', fileName, ...args];

      const child = spawn(cmd, fullArgs, { cwd, shell: true });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      const timeout = setTimeout(() => {
        child.kill('SIGTERM');
        resolve({
          success: false,
          stdout,
          stderr: stderr + '\nCommand timed out after 30 seconds',
          exitCode: -1,
        });
      }, TIMEOUT_MS);

      child.on('close', (code) => {
        clearTimeout(timeout);
        resolve({
          success: code === 0,
          stdout,
          stderr,
          exitCode: code ?? -1,
        });
      });

      child.on('error', (err) => {
        clearTimeout(timeout);
        resolve({
          success: false,
          stdout,
          stderr: err.message,
          exitCode: -1,
        });
      });
    });
  }

  parseContainerList(output: string): ContainerInfo[] {
    const containers: ContainerInfo[] = [];
    const lines = output.trim().split('\n');

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }
      try {
        const raw = JSON.parse(line);
        containers.push({
          id: raw.ID || raw.Id || '',
          name: raw.Name || raw.Names || '',
          service: raw.Service || '',
          status: this.parseStatus(raw.State || raw.Status || ''),
          ports: this.parsePorts(raw.Ports || raw.Publishers || ''),
          image: raw.Image || '',
          uptime: raw.RunningFor || raw.Status || '',
          health: raw.Health || undefined,
          exitCode: raw.ExitCode !== undefined ? Number(raw.ExitCode) : undefined,
        });
      } catch {
        // Skip malformed JSON lines
      }
    }
    return containers;
  }

  private parseStatus(status: string): ContainerStatus {
    const lower = status.toLowerCase();
    if (lower.includes('running') || lower === 'up') {
      return 'running';
    }
    if (lower.includes('unhealthy')) {
      return 'unhealthy';
    }
    if (lower.includes('restarting')) {
      return 'restarting';
    }
    if (lower.includes('exited') || lower.includes('dead')) {
      return 'exited';
    }
    return 'stopped';
  }

  private parsePorts(ports: unknown): PortMapping[] {
    if (typeof ports === 'string') {
      return this.parsePortString(ports);
    }
    if (Array.isArray(ports)) {
      return ports
        .filter((p) => p.PublishedPort)
        .map((p) => ({
          host: String(p.PublishedPort),
          container: String(p.TargetPort),
          protocol: p.Protocol || 'tcp',
        }));
    }
    return [];
  }

  private parsePortString(ports: string): PortMapping[] {
    if (!ports) {
      return [];
    }
    const mappings: PortMapping[] = [];
    const parts = ports.split(',').map((s) => s.trim());
    for (const part of parts) {
      const match = part.match(/(\d+)->(\d+)(?:\/(\w+))?/);
      if (match) {
        mappings.push({
          host: match[1],
          container: match[2],
          protocol: match[3] || 'tcp',
        });
      }
    }
    return mappings;
  }
}
