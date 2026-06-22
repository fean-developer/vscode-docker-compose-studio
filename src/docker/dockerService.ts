import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';
import type {
  CommandResult, ComposeOptions, ContainerInfo, ContainerStatus, DownOptions,
  PortMapping, DockerSystemInfo, DockerImage, DockerNetwork, DockerVolume, DockerContainer
} from '../types';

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

  async composeRemove(file: string, services?: string[]): Promise<CommandResult> {
    const args = ['rm', '-f', '-s'];
    if (services?.length) {
      args.push(...services);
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

    return spawn(cmd, [...baseArgs, '-f', fileName, 'logs', '-f', '--tail', String(tail), service], { cwd });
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

      const child = spawn(cmd, fullArgs, { cwd });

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
          status: this.parseStatus(raw.State || raw.Status || '', raw.Health || ''),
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

  private parseStatus(status: string, health = ''): ContainerStatus {
    const lower = status.toLowerCase();
    const healthLower = health.toLowerCase();
    if (healthLower.includes('starting') || lower.includes('health: starting') || lower.includes('starting')) {
      return 'starting';
    }
    if (healthLower.includes('unhealthy') || lower.includes('unhealthy')) {
      return 'unhealthy';
    }
    if (lower.includes('restarting')) {
      return 'restarting';
    }
    if (lower.includes('stopping') || lower.includes('removing') || lower.includes('removal')) {
      return 'stopping';
    }
    if (lower.includes('running') || lower === 'up') {
      return 'running';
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

  // --- Docker System Commands ---

  async getSystemInfo(): Promise<DockerSystemInfo> {
    const result = await this.runDockerCommand(['system', 'info', '--format', '{{json .}}']);
    const vResult = await this.runDockerCommand(['version', '--format', '{{json .}}']);

    let info: DockerSystemInfo = {
      hostname: '', dockerVersion: '', apiVersion: '', os: '',
      architecture: '', cpus: 0, memory: '', storageDriver: '',
      containersRunning: 0, containersStopped: 0, containersPaused: 0, images: 0,
    };

    if (result.success) {
      try {
        const raw = JSON.parse(result.stdout.trim());
        info.hostname = raw.Name || '';
        info.os = raw.OperatingSystem || '';
        info.architecture = raw.Architecture || '';
        info.cpus = raw.NCPU || 0;
        info.memory = this.formatBytes(raw.MemTotal || 0);
        info.storageDriver = raw.Driver || '';
        info.containersRunning = raw.ContainersRunning || 0;
        info.containersStopped = raw.ContainersStopped || 0;
        info.containersPaused = raw.ContainersPaused || 0;
        info.images = raw.Images || 0;
      } catch {
        // ignore parse errors
      }
    }

    if (vResult.success) {
      try {
        const raw = JSON.parse(vResult.stdout.trim());
        info.dockerVersion = raw.Server?.Version || raw.Client?.Version || '';
        info.apiVersion = raw.Server?.ApiVersion || raw.Client?.ApiVersion || '';
      } catch {
        // ignore parse errors
      }
    }

    return info;
  }

  async listAllContainers(): Promise<DockerContainer[]> {
    const result = await this.runDockerCommand([
      'ps', '-a', '--format', '{{json .}}'
    ]);
    if (!result.success || !result.stdout.trim()) {
      return [];
    }
    const containers: DockerContainer[] = [];
    for (const line of result.stdout.trim().split('\n')) {
      if (!line.trim()) { continue; }
      try {
        const raw = JSON.parse(line);
        containers.push({
          id: (raw.ID || '').substring(0, 12),
          name: (raw.Names || '').replace(/^\//, ''),
          image: raw.Image || '',
          status: raw.Status || '',
          state: this.parseStatus(raw.State || raw.Status || ''),
          ports: raw.Ports || '',
          created: raw.CreatedAt || raw.RunningFor || '',
        });
      } catch {
        // skip
      }
    }
    return containers;
  }

  async listImages(): Promise<DockerImage[]> {
    const result = await this.runDockerCommand([
      'images', '--format', '{{json .}}'
    ]);
    if (!result.success || !result.stdout.trim()) {
      return [];
    }
    const images: DockerImage[] = [];
    for (const line of result.stdout.trim().split('\n')) {
      if (!line.trim()) { continue; }
      try {
        const raw = JSON.parse(line);
        images.push({
          id: (raw.ID || '').substring(0, 12),
          repository: raw.Repository || '',
          tag: raw.Tag || '',
          size: raw.Size || '',
          created: raw.CreatedSince || raw.CreatedAt || '',
        });
      } catch {
        // skip
      }
    }
    return images;
  }

  async listNetworks(): Promise<DockerNetwork[]> {
    const result = await this.runDockerCommand([
      'network', 'ls', '--format', '{{json .}}'
    ]);
    if (!result.success || !result.stdout.trim()) {
      return [];
    }
    const networks: DockerNetwork[] = [];
    for (const line of result.stdout.trim().split('\n')) {
      if (!line.trim()) { continue; }
      try {
        const raw = JSON.parse(line);
        networks.push({
          id: (raw.ID || '').substring(0, 12),
          name: raw.Name || '',
          driver: raw.Driver || '',
          scope: raw.Scope || '',
        });
      } catch {
        // skip
      }
    }
    return networks;
  }

  async listVolumes(): Promise<DockerVolume[]> {
    const result = await this.runDockerCommand([
      'volume', 'ls', '--format', '{{json .}}'
    ]);
    if (!result.success || !result.stdout.trim()) {
      return [];
    }
    const volumes: DockerVolume[] = [];
    for (const line of result.stdout.trim().split('\n')) {
      if (!line.trim()) { continue; }
      try {
        const raw = JSON.parse(line);
        volumes.push({
          name: raw.Name || '',
          driver: raw.Driver || '',
          mountpoint: raw.Mountpoint || '',
        });
      } catch {
        // skip
      }
    }
    return volumes;
  }

  async pullImage(imageName: string): Promise<CommandResult> {
    return this.runDockerCommand(['pull', imageName]);
  }

  async removeImage(imageId: string): Promise<CommandResult> {
    return this.runDockerCommand(['rmi', imageId]);
  }

  async startContainer(containerId: string): Promise<CommandResult> {
    return this.runDockerCommand(['start', containerId]);
  }

  async stopContainer(containerId: string): Promise<CommandResult> {
    return this.runDockerCommand(['stop', containerId]);
  }

  async restartContainer(containerId: string): Promise<CommandResult> {
    return this.runDockerCommand(['restart', containerId]);
  }

  async removeContainer(containerId: string, force = false): Promise<CommandResult> {
    const args = ['rm'];
    if (force) { args.push('-f'); }
    args.push(containerId);
    return this.runDockerCommand(args);
  }

  async removeNetwork(networkId: string): Promise<CommandResult> {
    return this.runDockerCommand(['network', 'rm', networkId]);
  }

  async removeVolume(volumeName: string): Promise<CommandResult> {
    return this.runDockerCommand(['volume', 'rm', volumeName]);
  }

  async getContainerLogHistory(containerId: string, tail = 200): Promise<CommandResult> {
    return this.runDockerCommand(['logs', '--tail', String(tail), containerId]);
  }

  getContainerLogs(containerId: string, tail = 200): ChildProcess {
    return spawn('docker', ['logs', '-f', '--tail', String(tail), containerId]);
  }

  private runDockerCommand(args: string[]): Promise<CommandResult> {
    return new Promise((resolve) => {
      const child = spawn('docker', args);
      let stdout = '';
      let stderr = '';
      child.stdout?.on('data', (data: Buffer) => { stdout += data.toString(); });
      child.stderr?.on('data', (data: Buffer) => { stderr += data.toString(); });
      const timeout = setTimeout(() => {
        child.kill('SIGTERM');
        resolve({ success: false, stdout, stderr: stderr + '\nCommand timed out', exitCode: -1 });
      }, TIMEOUT_MS);
      child.on('close', (code) => {
        clearTimeout(timeout);
        resolve({ success: code === 0, stdout, stderr, exitCode: code ?? -1 });
      });
      child.on('error', (err) => {
        clearTimeout(timeout);
        resolve({ success: false, stdout, stderr: err.message, exitCode: -1 });
      });
    });
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) { return '0 B'; }
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
  }
}
