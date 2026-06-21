import * as vscode from 'vscode';
import { ChildProcess } from 'child_process';
import { DockerService } from '../docker/dockerService';
import type { LogEntry } from '../types';

const MAX_BUFFER_SIZE = 5000;

export class LogProvider implements vscode.Disposable {
  private streams = new Map<string, ChildProcess>();
  private history = new Map<string, LogEntry[]>();
  private readonly _onLogLine = new vscode.EventEmitter<LogEntry>();
  readonly onLogLine = this._onLogLine.event;

  constructor(private readonly docker: DockerService) {}

  startStreaming(file: string, service: string) {
    // Stop existing stream for this service
    this.stopStreaming(service);

    const child = this.docker.composeLogs(file, service);
    this.streams.set(service, child);

    const processLine = (raw: string) => {
      const lines = raw.split('\n');
      for (const line of lines) {
        if (!line.trim()) {
          continue;
        }
        const entry = this.parseLine(service, line);
        this.appendToHistory(service, entry);
        this._onLogLine.fire(entry);
      }
    };

    child.stdout?.on('data', (data: Buffer) => processLine(data.toString()));
    child.stderr?.on('data', (data: Buffer) => processLine(data.toString()));

    child.on('close', () => {
      this.streams.delete(service);
    });
  }

  stopStreaming(service: string) {
    const child = this.streams.get(service);
    if (child) {
      child.kill('SIGTERM');
      this.streams.delete(service);
    }
  }

  getHistory(service: string): LogEntry[] {
    return this.history.get(service) ?? [];
  }

  clearHistory(service: string) {
    this.history.delete(service);
  }

  private parseLine(service: string, raw: string): LogEntry {
    // Docker compose log format: "service-1  | timestamp message"
    // or just "message"
    let message = raw;
    let timestamp = new Date().toISOString();

    // Try to extract timestamp from common formats
    const isoMatch = raw.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}[\d.]*Z?)\s+(.*)/);
    if (isoMatch) {
      timestamp = isoMatch[1];
      message = isoMatch[2];
    }

    // Strip "service-1 |" prefix if present
    const pipeMatch = message.match(/^\S+\s*\|\s*(.*)/);
    if (pipeMatch) {
      message = pipeMatch[1];
    }

    return {
      service,
      timestamp,
      message,
      level: this.detectLevel(message),
    };
  }

  private detectLevel(message: string): LogEntry['level'] {
    const upper = message.toUpperCase();
    if (upper.includes('ERROR') || upper.includes('FATAL') || upper.includes('PANIC')) {
      return 'error';
    }
    if (upper.includes('WARN')) {
      return 'warn';
    }
    if (upper.includes('DEBUG') || upper.includes('TRACE')) {
      return 'debug';
    }
    return 'info';
  }

  private appendToHistory(service: string, entry: LogEntry) {
    let entries = this.history.get(service);
    if (!entries) {
      entries = [];
      this.history.set(service, entries);
    }
    entries.push(entry);
    // Trim buffer if over limit
    if (entries.length > MAX_BUFFER_SIZE) {
      entries.splice(0, entries.length - MAX_BUFFER_SIZE);
    }
  }

  dispose() {
    for (const [service] of this.streams) {
      this.stopStreaming(service);
    }
    this._onLogLine.dispose();
  }
}
