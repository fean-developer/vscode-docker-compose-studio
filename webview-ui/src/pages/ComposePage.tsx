import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ChevronDown, Code2, Database, Edit, Eye, FileText, Hammer, Layers,
  Network, Plus, RotateCcw, Save, ScrollText, Settings2, Square, Trash2, Variable, Play, FilePlus2,
  FolderOpen, Search,
} from 'lucide-react';
import { useComposeStore } from '../stores/composeStore';
import { useContainerStore } from '../stores/containerStore';
import { useLogStore } from '../stores/logStore';
import { useVsCode } from '../hooks/useVsCode';
import { LogViewer } from '../components/LogViewer';
import { ServiceForm } from '../components/ServiceForm';
import type { ComposeDocument, ServiceDefinition } from '../types';

type SubTab = 'overview' | 'topology' | 'services' | 'variables' | 'resources' | 'yaml' | 'logs' | 'builder';
type PostMessage = (command: string, payload?: unknown, requestId?: string) => void;

const SUB_TABS: { id: SubTab; label: string; icon: typeof Eye }[] = [
  { id: 'overview', label: 'Visao geral', icon: Eye },
  { id: 'topology', label: 'Topologia', icon: Layers },
  { id: 'services', label: 'Services', icon: Settings2 },
  { id: 'variables', label: 'Variaveis', icon: Variable },
  { id: 'resources', label: 'Resources', icon: Database },
  { id: 'yaml', label: 'YAML', icon: Code2 },
  { id: 'logs', label: 'Logs', icon: ScrollText },
  { id: 'builder', label: 'Builder', icon: Plus },
];

export function ComposePage() {
  const { postMessage } = useVsCode();
  const document = useComposeStore((state) => state.document);
  const rawYaml = useComposeStore((state) => state.rawYaml);
  const composeFiles = useComposeStore((state) => state.composeFiles);
  const activeFile = useComposeStore((state) => state.activeFile);
  const operationInProgress = useComposeStore((state) => state.operationInProgress);
  const containers = useContainerStore((state) => state.containers);
  const [subTab, setSubTab] = useState<SubTab>('overview');
  const [showCreateComposer, setShowCreateComposer] = useState(false);

  useEffect(() => {
    postMessage('compose:files:list');
    postMessage('compose:get');
    postMessage('status:get');
  }, [postMessage]);

  const services = document?.services ?? {};
  const serviceNames = Object.keys(services);
  const networks = document?.networks ?? {};
  const volumes = document?.volumes ?? {};

  const handleFileSelect = (file: string) => {
    postMessage('compose:file:select', { file });
    postMessage('status:get');
  };

  return (
    <div className="flex flex-col h-full">
      <header className="px-6 pt-6 pb-4 space-y-4 border-b border-panel-border">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <Layers className="w-5 h-5 text-accent-blue" />
              Compose Manager
            </h1>
            <p className="text-xs text-text-muted mt-1 font-mono">{activeFile ?? 'Nenhum arquivo compose selecionado'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowCreateComposer(true)} className="btn-primary text-xs py-1.5 flex items-center gap-1.5">
              <FilePlus2 className="w-3.5 h-3.5" />
              Novo compose
            </button>
            <select value={activeFile ?? ''} onChange={(event) => handleFileSelect(event.target.value)} className="input-field w-72 text-xs py-1.5">
              {composeFiles.length === 0 && <option value="">Nenhum compose encontrado</option>}
              {composeFiles.map((file) => <option key={file} value={file}>{file.split('/').pop()}</option>)}
            </select>
            <button onClick={() => postMessage('compose:get')} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover">Atualizar</button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <StackBtn icon={<Play className="w-3.5 h-3.5" />} label="Start" variant="green" onClick={() => postMessage('stack:start')} disabled={!!operationInProgress || !activeFile} />
          <StackBtn icon={<Square className="w-3.5 h-3.5" />} label="Stop" variant="orange" onClick={() => postMessage('stack:stop')} disabled={!!operationInProgress || !activeFile} />
          <StackBtn icon={<ArrowDown className="w-3.5 h-3.5" />} label="Down" variant="red" onClick={() => postMessage('stack:down')} disabled={!!operationInProgress || !activeFile} />
          <StackBtn icon={<RotateCcw className="w-3.5 h-3.5" />} label="Restart" variant="blue" onClick={() => postMessage('stack:restart')} disabled={!!operationInProgress || !activeFile} />
          <StackBtn icon={<Hammer className="w-3.5 h-3.5" />} label="Build" variant="purple" onClick={() => postMessage('stack:build')} disabled={!!operationInProgress || !activeFile} />
          {operationInProgress && <span className="ml-2 text-xs text-text-secondary animate-pulse">{operationInProgress}...</span>}
        </div>

        <nav className="flex gap-1 overflow-x-auto">
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setSubTab(tab.id)} className={`px-3 py-2 text-xs font-medium transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${active ? 'text-text-primary border-accent-blue' : 'text-text-muted border-transparent hover:text-text-secondary'}`}>
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 overflow-auto px-6 py-6">
        {showCreateComposer && (
          <CreateComposerPanel
            postMessage={postMessage}
            onClose={() => setShowCreateComposer(false)}
          />
        )}
        {!document ? (
          <EmptyState title="Nenhum compose carregado" text="Selecione um arquivo compose para gerenciar services, variaveis, networks, volumes e YAML." />
        ) : (
          <>
            {subTab === 'overview' && <OverviewView document={document} containers={containers} activeFile={activeFile} />}
            {subTab === 'topology' && <TopologyView services={services} containers={containers} />}
            {subTab === 'services' && <ServicesView services={services} containers={containers} postMessage={postMessage} />}
            {subTab === 'variables' && <VariablesView document={document} rawYaml={rawYaml} postMessage={postMessage} />}
            {subTab === 'resources' && <ResourcesView networks={networks} volumes={volumes} postMessage={postMessage} />}
            {subTab === 'yaml' && <YamlView rawYaml={rawYaml} postMessage={postMessage} />}
            {subTab === 'logs' && <LogsView serviceNames={serviceNames} postMessage={postMessage} />}
            {subTab === 'builder' && <BuilderView services={services} postMessage={postMessage} />}
          </>
        )}
      </main>
    </div>
  );
}

