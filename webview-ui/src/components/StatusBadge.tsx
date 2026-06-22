import type { ContainerStatus } from '../types';

const STATUS_COLORS: Record<ContainerStatus, string> = {
  running: 'bg-green-500',
  stopped: 'bg-gray-500',
  unhealthy: 'bg-yellow-500',
  starting: 'bg-purple-500',
  stopping: 'bg-purple-500',
  restarting: 'bg-purple-500',
  exited: 'bg-red-500',
};

const STATUS_LABELS: Record<ContainerStatus, string> = {
  running: 'Running',
  stopped: 'Stopped',
  unhealthy: 'Unhealthy',
  starting: 'Starting',
  stopping: 'Stopping',
  restarting: 'Restarting',
  exited: 'Exited',
};

export function StatusBadge({ status }: { status: ContainerStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
