import { useEffect } from 'react';
import { Trash2, RefreshCw } from 'lucide-react';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVsCode } from '../hooks/useVsCode';

export function VolumesPage() {
  const { postMessage } = useVsCode();
  const volumes = useDashboardStore((s) => s.volumes);

  useEffect(() => {
    postMessage('volumes:list');
  }, [postMessage]);

  const handleRemove = (name: string) => {
    postMessage('volume:remove', { volumeName: name });
    setTimeout(() => postMessage('volumes:list'), 1500);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-text-primary">Volumes</h1>
        <button
          onClick={() => postMessage('volumes:list')}
          className="p-2 rounded-md hover:bg-panel-card-hover text-text-secondary hover:text-accent-cyan transition-colors"
          title="Atualizar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-lg border border-panel-border bg-panel-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-text-muted text-left text-xs uppercase tracking-wider bg-panel-bg/50">
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Mountpoint</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {volumes.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-text-muted">
                  Nenhum volume encontrado
                </td>
              </tr>
            ) : (
              volumes.map((vol) => (
                <tr key={vol.name} className="border-t border-panel-border/50 hover:bg-panel-card-hover transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary font-mono text-xs">{vol.name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-xs bg-accent-green/10 text-accent-green">{vol.driver}</span>
                  </td>
                  <td className="px-4 py-3 text-text-muted text-xs font-mono truncate max-w-xs">{vol.mountpoint}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleRemove(vol.name)}
                      className="p-1.5 rounded hover:bg-panel-bg/80 text-accent-red transition-colors"
                      title="Remover volume"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
