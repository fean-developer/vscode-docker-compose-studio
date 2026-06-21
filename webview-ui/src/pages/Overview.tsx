import { useContainerStore } from '../stores/containerStore';
import { useComposeStore } from '../stores/composeStore';
import { useVsCode } from '../hooks/useVsCode';
import { StatusBadge } from '../components/StatusBadge';

export function Overview() {
  const containers = useContainerStore((s) => s.containers);
  const operationInProgress = useComposeStore((s) => s.operationInProgress);
  const { postMessage } = useVsCode();

  const running = containers.filter((c) => c.status === 'running').length;
  const stopped = containers.filter((c) => c.status !== 'running').length;

  const handleAction = (command: string) => {
    postMessage(command);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold">Docker Compose Stack</h2>
        <p className="text-sm opacity-60 mt-1">
          {containers.length === 0
            ? 'No containers detected'
            : `${running} running, ${stopped} stopped`}
        </p>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 flex-wrap">
        <ActionButton
          label="Start All"
          icon="▶"
          onClick={() => handleAction('stack:start')}
          disabled={!!operationInProgress}
        />
        <ActionButton
          label="Stop All"
          icon="⏹"
          onClick={() => handleAction('stack:stop')}
          disabled={!!operationInProgress}
        />
        <ActionButton
          label="Down"
          icon="🗑"
          onClick={() => handleAction('stack:down')}
          disabled={!!operationInProgress}
          variant="danger"
        />
        <ActionButton
          label="Build"
          icon="📦"
          onClick={() => handleAction('stack:build')}
          disabled={!!operationInProgress}
        />
      </div>

      {/* Operation in progress */}
      {operationInProgress && (
        <div className="px-3 py-2 rounded bg-vscode-input-bg text-sm animate-pulse">
          ⏳ {operationInProgress}
        </div>
      )}

      {/* Container List */}
      {containers.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium opacity-80">Services</h3>
          <div className="divide-y divide-vscode-border">
            {containers.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-medium">{c.service || c.name}</span>
                  <span className="ml-2 text-xs opacity-50">{c.image}</span>
                </div>
                <div className="flex items-center gap-3">
                  {c.ports.length > 0 && (
                    <span className="text-xs opacity-50">
                      {c.ports.map((p) => `${p.host}:${p.container}`).join(', ')}
                    </span>
                  )}
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  disabled,
  variant = 'default',
}: {
  label: string;
  icon: string;
  onClick: () => void;
  disabled: boolean;
  variant?: 'default' | 'danger';
}) {
  const base = 'px-3 py-1.5 text-sm rounded font-medium transition-colors';
  const styles =
    variant === 'danger'
      ? `${base} bg-red-600 hover:bg-red-700 text-white`
      : `${base} bg-vscode-button-bg text-vscode-button-fg hover:bg-vscode-button-hover`;

  return (
    <button onClick={onClick} disabled={disabled} className={`${styles} disabled:opacity-40`}>
      <span className="mr-1">{icon}</span>
      {label}
    </button>
  );
}
