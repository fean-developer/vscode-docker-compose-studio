export interface WebviewMessage {
  command: string;
  payload?: unknown;
  requestId?: string;
}

export type ContainerStatus = 'running' | 'stopped' | 'unhealthy' | 'restarting' | 'exited';

export interface PortMapping {
  host: string;
  container: string;
  protocol?: string;
}

export interface ContainerInfo {
  id: string;
  name: string;
  service: string;
  status: ContainerStatus;
  ports: PortMapping[];
  image: string;
  uptime: string;
  health?: string;
  exitCode?: number;
}

export interface LogEntry {
  service: string;
  timestamp: string;
  message: string;
  level: 'info' | 'warn' | 'error' | 'debug';
}

export interface ServiceDefinition {
  image?: string;
  build?: string | { context: string; dockerfile?: string; args?: Record<string, string> };
  ports?: string[];
  volumes?: string[];
  environment?: Record<string, string> | string[];
  depends_on?: string[] | Record<string, { condition?: string }>;
  networks?: string[];
  command?: string | string[];
  restart?: string;
  container_name?: string;
  [key: string]: unknown;
}

export interface ComposeDocument {
  version?: string;
  services: Record<string, ServiceDefinition>;
  networks?: Record<string, Record<string, unknown>>;
  volumes?: Record<string, Record<string, unknown>>;
}