function CreateComposerPanel({ postMessage, onClose }: { postMessage: PostMessage; onClose: () => void }) {
  const selectedDirectory = useComposeStore((state) => state.selectedDirectory);
  const imageResults = useComposeStore((state) => state.imageResults);
  const [directory, setDirectory] = useState(selectedDirectory || '.');
  const [fileName, setFileName] = useState('docker-compose.yml');
  const [includeSampleService, setIncludeSampleService] = useState(true);
  const [serviceName, setServiceName] = useState('app');
  const [image, setImage] = useState('nginx:alpine');
  const [registryType, setRegistryType] = useState<'dockerhub' | 'custom'>('dockerhub');
  const [registryUrl, setRegistryUrl] = useState('');
  const [imageQuery, setImageQuery] = useState('nginx');
  const [ports, setPorts] = useState([{ host: '8080', container: '80' }]);
  const [includeNetwork, setIncludeNetwork] = useState(true);
  const [networkName, setNetworkName] = useState('app-net');
  const [includeVolume, setIncludeVolume] = useState(false);
  const [volumeName, setVolumeName] = useState('app-data');

  useEffect(() => {
    setDirectory(selectedDirectory || '.');
  }, [selectedDirectory]);

  const searchImages = () => {
    postMessage('compose:image:search', { registryType, registryUrl, query: imageQuery });
  };

  const updatePort = (index: number, field: 'host' | 'container', value: string) => {
    setPorts((current) => current.map((port, portIndex) => portIndex === index ? { ...port, [field]: value } : port));
  };

  const addPort = () => {
    setPorts((current) => [...current, { host: '', container: '' }]);
  };

  const removePort = (index: number) => {
    setPorts((current) => current.filter((_, portIndex) => portIndex !== index));
  };

  const createComposer = () => {
    postMessage('compose:file:create', {
      directory,
      fileName,
      includeSampleService,
      serviceName,
      image,
      ports: ports.filter((port) => port.host.trim() && port.container.trim()).map((port) => `${port.host.trim()}:${port.container.trim()}`),
      includeNetwork,
      networkName,
      includeVolume,
      volumeName,
    });
    onClose();
  };

  return (
    <section className="card mb-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-accent-blue" />
            Criar novo compose YAML
          </h2>
          <p className="text-xs text-text-muted mt-1">Cria um arquivo no workspace, seleciona automaticamente e deixa pronto para administrar.</p>
        </div>
        <button onClick={onClose} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover">Fechar</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="space-y-1">
          <span className="text-xs text-text-secondary">Diretorio dentro do workspace</span>
          <div className="flex gap-2">
            <input value={directory} onChange={(event) => setDirectory(event.target.value)} placeholder=". ou infra/apps" className="input-field flex-1" />
            <button onClick={() => postMessage('compose:directory:pick')} className="px-3 py-2 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover flex items-center gap-1.5" title="Selecionar diretorio">
              <FolderOpen className="w-3.5 h-3.5" />
              Selecionar
            </button>
          </div>
          <p className="text-[11px] text-text-muted">Use <span className="font-mono">.</span> para criar no diretorio atual do workspace.</p>
        </label>
        <label className="space-y-1">
          <span className="text-xs text-text-secondary">Nome do arquivo</span>
          <input value={fileName} onChange={(event) => setFileName(event.target.value)} placeholder="docker-compose.yml" className="input-field" />
        </label>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-4 border-t border-panel-border pt-4">
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={includeSampleService} onChange={(event) => setIncludeSampleService(event.target.checked)} />
          Criar primeiro service
        </label>
        <div className="grid grid-cols-2 gap-3">
          <input disabled={!includeSampleService} value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="service" className="input-field disabled:opacity-40" />
          <input disabled={!includeSampleService} value={image} onChange={(event) => setImage(event.target.value)} placeholder="image:tag" className="input-field disabled:opacity-40" />
        </div>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-4 border-t border-panel-border pt-4">
        <div>
          <div className="text-xs text-text-secondary">Expor portas</div>
          <p className="text-[11px] text-text-muted mt-1">Adicione um ou mais mapeamentos host:container.</p>
        </div>
        <div className="space-y-2">
          {ports.map((port, index) => (
            <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input disabled={!includeSampleService} value={port.host} onChange={(event) => updatePort(index, 'host', event.target.value)} placeholder="porta host" className="input-field disabled:opacity-40" />
              <input disabled={!includeSampleService} value={port.container} onChange={(event) => updatePort(index, 'container', event.target.value)} placeholder="porta container" className="input-field disabled:opacity-40" />
              <button disabled={!includeSampleService || ports.length === 1} onClick={() => removePort(index)} className="px-3 py-2 rounded-md border border-panel-border text-accent-red hover:bg-panel-card-hover disabled:opacity-40" title="Remover porta">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button disabled={!includeSampleService} onClick={addPort} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover disabled:opacity-40 flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Adicionar porta
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-4 border-t border-panel-border pt-4">
        <div>
          <div className="text-xs text-text-secondary">Imagem do service</div>
          <p className="text-[11px] text-text-muted mt-1">Busque no Docker Hub/registry ou digite a imagem manualmente.</p>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-[150px_1fr_1fr_auto] gap-2">
            <select disabled={!includeSampleService} value={registryType} onChange={(event) => setRegistryType(event.target.value as 'dockerhub' | 'custom')} className="input-field disabled:opacity-40">
              <option value="dockerhub">Docker Hub</option>
              <option value="custom">Outro registry</option>
            </select>
            <input disabled={!includeSampleService || registryType !== 'custom'} value={registryUrl} onChange={(event) => setRegistryUrl(event.target.value)} placeholder="registry.exemplo.com" className="input-field disabled:opacity-40" />
            <input disabled={!includeSampleService} value={imageQuery} onChange={(event) => setImageQuery(event.target.value)} placeholder="buscar imagem" className="input-field disabled:opacity-40" />
            <button disabled={!includeSampleService} onClick={searchImages} className="px-3 py-2 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover disabled:opacity-40 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              Buscar
            </button>
          </div>
          {imageResults.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {imageResults.map((result) => (
                <button key={`${result.source}-${result.name}`} onClick={() => setImage(result.name)} className="text-left rounded-md border border-panel-border p-2 hover:bg-panel-card-hover transition-colors">
                  <div className="text-xs font-mono text-text-primary">{result.name}</div>
                  <div className="text-[11px] text-text-muted truncate">{result.source}{result.description ? ` - ${result.description}` : ''}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-panel-border pt-4">
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={includeNetwork} onChange={(event) => setIncludeNetwork(event.target.checked)} />
          Network inicial
          <input disabled={!includeNetwork} value={networkName} onChange={(event) => setNetworkName(event.target.value)} className="input-field flex-1 disabled:opacity-40" />
        </label>
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={includeVolume} onChange={(event) => setIncludeVolume(event.target.checked)} />
          Volume inicial
          <input disabled={!includeVolume} value={volumeName} onChange={(event) => setVolumeName(event.target.value)} className="input-field flex-1 disabled:opacity-40" />
        </label>
      </div>

      <div className="flex justify-end gap-2 border-t border-panel-border pt-4">
        <button onClick={onClose} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover">Cancelar</button>
        <button onClick={createComposer} className="btn-primary text-xs py-1.5 flex items-center gap-1.5">
          <Save className="w-3.5 h-3.5" />
          Criar e selecionar
        </button>
      </div>
    </section>
  );
}

function OverviewView({ document, containers, activeFile }: { document: ComposeDocument; containers: any[]; activeFile: string | null }) {
  const serviceCount = Object.keys(document.services ?? {}).length;
  const networkCount = Object.keys(document.networks ?? {}).length;
  const volumeCount = Object.keys(document.volumes ?? {}).length;
  const runningCount = containers.filter((container) => container.status === 'running').length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <MetricCard icon={<Settings2 className="w-6 h-6 text-accent-blue" />} label="Services" value={serviceCount} />
        <MetricCard icon={<Play className="w-6 h-6 text-accent-green" />} label="Running" value={runningCount} />
        <MetricCard icon={<Network className="w-6 h-6 text-accent-purple" />} label="Networks" value={networkCount} />
        <MetricCard icon={<Database className="w-6 h-6 text-text-secondary" />} label="Volumes" value={volumeCount} />
      </div>
      <section className="card space-y-3">
        <h2 className="text-sm font-semibold text-text-primary">Arquivo selecionado</h2>
        <div className="text-xs font-mono text-text-secondary break-all">{activeFile}</div>
      </section>
      <section className="card space-y-3">
        <h2 className="text-sm font-semibold text-text-primary">Services no compose</h2>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(document.services ?? {}).map(([serviceName, definition]) => (
            <div key={serviceName} className="rounded-md border border-panel-border p-3">
              <div className="font-medium text-text-primary">{serviceName}</div>
              <div className="text-xs text-text-muted font-mono mt-1">{definition.image || 'build context'}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function TopologyView({ services, containers }: { services: Record<string, ServiceDefinition>; containers: any[] }) {
  const entries = Object.entries(services);
  if (entries.length === 0) {
    return <EmptyState title="Sem services" text="Adicione um service no Builder para iniciar a topologia." />;
  }

  const dependencies: Record<string, string[]> = {};
  for (const [serviceName, definition] of entries) {
    if (Array.isArray(definition.depends_on)) {
      dependencies[serviceName] = definition.depends_on;
    } else if (definition.depends_on && typeof definition.depends_on === 'object') {
      dependencies[serviceName] = Object.keys(definition.depends_on);
    } else {
      dependencies[serviceName] = [];
    }
  }

  const dependents = Object.fromEntries(entries.map(([serviceName]) => [serviceName, [] as string[]]));
  for (const [serviceName, deps] of Object.entries(dependencies)) {
    for (const dependency of deps) {
      if (dependents[dependency]) {
        dependents[dependency].push(serviceName);
      }
    }
  }

  const levelFor = (serviceName: string, visiting = new Set<string>()): number => {
    if (visiting.has(serviceName)) { return 0; }
    visiting.add(serviceName);
    const localDependencies = dependencies[serviceName]?.filter((dependency) => services[dependency]) ?? [];
    if (localDependencies.length === 0) { return 0; }
    return Math.max(...localDependencies.map((dependency) => levelFor(dependency, new Set(visiting)) + 1));
  };

  const levels = entries.reduce<Record<number, string[]>>((acc, [serviceName]) => {
    const level = levelFor(serviceName);
    acc[level] = [...(acc[level] ?? []), serviceName];
    return acc;
  }, {});

  const orderedLevels = Object.entries(levels)
    .map(([level, serviceNames]) => ({ level: Number(level), serviceNames }))
    .sort((a, b) => a.level - b.level);

  const getStatus = (serviceName: string) => containers.find((container) => container.service === serviceName)?.status ?? 'stopped';
  const borderColors: Record<string, string> = { running: 'border-accent-green', stopped: 'border-panel-border', exited: 'border-accent-red', unhealthy: 'border-accent-orange', restarting: 'border-accent-blue' };

  return (
    <div className="card overflow-x-auto">
      <div className="min-w-[760px] space-y-8">
        <div className="flex items-center justify-between border-b border-panel-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Organograma de dependencias</h2>
            <p className="text-xs text-text-muted mt-1">Services mais abaixo dependem dos services acima.</p>
          </div>
          <span className="text-xs text-text-muted">{entries.length} services</span>
        </div>

        {orderedLevels.map(({ level, serviceNames }, index) => (
          <div key={level} className="relative">
            {index > 0 && <div className="absolute -top-8 left-1/2 h-8 border-l border-panel-border" />}
            <div className="text-[11px] uppercase tracking-wide text-text-muted mb-3">Nivel {level + 1}</div>
            <div className="flex flex-wrap justify-center gap-4">
              {serviceNames.map((serviceName) => {
                const definition = services[serviceName];
                const status = getStatus(serviceName);
                const serviceNetworks = definition.networks ?? [];
                const serviceDependencies = dependencies[serviceName] ?? [];
                const serviceDependents = dependents[serviceName] ?? [];
                return (
                  <div key={serviceName} className="relative w-64">
                    {serviceDependencies.length > 0 && <div className="absolute -top-4 left-1/2 h-4 border-l border-panel-border" />}
                    <div className={`rounded-md border bg-panel-card p-4 border-l-4 ${borderColors[status] ?? 'border-panel-border'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-text-primary text-sm">{serviceName}</span>
                        <span className={`w-2.5 h-2.5 rounded-full ${status === 'running' ? 'bg-accent-green animate-pulse' : 'bg-text-muted'}`} />
                      </div>
                      <div className="space-y-1 text-xs text-text-secondary">
                        <div className="font-mono truncate">{definition.image || 'build'}</div>
                        {definition.ports?.length ? <div>Ports: {definition.ports.join(', ')}</div> : null}
                        {serviceNetworks.length ? <div>Networks: {serviceNetworks.join(', ')}</div> : null}
                        {serviceDependencies.length ? <div>Depende de: {serviceDependencies.join(', ')}</div> : <div>Sem dependencias</div>}
                        {serviceDependents.length ? <div>Usado por: {serviceDependents.join(', ')}</div> : null}
                      </div>
                    </div>
                    {serviceDependents.length > 0 && <div className="absolute -bottom-4 left-1/2 h-4 border-l border-panel-border" />}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ServicesView({ services, containers, postMessage }: { services: Record<string, ServiceDefinition>; containers: any[]; postMessage: PostMessage }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {Object.entries(services).map(([serviceName, definition]) => {
        const container = containers.find((item) => item.service === serviceName);
        const expandedService = expanded === serviceName;
        return (
          <div key={serviceName} className="card p-0 overflow-hidden">
            <button onClick={() => setExpanded(expandedService ? null : serviceName)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-panel-card-hover transition-colors">
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${container?.status === 'running' ? 'bg-accent-green' : 'bg-text-muted'}`} />
                <span className="font-medium text-text-primary text-sm">{serviceName}</span>
                <span className="text-xs text-text-muted font-mono">{definition.image || 'build'}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-text-muted transition-transform ${expandedService ? 'rotate-180' : ''}`} />
            </button>
            {expandedService && (
              <div className="px-4 pb-4 border-t border-panel-border space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs pt-3">
                  {definition.image && <Detail label="Image" value={definition.image} />}
                  {container?.uptime && <Detail label="Uptime" value={container.uptime} />}
                  {definition.restart && <Detail label="Restart" value={definition.restart} />}
                  {definition.ports?.length && <Detail label="Ports" value={definition.ports.join(', ')} />}
                  {definition.volumes?.length && <Detail label="Volumes" value={definition.volumes.join(', ')} />}
                  {definition.networks?.length && <Detail label="Networks" value={definition.networks.join(', ')} />}
                </div>
                <div className="flex gap-1 pt-1">
                  <SmallBtn label="Start" variant="green" onClick={() => postMessage('stack:start', { services: [serviceName] })} />
                  <SmallBtn label="Stop" variant="orange" onClick={() => postMessage('stack:stop', { services: [serviceName] })} />
                  <SmallBtn label="Restart" variant="blue" onClick={() => postMessage('stack:restart', { services: [serviceName] })} />
                  <SmallBtn label="Logs" variant="default" onClick={() => postMessage('logs:start', { service: serviceName })} />
                  <SmallBtn label="Remove" variant="red" onClick={() => postMessage('service:remove', { name: serviceName })} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VariablesView({ document, rawYaml, postMessage }: { document: ComposeDocument; rawYaml: string; postMessage: PostMessage }) {
  const variables = useMemo(() => collectVariables(document, rawYaml), [document, rawYaml]);
  const [selectedService, setSelectedService] = useState(Object.keys(document.services ?? {})[0] ?? '');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const filteredVariables = variables.filter((variable) => variable.service === selectedService);

  useEffect(() => {
    const firstService = Object.keys(document.services ?? {})[0] ?? '';
    setSelectedService((current) => document.services?.[current] ? current : firstService);
  }, [document]);

  const addVariable = () => {
    if (!selectedService || !key.trim()) { return; }
    const service = document.services[selectedService];
    const existing = environmentToRecord(service.environment);
    postMessage('service:update', { name: selectedService, changes: { environment: { ...existing, [key.trim()]: value } } });
    setKey('');
    setValue('');
  };

  return (
    <div className="grid grid-cols-[1fr_360px] gap-4">
      <section className="card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-panel-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Variaveis de {selectedService || 'service'}</h2>
            <p className="text-xs text-text-muted mt-1">A lista acompanha o service selecionado no painel ao lado.</p>
          </div>
          <span className="text-xs text-text-muted">{filteredVariables.length} itens</span>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="text-text-muted text-left text-xs uppercase border-b border-panel-border"><th className="px-4 py-3">Service</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Valor</th></tr></thead>
          <tbody>
            {filteredVariables.length === 0 ? <tr><td colSpan={4} className="px-4 py-8 text-center text-text-muted">Nenhuma variavel encontrada para este service</td></tr> : filteredVariables.map((variable, index) => (
              <tr key={`${variable.service}-${variable.name}-${index}`} className="border-t border-panel-border hover:bg-panel-card-hover"><td className="px-4 py-3 text-text-primary">{variable.service}</td><td className="px-4 py-3 text-text-secondary">{variable.type}</td><td className="px-4 py-3 font-mono text-xs text-text-primary">{variable.name}</td><td className="px-4 py-3 font-mono text-xs text-text-muted break-all">{variable.value}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card space-y-3">
        <h2 className="text-sm font-semibold text-text-primary">Service selecionado</h2>
        <select value={selectedService} onChange={(event) => setSelectedService(event.target.value)} className="input-field">{Object.keys(document.services ?? {}).map((serviceName) => <option key={serviceName} value={serviceName}>{serviceName}</option>)}</select>
        <div className="border-t border-panel-border pt-3 space-y-3">
          <h3 className="text-sm font-semibold text-text-primary">Adicionar variavel</h3>
        <input value={key} onChange={(event) => setKey(event.target.value)} placeholder="VAR_NAME" className="input-field" />
        <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="valor" className="input-field" />
        <button onClick={addVariable} className="btn-primary w-full">Adicionar ao service</button>
        </div>
      </section>
    </div>
  );
}

function ResourcesView({ networks, volumes, postMessage }: { networks: Record<string, unknown>; volumes: Record<string, unknown>; postMessage: PostMessage }) {
  return <div className="grid grid-cols-2 gap-4"><ResourcePanel title="Networks" items={networks} itemLabel="network" onAdd={(payload) => postMessage('compose:network:add', payload)} onRemove={(name) => postMessage('compose:network:remove', { name })} /><ResourcePanel title="Volumes" items={volumes} itemLabel="volume" onAdd={(payload) => postMessage('compose:volume:add', payload)} onRemove={(name) => postMessage('compose:volume:remove', { name })} /></div>;
}

function ResourcePanel({ title, items, itemLabel, onAdd, onRemove }: { title: string; items: Record<string, unknown>; itemLabel: string; onAdd: (payload: { name: string; driver?: string; external: boolean }) => void; onRemove: (name: string) => void }) {
  const [name, setName] = useState('');
  const [driver, setDriver] = useState('');
  const [external, setExternal] = useState(false);
  const addItem = () => {
    if (!name.trim()) { return; }
    onAdd({ name: name.trim(), driver: driver.trim() || undefined, external });
    setName('');
    setDriver('');
    setExternal(false);
  };

  return (
    <section className="card space-y-4">
      <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
      <div className="space-y-2">
        {Object.entries(items).length === 0 ? <p className="text-xs text-text-muted">Nenhum {itemLabel} definido no compose.</p> : null}
        {Object.entries(items).map(([itemName, definition]) => <div key={itemName} className="flex items-center justify-between rounded-md border border-panel-border p-3"><div><div className="font-medium text-text-primary text-sm">{itemName}</div><div className="text-xs text-text-muted font-mono">{formatResourceDefinition(definition)}</div></div><button onClick={() => onRemove(itemName)} className="p-1.5 rounded-md text-accent-red hover:bg-panel-card-hover" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button></div>)}
      </div>
      <div className="border-t border-panel-border pt-4 space-y-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder={`Nome do ${itemLabel}`} className="input-field" />
        <input value={driver} onChange={(event) => setDriver(event.target.value)} placeholder="driver (opcional)" className="input-field" />
        <label className="flex items-center gap-2 text-xs text-text-secondary"><input type="checkbox" checked={external} onChange={(event) => setExternal(event.target.checked)} />external</label>
        <button onClick={addItem} className="btn-primary w-full">Adicionar {itemLabel}</button>
      </div>
    </section>
  );
}

function formatResourceDefinition(definition: unknown): string {
  if (definition === null || definition === undefined) {
    return 'configuracao padrao';
  }
  if (typeof definition === 'object' && Object.keys(definition as Record<string, unknown>).length === 0) {
    return 'configuracao padrao';
  }
  return JSON.stringify(definition);
}

function YamlView({ rawYaml, postMessage }: { rawYaml: string; postMessage: PostMessage }) {
  const [draft, setDraft] = useState(rawYaml);
  useEffect(() => { setDraft(rawYaml); }, [rawYaml]);
  return <div className="h-full min-h-[520px] flex flex-col gap-3"><div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold text-text-primary">Visualizar e editar compose YAML</h2><p className="text-xs text-text-muted">Salva diretamente no arquivo selecionado.</p></div><button onClick={() => postMessage('compose:raw:save', { rawYaml: draft })} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" />Salvar YAML</button></div><textarea value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck={false} className="input-field flex-1 font-mono text-xs leading-5 resize-none" /></div>;
}

function LogsView({ serviceNames, postMessage }: { serviceNames: string[]; postMessage: PostMessage }) {
  const entries = useLogStore((state) => state.entries);
  const filter = useLogStore((state) => state.filter);
  const setFilter = useLogStore((state) => state.setFilter);
  const activeService = useLogStore((state) => state.activeService);
  const setActiveService = useLogStore((state) => state.setActiveService);
  const clearEntries = useLogStore((state) => state.clearEntries);
  const handleServiceChange = (service: string) => {
    if (activeService) { postMessage('logs:stop', { service: activeService }); }
    setActiveService(service);
    clearEntries();
    if (service) { postMessage('logs:start', { service }); }
  };
  return <div className="flex flex-col h-full space-y-3"><div className="flex items-center gap-2"><select value={activeService || ''} onChange={(event) => handleServiceChange(event.target.value)} className="input-field w-auto text-xs py-1.5"><option value="">Selecionar service...</option>{serviceNames.map((serviceName) => <option key={serviceName} value={serviceName}>{serviceName}</option>)}</select><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filtrar logs..." className="input-field flex-1 text-xs py-1.5" /><button onClick={clearEntries} className="px-3 py-1.5 text-xs rounded-md text-text-muted hover:text-text-primary hover:bg-panel-card-hover border border-panel-border transition-colors">Limpar</button></div><div className="flex-1 min-h-0"><LogViewer entries={entries} filter={filter} /></div></div>;
}

function BuilderView({ services, postMessage }: { services: Record<string, ServiceDefinition>; postMessage: PostMessage }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const handleSaveService = (data: any) => {
    const definition: any = { image: data.image };
    if (data.ports?.filter((port: string) => port).length) { definition.ports = data.ports.filter((port: string) => port); }
    if (data.volumes?.filter((volume: string) => volume).length) { definition.volumes = data.volumes.filter((volume: string) => volume); }
    if (data.environment?.filter((entry: any) => entry.key).length) { definition.environment = Object.fromEntries(data.environment.filter((entry: any) => entry.key).map((entry: any) => [entry.key, entry.value])); }
    if (editing) { postMessage('service:update', { name: data.name, changes: definition }); setEditing(null); } else { postMessage('service:add', { name: data.name, ...definition }); setAdding(false); }
  };
  if (adding || editing) {
    const definition = editing ? services[editing] : undefined;
    const environment = definition ? recordToEnvironmentEntries(definition.environment) : [{ key: '', value: '' }];
    const initial = editing && definition ? { name: editing, image: definition.image ?? '', ports: definition.ports?.length ? definition.ports : [''], volumes: definition.volumes?.length ? definition.volumes : [''], environment } : undefined;
    return <div className="max-w-3xl"><h3 className="text-sm font-medium text-text-primary mb-3">{editing ? `Editar: ${editing}` : 'Novo service'}</h3><ServiceForm initial={initial} onSave={handleSaveService} onCancel={() => { setEditing(null); setAdding(false); }} /></div>;
  }
  return <div className="space-y-3"><div className="flex items-center justify-between"><span className="text-sm text-text-secondary">{Object.keys(services).length} services</span><button onClick={() => setAdding(true)} className="btn-primary text-xs py-1.5 flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" />Adicionar service</button></div>{Object.entries(services).map(([serviceName, definition]) => <div key={serviceName} className="flex items-center justify-between px-4 py-3 card"><div><span className="font-medium text-text-primary text-sm">{serviceName}</span><span className="ml-2 text-xs text-text-muted font-mono">{definition.image || 'build'}</span></div><div className="flex gap-1"><button onClick={() => setEditing(serviceName)} className="p-1.5 rounded-md hover:bg-panel-card-hover text-accent-blue transition-colors" title="Editar"><Edit className="w-3.5 h-3.5" /></button><button onClick={() => postMessage('service:remove', { name: serviceName })} className="p-1.5 rounded-md hover:bg-panel-card-hover text-accent-red transition-colors" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button></div></div>)}</div>;
}

function collectVariables(document: ComposeDocument, rawYaml: string) {
  const variables: { service: string; type: string; name: string; value: string }[] = [];
  for (const [serviceName, definition] of Object.entries(document.services ?? {})) {
    const environment = environmentToRecord(definition.environment);
    for (const [name, value] of Object.entries(environment)) { variables.push({ service: serviceName, type: 'environment', name, value }); }
    const envFile = definition.env_file;
    if (typeof envFile === 'string') { variables.push({ service: serviceName, type: 'env_file', name: envFile, value: '' }); }
    else if (Array.isArray(envFile)) { for (const file of envFile) { variables.push({ service: serviceName, type: 'env_file', name: String(file), value: '' }); } }
  }
  const interpolationRegex = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::[-?]([^}]*))?\}/g;
  const found = new Set<string>();
  for (const match of rawYaml.matchAll(interpolationRegex)) {
    const name = match[1];
    if (!found.has(name)) { found.add(name); variables.push({ service: 'compose', type: 'interpolation', name, value: match[2] ?? '' }); }
  }
  return variables;
}

function environmentToRecord(environment: ServiceDefinition['environment']): Record<string, string> {
  if (!environment) { return {}; }
  if (Array.isArray(environment)) {
    return Object.fromEntries(environment.map((entry) => { const [key, ...valueParts] = String(entry).split('='); return [key, valueParts.join('=')]; }).filter(([key]) => key));
  }
  return Object.fromEntries(Object.entries(environment).map(([key, value]) => [key, String(value)]));
}

function recordToEnvironmentEntries(environment: ServiceDefinition['environment']) {
  const record = environmentToRecord(environment);
  const entries = Object.entries(record).map(([key, value]) => ({ key, value }));
  return entries.length > 0 ? entries : [{ key: '', value: '' }];
}

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return <div className="card flex items-center gap-3"><div>{icon}</div><div><div className="text-2xl font-semibold text-text-primary">{value}</div><div className="text-xs uppercase text-text-muted tracking-wide">{label}</div></div></div>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><span className="text-text-muted">{label}: </span><span className="text-text-secondary font-mono">{value}</span></div>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="card text-center py-12"><FileText className="w-8 h-8 mx-auto text-text-muted mb-3" /><h2 className="text-sm font-semibold text-text-primary">{title}</h2><p className="text-xs text-text-muted mt-1">{text}</p></div>;
}

function SmallBtn({ label, variant, onClick }: { label: string; variant: 'green' | 'orange' | 'blue' | 'red' | 'default'; onClick: () => void }) {
  const styles: Record<string, string> = { green: 'text-accent-green', orange: 'text-accent-orange', blue: 'text-accent-blue', red: 'text-accent-red', default: 'text-text-secondary' };
  return <button onClick={onClick} className={`px-2.5 py-1 rounded-md text-xs ${styles[variant]} hover:bg-panel-card-hover border border-panel-border transition-colors`}>{label}</button>;
}

function StackBtn({ icon, label, variant, onClick, disabled }: { icon: React.ReactNode; label: string; variant: 'green' | 'orange' | 'red' | 'blue' | 'purple'; onClick: () => void; disabled?: boolean }) {
  const styles: Record<string, string> = { green: 'text-accent-green border-accent-green/30', orange: 'text-accent-orange border-accent-orange/30', red: 'text-accent-red border-accent-red/30', blue: 'text-accent-blue border-accent-blue/30', purple: 'text-accent-purple border-accent-purple/30' };
  return <button onClick={onClick} disabled={disabled} className={`px-3 py-1.5 text-xs rounded-md border ${styles[variant]} hover:bg-panel-card-hover transition-colors disabled:opacity-30 flex items-center gap-1.5`}>{icon}{label}</button>;
}
