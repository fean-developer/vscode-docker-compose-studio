export interface WebviewMessage {
  command: string;
  payload?: unknown;
  requestId?: string;
}

export type ContainerStatus = 'running' | 'stopped' | 'unhealthy' | 'starting' | 'stopping' | 'restarting' | 'exited';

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
  env_file?: string | string[];
  depends_on?: string[] | Record<string, { condition?: string }>;
  networks?: string[];
  command?: string | string[];
  restart?: string;
  container_name?: string;
  healthcheck?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ComposeDocument {
  version?: string;
  services: Record<string, ServiceDefinition>;
  networks?: Record<string, Record<string, unknown>>;
  volumes?: Record<string, Record<string, unknown>>;
}

// --- Docker System Types ---

export interface DockerSystemInfo {
  hostname: string;
  dockerVersion: string;
  apiVersion: string;
  os: string;
  architecture: string;
  cpus: number;
  memory: string;
  storageDriver: string;
  containersRunning: number;
  containersStopped: number;
  containersPaused: number;
  images: number;
}

export interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export interface DockerNetwork {
  id: string;
  name: string;
  driver: string;
  scope: string;
}

export interface DockerVolume {
  name: string;
  driver: string;
  mountpoint: string;
}

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  state: ContainerStatus;
  ports: string;
  created: string;
}

export interface DashboardData {
  systemInfo: DockerSystemInfo;
  containers: DockerContainer[];
  images: DockerImage[];
  networks: DockerNetwork[];
  volumes: DockerVolume[];
}
