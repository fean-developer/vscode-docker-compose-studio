import { useEffect, useState } from 'react';
import { Play, Square, RotateCcw, Trash2, ScrollText, RefreshCw } from 'lucide-react';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVsCode } from '../hooks/useVsCode';
import type { DockerContainer } from '../types';

export function ContainersPage() {
  const { postMessage } = useVsCode();
  const containers = useDashboardStore((s) => s.containers);
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    postMessage('containers:list');
  }, [postMessage]);

  const filtered = containers.filter((c) =>
    c.name.toLowerCase().includes(filter.toLowerCase()) ||
    c.image.toLowerCase().includes(filter.toLowerCase())
  );

  const doAction = async (action: string, id: string) => {
    setBusy(id);
    postMessage(`container:${action}`, { containerId: id });
    // Refresh after a short delay
    setTimeout(() => {
      postMessage('containers:list');
      setBusy(null);
    }, 1500);
  };

  const stateColors: Record<string, string> = {
    running: 'text-accent-green',
    stopped: 'text-text-muted',
    exited: 'text-accent-red',
    unhealthy: 'text-accent-orange',
    restarting: 'text-accent-blue',
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-text-primary">Containers</h1>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar containers..."
            className="px-3 py-1.5 text-sm rounded-md bg-panel-card border border-panel-border text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-cyan w-64"
          />
          <button
            onClick={() => postMessage('containers:list')}
            className="p-2 rounded-md hover:bg-panel-card-hover text-text-secondary hover:text-accent-cyan transition-colors"
            title="Atualizar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-panel-border bg-panel-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-text-muted text-left text-xs uppercase tracking-wider bg-panel-bg/50">
              <th className="px-4 py-3">Container</th>
              <th className="px-4 py-3">Imagem</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Ports</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                  {containers.length === 0 ? 'Nenhum container encontrado' : 'Nenhum resultado para o filtro'}
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-panel-border/50 hover:bg-panel-card-hover transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-text-primary">{c.name}</div>
                    <div className="text-xs text-text-muted font-mono">{c.id}</div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary font-mono text-xs">{c.image}</td>
                  <td className="px-4 py-3">
                    <span className={`flex items-center gap-1.5 text-xs font-medium ${stateColors[c.state] || 'text-text-muted'}`}>
                      <span className="w-2 h-2 rounded-full bg-current" />
                      {c.state}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-xs">{c.status}</td>
                  <td className="px-4 py-3 text-text-muted text-xs font-mono">{c.ports || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {c.state !== 'running' && (
                        <ActionBtn icon={<Play className="w-3.5 h-3.5" />} title="Start" color="text-accent-green"
                          onClick={() => doAction('start', c.id)} disabled={busy === c.id} />
                      )}
                      {c.state === 'running' && (
                        <ActionBtn icon={<Square className="w-3.5 h-3.5" />} title="Stop" color="text-accent-orange"
                          onClick={() => doAction('stop', c.id)} disabled={busy === c.id} />
                      )}
                      <ActionBtn icon={<RotateCcw className="w-3.5 h-3.5" />} title="Restart" color="text-accent-blue"
                        onClick={() => doAction('restart', c.id)} disabled={busy === c.id} />
                      <ActionBtn icon={<ScrollText className="w-3.5 h-3.5" />} title="Logs" color="text-accent-cyan"
                        onClick={() => postMessage('container:logs', { containerId: c.id })} disabled={busy === c.id} />
                      <ActionBtn icon={<Trash2 className="w-3.5 h-3.5" />} title="Remove" color="text-accent-red"
                        onClick={() => doAction('remove', c.id)} disabled={busy === c.id} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ActionBtn({ icon, title, color, onClick, disabled }: {
  icon: React.ReactNode; title: string; color: string;
  onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded hover:bg-panel-bg/80 ${color} transition-colors disabled:opacity-30`}
    >
      {icon}
    </button>
  );
}
