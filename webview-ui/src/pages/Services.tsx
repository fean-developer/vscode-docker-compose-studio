import { useState } from 'react';
import { useContainerStore } from '../stores/containerStore';
import { useVsCode } from '../hooks/useVsCode';
import { StatusBadge } from '../components/StatusBadge';
import type { ContainerInfo } from '../types';

export function Services() {
  const containers = useContainerStore((s) => s.containers);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { postMessage } = useVsCode();

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (containers.length === 0) {
    return (
      <div className="flex items-center justify-center h-full opacity-50">
        <p>No services running. Start your stack to see services here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h2 className="text-lg font-semibold mb-4">Services</h2>
      {containers.map((c) => (
        <ServiceCard
          key={c.id}
          container={c}
          isExpanded={expanded.has(c.id)}
          onToggle={() => toggleExpand(c.id)}
          onAction={(action) => postMessage(action, { service: c.service })}
        />
      ))}
    </div>
  );
}

function ServiceCard({
  container,
  isExpanded,
  onToggle,
  onAction,
}: {
  container: ContainerInfo;
  isExpanded: boolean;
  onToggle: () => void;
  onAction: (action: string) => void;
}) {
  return (
    <div className="border border-vscode-border rounded">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-vscode-list-hover"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs opacity-50">{isExpanded ? '▼' : '▶'}</span>
          <span className="font-medium">{container.service || container.name}</span>
        </div>
        <StatusBadge status={container.status} />
      </button>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-vscode-border">
          <div className="grid grid-cols-2 gap-2 text-sm mt-2">
            <Detail label="Image" value={container.image} />
            <Detail label="Status" value={container.status} />
            <Detail
              label="Ports"
              value={
                container.ports.length > 0
                  ? container.ports.map((p) => `${p.host}:${p.container}`).join(', ')
                  : 'none'
              }
            />
            <Detail label="Uptime" value={container.uptime || '-'} />
            {container.health && <Detail label="Health" value={container.health} />}
            {container.exitCode !== undefined && (
              <Detail label="Exit Code" value={String(container.exitCode)} />
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <SmallButton label="Start" onClick={() => onAction('stack:start')} />
            <SmallButton label="Stop" onClick={() => onAction('stack:stop')} />
            <SmallButton label="Restart" onClick={() => onAction('stack:restart')} />
            <SmallButton label="Logs" onClick={() => onAction('logs:start')} />
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-xs opacity-50">{label}</span>
      <p className="text-sm truncate">{value}</p>
    </div>
  );
}

function SmallButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-2 py-1 text-xs rounded bg-vscode-input-bg hover:bg-vscode-list-hover transition-colors"
    >
      {label}
    </button>
  );
}
