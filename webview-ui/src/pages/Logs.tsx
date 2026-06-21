import { useContainerStore } from '../stores/containerStore';
import { useLogStore } from '../stores/logStore';
import { useVsCode } from '../hooks/useVsCode';
import { LogViewer } from '../components/LogViewer';

export function Logs() {
  const containers = useContainerStore((s) => s.containers);
  const { activeService, entries, filter, setActiveService, setFilter, clearEntries } = useLogStore();
  const { postMessage } = useVsCode();

  const handleSelectService = (service: string) => {
    // Stop previous stream
    if (activeService) {
      postMessage('logs:stop', { service: activeService });
    }
    setActiveService(service);
    clearEntries();
    postMessage('logs:start', { service });
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Controls */}
      <div className="flex items-center gap-3">
        {/* Service selector */}
        <select
          value={activeService ?? ''}
          onChange={(e) => e.target.value && handleSelectService(e.target.value)}
          className="px-2 py-1 text-sm rounded bg-vscode-input-bg text-vscode-input-fg border border-vscode-input-border"
        >
          <option value="">Select service...</option>
          {containers.map((c) => (
            <option key={c.id} value={c.service}>
              {c.service || c.name}
            </option>
          ))}
        </select>

        {/* Filter */}
        <input
          type="text"
          placeholder="Filter logs..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 px-2 py-1 text-sm rounded bg-vscode-input-bg text-vscode-input-fg border border-vscode-input-border"
        />

        {/* Clear */}
        <button
          onClick={clearEntries}
          className="px-2 py-1 text-xs rounded bg-vscode-input-bg hover:bg-vscode-list-hover"
        >
          Clear
        </button>
      </div>

      {/* Log viewer */}
      <div className="flex-1 border border-vscode-border rounded overflow-hidden">
        <LogViewer entries={entries} filter={filter} />
      </div>
    </div>
  );
}
