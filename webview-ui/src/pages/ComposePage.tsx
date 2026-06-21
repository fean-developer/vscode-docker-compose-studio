import { useState, useEffect } from 'react';
import { Play, Square, RotateCcw, Hammer, ChevronDown, Plus, Trash2, Edit, ScrollText, ArrowDown, Network, Layers } from 'lucide-react';
import { useComposeStore } from '../stores/composeStore';
import { useContainerStore } from '../stores/containerStore';
import { useLogStore } from '../stores/logStore';
import { useVsCode } from '../hooks/useVsCode';
import { LogViewer } from '../components/LogViewer';
import { ServiceForm } from '../components/ServiceForm';
import type { ServiceDefinition } from '../types';

type SubTab = 'topology' | 'services' | 'logs' | 'builder';

export function ComposePage() {
  const { postMessage } = useVsCode();
  const document = useComposeStore((s) => s.document);
  const composeFiles = useComposeStore((s) => s.composeFiles);
  const activeFile = useComposeStore((s) => s.activeFile);
  const operationInProgress = useComposeStore((s) => s.operationInProgress);
  const containers = useContainerStore((s) => s.containers);
  const [subTab, setSubTab] = useState<SubTab>('topology');

  useEffect(() => {
    postMessage('compose:get');
    postMessage('compose:files:list');
    postMessage('status:get');
  }, [postMessage]);

  const services = document?.services ?? {};
  const serviceNames = Object.keys(services);

  const handleFileSelect = (file: string) => {
    postMessage('compose:file:select', { file });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Layers className="w-5 h-5 text-accent-purple" />
            Compose Manager
          </h1>
          <div className="flex items-center gap-2">
            {/* File Selector */}
            {composeFiles.length > 0 && (
              <select
                value={activeFile || ''}
                onChange={(e) => handleFileSelect(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-md bg-panel-card border border-panel-border text-text-primary focus:outline-none focus:border-accent-cyan"
              >
                {composeFiles.map((f) => (
                  <option key={f} value={f}>{f.split('/').pop()}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Stack Actions */}
        <div className="flex items-center gap-2">
          <StackBtn icon={<Play className="w-3.5 h-3.5" />} label="Start" color="accent-green"
            onClick={() => postMessage('stack:start')} disabled={!!operationInProgress} />
          <StackBtn icon={<Square className="w-3.5 h-3.5" />} label="Stop" color="accent-orange"
            onClick={() => postMessage('stack:stop')} disabled={!!operationInProgress} />
          <StackBtn icon={<ArrowDown className="w-3.5 h-3.5" />} label="Down" color="accent-red"
            onClick={() => postMessage('stack:down')} disabled={!!operationInProgress} />
          <StackBtn icon={<RotateCcw className="w-3.5 h-3.5" />} label="Restart" color="accent-blue"
            onClick={() => postMessage('stack:restart')} disabled={!!operationInProgress} />
          <StackBtn icon={<Hammer className="w-3.5 h-3.5" />} label="Build" color="accent-purple"
            onClick={() => postMessage('stack:build')} disabled={!!operationInProgress} />
          {operationInProgress && (
            <span className="ml-2 text-xs text-accent-cyan animate-pulse">
              {operationInProgress}...
            </span>
          )}
        </div>

        {/* Sub-tabs */}
        <div className="flex gap-1 border-b border-panel-border">
          {(['topology', 'services', 'logs', 'builder'] as SubTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setSubTab(tab)}
              className={`px-3 py-2 text-xs font-medium capitalize transition-colors ${
                subTab === tab
                  ? 'text-accent-cyan border-b-2 border-accent-cyan'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        {subTab === 'topology' && <TopologyView services={services} containers={containers} />}
        {subTab === 'services' && <ServicesView services={services} containers={containers} postMessage={postMessage} />}
        {subTab === 'logs' && <LogsView serviceNames={serviceNames} postMessage={postMessage} />}
        {subTab === 'builder' && <BuilderView services={services} postMessage={postMessage} />}
      </div>
    </div>
  );
}

// --- Topology View ---
function TopologyView({ services, containers }: { services: Record<string, ServiceDefinition>; containers: any[] }) {
  const entries = Object.entries(services);
  if (entries.length === 0) {
    return <div className="text-center text-text-muted py-12">Nenhum serviço no compose file</div>;
  }

  // Build dependency graph
  const deps: Record<string, string[]> = {};
  for (const [name, def] of entries) {
    if (Array.isArray(def.depends_on)) {
      deps[name] = def.depends_on;
    } else if (def.depends_on && typeof def.depends_on === 'object') {
      deps[name] = Object.keys(def.depends_on);
    }
  }

  const getStatus = (name: string) => {
    const c = containers.find((ct) => ct.service === name);
    return c?.status || 'stopped';
  };

  const stateColors: Record<string, string> = {
    running: 'border-accent-green shadow-accent-green/20',
    stopped: 'border-text-muted',
    exited: 'border-accent-red',
    unhealthy: 'border-accent-orange',
    restarting: 'border-accent-blue',
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {entries.map(([name, def]) => {
          const status = getStatus(name);
          const networks = def.networks || [];
          const depsList = deps[name] || [];
          return (
            <div
              key={name}
              className={`rounded-lg border-2 ${stateColors[status] || 'border-panel-border'} bg-panel-card p-4 transition-all hover:bg-panel-card-hover`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-text-primary text-sm">{name}</span>
                <span className={`w-2.5 h-2.5 rounded-full ${status === 'running' ? 'bg-accent-green animate-pulse' : 'bg-text-muted'}`} />
              </div>
              <div className="space-y-1 text-xs text-text-secondary">
                <div className="font-mono">{def.image || 'build'}</div>
                {def.ports && def.ports.length > 0 && (
                  <div className="text-accent-cyan">Ports: {def.ports.join(', ')}</div>
                )}
                {networks.length > 0 && (
                  <div className="flex items-center gap-1 text-accent-purple">
                    <Network className="w-3 h-3" />
                    {networks.join(', ')}
                  </div>
                )}
                {depsList.length > 0 && (
                  <div className="text-accent-orange">depends_on: {depsList.join(', ')}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Services View ---
function ServicesView({ services, containers, postMessage }: { services: Record<string, ServiceDefinition>; containers: any[]; postMessage: Function }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {Object.entries(services).map(([name, def]) => {
        const container = containers.find((c) => c.service === name);
        const isExpanded = expanded === name;
        return (
          <div key={name} className="rounded-lg border border-panel-border bg-panel-card overflow-hidden">
            <button
              onClick={() => setExpanded(isExpanded ? null : name)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-panel-card-hover transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${container?.status === 'running' ? 'bg-accent-green' : 'bg-text-muted'}`} />
                <span className="font-medium text-text-primary text-sm">{name}</span>
                <span className="text-xs text-text-muted font-mono">{def.image || 'build'}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
            {isExpanded && (
              <div className="px-4 pb-4 border-t border-panel-border/50 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs pt-3">
                  {def.image && <Detail label="Image" value={def.image} />}
                  {container?.uptime && <Detail label="Uptime" value={container.uptime} />}
                  {def.restart && <Detail label="Restart" value={def.restart} />}
                  {def.ports?.length && <Detail label="Ports" value={def.ports.join(', ')} />}
                  {def.volumes?.length && <Detail label="Volumes" value={def.volumes.join(', ')} />}
                </div>
                <div className="flex gap-1 pt-1">
                  <SmallBtn label="Start" color="text-accent-green" onClick={() => postMessage('stack:start', { services: [name] })} />
                  <SmallBtn label="Stop" color="text-accent-orange" onClick={() => postMessage('stack:stop', { services: [name] })} />
                  <SmallBtn label="Restart" color="text-accent-blue" onClick={() => postMessage('stack:restart', { services: [name] })} />
                  <SmallBtn label="Logs" color="text-accent-cyan" onClick={() => postMessage('logs:start', { service: name })} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-text-muted">{label}: </span>
      <span className="text-text-secondary font-mono">{value}</span>
    </div>
  );
}

function SmallBtn({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`px-2.5 py-1 rounded text-xs ${color} bg-panel-bg hover:bg-panel-card-hover transition-colors`}>
      {label}
    </button>
  );
}

// --- Logs View ---
function LogsView({ serviceNames, postMessage }: { serviceNames: string[]; postMessage: Function }) {
  const entries = useLogStore((s) => s.entries);
  const filter = useLogStore((s) => s.filter);
  const setFilter = useLogStore((s) => s.setFilter);
  const activeService = useLogStore((s) => s.activeService);
  const setActiveService = useLogStore((s) => s.setActiveService);
  const clearEntries = useLogStore((s) => s.clearEntries);

  const handleServiceChange = (service: string) => {
    if (activeService) {
      postMessage('logs:stop', { service: activeService });
    }
    setActiveService(service);
    clearEntries();
    if (service) {
      postMessage('logs:start', { service });
    }
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex items-center gap-2">
        <select
          value={activeService || ''}
          onChange={(e) => handleServiceChange(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-md bg-panel-card border border-panel-border text-text-primary focus:outline-none focus:border-accent-cyan"
        >
          <option value="">Selecionar serviço...</option>
          {serviceNames.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar logs..."
          className="flex-1 px-3 py-1.5 text-xs rounded-md bg-panel-card border border-panel-border text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-cyan"
        />
        <button onClick={clearEntries} className="px-3 py-1.5 text-xs rounded-md text-text-muted hover:text-text-primary hover:bg-panel-card-hover transition-colors">
          Limpar
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <LogViewer entries={entries} filter={filter} />
      </div>
    </div>
  );
}

// --- Builder View ---
function BuilderView({ services, postMessage }: { services: Record<string, ServiceDefinition>; postMessage: Function }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const handleAddService = (data: any) => {
    const def: any = { image: data.image };
    if (data.ports?.filter((p: string) => p).length) { def.ports = data.ports.filter((p: string) => p); }
    if (data.volumes?.filter((v: string) => v).length) { def.volumes = data.volumes.filter((v: string) => v); }
    if (data.environment?.filter((e: any) => e.key).length) {
      def.environment = Object.fromEntries(data.environment.filter((e: any) => e.key).map((e: any) => [e.key, e.value]));
    }
    postMessage('service:add', { name: data.name, ...def });
    setAdding(false);
  };

  if (adding) {
    return (
      <div>
        <h3 className="text-sm font-medium text-text-primary mb-3">Novo Serviço</h3>
        <ServiceForm onSave={handleAddService} onCancel={() => setAdding(false)} />
      </div>
    );
  }

  if (editing && services[editing]) {
    const def = services[editing];
    let envEntries: { key: string; value: string }[] = [];
    if (Array.isArray(def.environment)) {
      envEntries = def.environment.map((e) => { const [k, ...v] = String(e).split('='); return { key: k, value: v.join('=') }; });
    } else if (def.environment && typeof def.environment === 'object') {
      envEntries = Object.entries(def.environment).map(([key, value]) => ({ key, value }));
    }
    const initial = {
      name: editing,
      image: def.image ?? '',
      ports: def.ports?.length ? def.ports : [''],
      volumes: def.volumes?.length ? def.volumes : [''],
      environment: envEntries.length > 0 ? envEntries : [{ key: '', value: '' }],
    };

    return (
      <div>
        <h3 className="text-sm font-medium text-text-primary mb-3">Editar: {editing}</h3>
        <ServiceForm
          initial={initial}
          onSave={(data: any) => {
            const changes: any = { image: data.image };
            if (data.ports?.filter((p: string) => p).length) { changes.ports = data.ports.filter((p: string) => p); }
            if (data.volumes?.filter((v: string) => v).length) { changes.volumes = data.volumes.filter((v: string) => v); }
            if (data.environment?.filter((e: any) => e.key).length) {
              changes.environment = Object.fromEntries(data.environment.filter((e: any) => e.key).map((e: any) => [e.key, e.value]));
            }
            postMessage('service:update', { name: data.name, changes });
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-secondary">{Object.keys(services).length} serviços</span>
        <button
          onClick={() => setAdding(true)}
          className="px-3 py-1.5 text-xs rounded-md bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30 hover:bg-accent-cyan/20 transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Adicionar
        </button>
      </div>
      {Object.entries(services).map(([name, def]) => (
        <div key={name} className="flex items-center justify-between px-4 py-3 rounded-lg border border-panel-border bg-panel-card hover:bg-panel-card-hover transition-colors">
          <div>
            <span className="font-medium text-text-primary text-sm">{name}</span>
            <span className="ml-2 text-xs text-text-muted font-mono">{def.image || 'build'}</span>
          </div>
          <div className="flex gap-1">
            <button onClick={() => setEditing(name)} className="p-1.5 rounded hover:bg-panel-bg text-accent-cyan transition-colors">
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => postMessage('service:remove', { name })} className="p-1.5 rounded hover:bg-panel-bg text-accent-red transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function StackBtn({ icon, label, color, onClick, disabled }: {
  icon: React.ReactNode; label: string; color: string;
  onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 text-xs rounded-md bg-${color}/10 text-${color} border border-${color}/30 hover:bg-${color}/20 transition-colors disabled:opacity-30 flex items-center gap-1.5`}
    >
      {icon}
      {label}
    </button>
  );
}
