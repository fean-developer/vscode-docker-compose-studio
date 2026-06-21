/** Valid top-level keys in a Docker Compose file */
export const TOP_LEVEL_KEYS = [
  'version',
  'services',
  'networks',
  'volumes',
  'configs',
  'secrets',
  'name',
] as const;

/** Valid keys inside a service definition */
export const SERVICE_KEYS = [
  'image',
  'build',
  'command',
  'entrypoint',
  'container_name',
  'depends_on',
  'deploy',
  'environment',
  'env_file',
  'expose',
  'extra_hosts',
  'healthcheck',
  'hostname',
  'labels',
  'links',
  'logging',
  'network_mode',
  'networks',
  'pid',
  'platform',
  'ports',
  'profiles',
  'pull_policy',
  'restart',
  'secrets',
  'security_opt',
  'stdin_open',
  'stop_grace_period',
  'stop_signal',
  'sysctls',
  'tmpfs',
  'tty',
  'ulimits',
  'user',
  'volumes',
  'volumes_from',
  'working_dir',
] as const;

/** Valid restart policies */
export const RESTART_POLICIES = [
  'no',
  'always',
  'on-failure',
  'unless-stopped',
] as const;

/** Valid network modes */
export const NETWORK_MODES = [
  'bridge',
  'host',
  'none',
] as const;

/** Common Docker images for autocomplete */
export const COMMON_IMAGES = [
  'nginx',
  'node',
  'postgres',
  'mysql',
  'redis',
  'mongo',
  'rabbitmq',
  'elasticsearch',
  'traefik',
  'httpd',
  'alpine',
  'ubuntu',
  'python',
  'openjdk',
  'mcr.microsoft.com/mssql/server',
] as const;

/** Valid depends_on conditions */
export const DEPENDS_ON_CONDITIONS = [
  'service_started',
  'service_healthy',
  'service_completed_successfully',
] as const;

/** Port format regex: "host:container" or "host:container/protocol" */
export const PORT_FORMAT_REGEX = /^(\d+):(\d+)(\/\w+)?$/;

/** Volume format regex: "host:container" or "host:container:mode" */
export const VOLUME_FORMAT_REGEX = /^[^:]+:[^:]+(:(ro|rw))?$/;
