export interface ComposeDocument {
  version?: string;
  services: Record<string, ServiceDefinition>;
  networks?: Record<string, NetworkDefinition>;
  volumes?: Record<string, VolumeDefinition>;
}

export interface ServiceDefinition {
  image?: string;
  build?: string | BuildConfig;
  ports?: string[];
  volumes?: string[];
  environment?: Record<string, string> | string[];
  depends_on?: string[] | Record<string, DependsOnConfig>;
  networks?: string[];
  command?: string | string[];
  restart?: string;
  healthcheck?: HealthcheckConfig;
  container_name?: string;
  [key: string]: unknown;
}

export interface BuildConfig {
  context: string;
  dockerfile?: string;
  args?: Record<string, string>;
}

export interface DependsOnConfig {
  condition?: 'service_started' | 'service_healthy' | 'service_completed_successfully';
}

export interface HealthcheckConfig {
  test?: string | string[];
  interval?: string;
  timeout?: string;
  retries?: number;
  start_period?: string;
}

export interface NetworkDefinition {
  driver?: string;
  external?: boolean;
  name?: string;
  [key: string]: unknown;
}

export interface VolumeDefinition {
  driver?: string;
  external?: boolean;
  name?: string;
  [key: string]: unknown;
}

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

export type ContainerStatus = 'running' | 'stopped' | 'unhealthy' | 'restarting' | 'exited';

export interface CommandResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface LogEntry {
  service: string;
  timestamp: string;
  message: string;
  level: 'info' | 'warn' | 'error' | 'debug';
}

export interface ValidationError {
  message: string;
  range: { start: Position; end: Position };
  severity: 'error' | 'warning' | 'info';
  code?: string;
}

export interface Position {
  line: number;
  character: number;
}

export interface WebviewMessage {
  command: string;
  payload?: unknown;
  requestId?: string;
}

export interface ComposeOptions {
  detach?: boolean;
  build?: boolean;
  forceRecreate?: boolean;
  services?: string[];
}

export interface DownOptions {
  removeVolumes?: boolean;
  removeOrphans?: boolean;
}
