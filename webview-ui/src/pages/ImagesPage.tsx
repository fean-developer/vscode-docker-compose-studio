import { useEffect, useState } from 'react';
import { Download, Trash2, RefreshCw, Search } from 'lucide-react';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVsCode } from '../hooks/useVsCode';

export function ImagesPage() {
  const { postMessage } = useVsCode();
  const images = useDashboardStore((s) => s.images);
  const [filter, setFilter] = useState('');
  const [pullInput, setPullInput] = useState('');
  const [pulling, setPulling] = useState(false);

  useEffect(() => {
    postMessage('images:list');
  }, [postMessage]);

  const filtered = images.filter((img) =>
    img.repository.toLowerCase().includes(filter.toLowerCase()) ||
    img.tag.toLowerCase().includes(filter.toLowerCase())
  );

  const handlePull = () => {
    if (!pullInput.trim()) { return; }
    setPulling(true);
    postMessage('image:pull', { imageName: pullInput.trim() });
    setTimeout(() => {
      postMessage('images:list');
      setPulling(false);
      setPullInput('');
    }, 5000);
  };

  const handleRemove = (id: string) => {
    postMessage('image:remove', { imageId: id });
    setTimeout(() => postMessage('images:list'), 1500);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-text-primary">Imagens</h1>
        <button
          onClick={() => postMessage('images:list')}
          className="p-2 rounded-md hover:bg-panel-card-hover text-text-secondary hover:text-accent-cyan transition-colors"
          title="Atualizar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Pull Image */}
      <div className="rounded-lg border border-panel-border bg-panel-card p-4">
        <h3 className="text-sm font-medium text-text-secondary mb-3">Pull Imagem</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={pullInput}
            onChange={(e) => setPullInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePull()}
            placeholder="ex: nginx:alpine, postgres:16, mcr.microsoft.com/mssql/server"
            className="flex-1 px-3 py-2 text-sm rounded-md bg-panel-bg border border-panel-border text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-cyan"
          />
          <button
            onClick={handlePull}
            disabled={pulling || !pullInput.trim()}
            className="px-4 py-2 text-sm rounded-md bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30 hover:bg-accent-cyan/20 transition-colors disabled:opacity-30 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {pulling ? 'Pulling...' : 'Pull'}
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar imagens..."
          className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-panel-card border border-panel-border text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-cyan"
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-panel-border bg-panel-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-text-muted text-left text-xs uppercase tracking-wider bg-panel-bg/50">
              <th className="px-4 py-3">Repository</th>
              <th className="px-4 py-3">Tag</th>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Tamanho</th>
              <th className="px-4 py-3">Criada</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                  Nenhuma imagem encontrada
                </td>
              </tr>
            ) : (
              filtered.map((img) => (
                <tr key={`${img.id}-${img.tag}`} className="border-t border-panel-border/50 hover:bg-panel-card-hover transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary font-mono text-xs">{img.repository}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-xs bg-accent-blue/10 text-accent-blue">{img.tag}</span>
                  </td>
                  <td className="px-4 py-3 text-text-muted font-mono text-xs">{img.id}</td>
                  <td className="px-4 py-3 text-text-secondary text-xs">{img.size}</td>
                  <td className="px-4 py-3 text-text-muted text-xs">{img.created}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleRemove(img.id)}
                      className="p-1.5 rounded hover:bg-panel-bg/80 text-accent-red transition-colors"
                      title="Remover imagem"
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
