import { useEffect } from 'react';
import { Trash2, RefreshCw } from 'lucide-react';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVsCode } from '../hooks/useVsCode';

export function NetworksPage() {
  const { postMessage } = useVsCode();
  const networks = useDashboardStore((s) => s.networks);

  useEffect(() => {
    postMessage('networks:list');
  }, [postMessage]);

  const handleRemove = (id: string) => {
    postMessage('network:remove', { networkId: id });
    setTimeout(() => postMessage('networks:list'), 1500);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-text-primary">Redes</h1>
        <button
          onClick={() => postMessage('networks:list')}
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
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {networks.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-text-muted">
                  Nenhuma rede encontrada
                </td>
              </tr>
            ) : (
              networks.map((net) => (
                <tr key={net.id} className="border-t border-panel-border/50 hover:bg-panel-card-hover transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary">{net.name}</td>
                  <td className="px-4 py-3 text-text-muted font-mono text-xs">{net.id}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-xs bg-accent-purple/10 text-accent-purple">{net.driver}</span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary text-xs">{net.scope}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleRemove(net.id)}
                      className="p-1.5 rounded hover:bg-panel-bg/80 text-accent-red transition-colors"
                      title="Remover rede"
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
