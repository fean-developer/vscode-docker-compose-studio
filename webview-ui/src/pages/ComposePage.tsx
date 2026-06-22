import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, Box, ChevronDown, Code2, Database, Edit, Eye, FileText, Hammer, Layers,
  Network, Plus, RotateCcw, Save, ScrollText, Settings2, Square, Trash2, Variable, Play, FilePlus2, FileSearch,
  FolderOpen, Search,
} from 'lucide-react';
import { useComposeStore } from '../stores/composeStore';
import { useContainerStore } from '../stores/containerStore';
import { useLogStore } from '../stores/logStore';
import { useVsCode } from '../hooks/useVsCode';
import { LogViewer } from '../components/LogViewer';
import { ServiceForm } from '../components/ServiceForm';
import type { ComposeDocument, ContainerInfo, ServiceDefinition } from '../types';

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
            <button onClick={() => postMessage('compose:file:pick')} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover flex items-center gap-1.5">
              <FileSearch className="w-3.5 h-3.5" />
              Selecionar compose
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
            {subTab === 'topology' && <TopologyView document={document} containers={containers} postMessage={postMessage} />}
            {subTab === 'services' && <ServicesView services={services} containers={containers} postMessage={postMessage} />}
            {subTab === 'variables' && <VariablesView document={document} rawYaml={rawYaml} containers={containers} postMessage={postMessage} />}
            {subTab === 'resources' && <ResourcesView networks={networks} volumes={volumes} postMessage={postMessage} />}
            {subTab === 'yaml' && <YamlView rawYaml={rawYaml} containers={containers} postMessage={postMessage} />}
            {subTab === 'logs' && <LogsView serviceNames={serviceNames} postMessage={postMessage} />}
            {subTab === 'builder' && <BuilderView services={services} postMessage={postMessage} />}
          </>
        )}
      </main>
    </div>
  );
}

function CreateComposerPanel({ postMessage, onClose }: { postMessage: PostMessage; onClose: () => void }) {
  const { onMessage } = useVsCode();
  const directoryRequestId = useRef(`compose-directory-${Date.now()}`);
  const selectedDirectory = useComposeStore((state) => state.selectedDirectory);
  const imageResults = useComposeStore((state) => state.imageResults);
  const [directory, setDirectory] = useState(selectedDirectory || '.');
  const [fileName, setFileName] = useState('docker-compose.yml');
  const [includeSampleService, setIncludeSampleService] = useState(true);
  const [serviceName, setServiceName] = useState('app');
  const [serviceSource, setServiceSource] = useState<'image' | 'build'>('image');
  const [image, setImage] = useState('nginx:alpine');
  const [buildContext, setBuildContext] = useState('.');
  const [buildDockerfile, setBuildDockerfile] = useState('Dockerfile');
  const [containerName, setContainerName] = useState('');
  const [commandText, setCommandText] = useState('');
  const [restartPolicy, setRestartPolicy] = useState('unless-stopped');
  const [environmentText, setEnvironmentText] = useState('');
  const [volumesText, setVolumesText] = useState('');
  const [dependsText, setDependsText] = useState('');
  const [showHealthcheck, setShowHealthcheck] = useState(false);
  const [healthcheckEnabled, setHealthcheckEnabled] = useState(false);
  const [healthcheckTest, setHealthcheckTest] = useState('curl -sf http://localhost:80 || exit 1');
  const [healthcheckInterval, setHealthcheckInterval] = useState('30s');
  const [healthcheckTimeout, setHealthcheckTimeout] = useState('10s');
  const [healthcheckRetries, setHealthcheckRetries] = useState('3');
  const [healthcheckStartPeriod, setHealthcheckStartPeriod] = useState('');
  const [registryType, setRegistryType] = useState<'configured' | 'dockerhub' | 'custom'>('configured');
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

  useEffect(() => onMessage((message) => {
    if (message.command === 'compose:directory:selected' && message.requestId === directoryRequestId.current) {
      setDirectory((message.payload as { directory?: string })?.directory ?? '.');
    }
  }), [onMessage]);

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
      serviceSource,
      image,
      buildContext,
      buildDockerfile,
      containerName,
      commandText,
      restartPolicy,
      environmentText,
      volumesText,
      dependsText,
      healthcheck: healthcheckEnabled ? {
        test: healthcheckTest,
        interval: healthcheckInterval,
        timeout: healthcheckTimeout,
        retries: healthcheckRetries,
        startPeriod: healthcheckStartPeriod,
      } : undefined,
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
          <span className="text-xs text-text-secondary">Diretorio de destino</span>
          <div className="flex gap-2">
            <input value={directory} onChange={(event) => setDirectory(event.target.value)} placeholder=". ou infra/apps" className="input-field flex-1" />
            <button onClick={() => postMessage('compose:directory:pick', undefined, directoryRequestId.current)} className="px-3 py-2 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover flex items-center gap-1.5" title="Selecionar diretorio">
              <FolderOpen className="w-3.5 h-3.5" />
              Selecionar
            </button>
          </div>
          <p className="text-[11px] text-text-muted">Use <span className="font-mono">.</span>, caminhos relativos como <span className="font-mono">../..</span> ou um caminho absoluto selecionado.</p>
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
          <input disabled={!includeSampleService} value={containerName} onChange={(event) => setContainerName(event.target.value)} placeholder="container_name opcional" className="input-field disabled:opacity-40" />
          <select disabled={!includeSampleService} value={serviceSource} onChange={(event) => setServiceSource(event.target.value as 'image' | 'build')} className="input-field disabled:opacity-40">
            <option value="image">Imagem pronta</option>
            <option value="build">Build com Dockerfile</option>
          </select>
          <select disabled={!includeSampleService} value={restartPolicy} onChange={(event) => setRestartPolicy(event.target.value)} className="input-field disabled:opacity-40">
            <option value="">Sem restart</option>
            <option value="no">no</option>
            <option value="always">always</option>
            <option value="on-failure">on-failure</option>
            <option value="unless-stopped">unless-stopped</option>
          </select>
        </div>
      </div>

      {serviceSource === 'build' && (
        <div className="grid grid-cols-[220px_1fr] gap-4 border-t border-panel-border pt-4">
          <div>
            <div className="text-xs text-text-secondary">Build do service</div>
            <p className="text-[11px] text-text-muted mt-1">Use quando o service vem de um Dockerfile local.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input disabled={!includeSampleService} value={buildContext} onChange={(event) => setBuildContext(event.target.value)} placeholder="context" className="input-field disabled:opacity-40" />
            <input disabled={!includeSampleService} value={buildDockerfile} onChange={(event) => setBuildDockerfile(event.target.value)} placeholder="Dockerfile" className="input-field disabled:opacity-40" />
            <input disabled={!includeSampleService} value={image} onChange={(event) => setImage(event.target.value)} placeholder="image:tag opcional" className="input-field disabled:opacity-40" />
          </div>
        </div>
      )}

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
          {serviceSource === 'image' && <input disabled={!includeSampleService} value={image} onChange={(event) => setImage(event.target.value)} placeholder="image:tag" className="input-field disabled:opacity-40" />}
          <div className="grid grid-cols-[150px_1fr_1fr_auto] gap-2">
            <select disabled={!includeSampleService} value={registryType} onChange={(event) => setRegistryType(event.target.value as 'configured' | 'dockerhub' | 'custom')} className="input-field disabled:opacity-40">
              <option value="configured">Registry configurado</option>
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

      <div className="grid grid-cols-[220px_1fr] gap-4 border-t border-panel-border pt-4">
        <div>
          <div className="text-xs text-text-secondary">Opcoes do service</div>
          <p className="text-[11px] text-text-muted mt-1">Environment, depends_on, volumes e command multiline.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-[11px] text-text-muted">Environment KEY=VALUE, uma por linha</span>
            <textarea disabled={!includeSampleService} value={environmentText} onChange={(event) => setEnvironmentText(event.target.value)} placeholder={'POSTGRES_DB=sonar\nPOSTGRES_USER=sonar'} className="input-field min-h-24 disabled:opacity-40" />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-text-muted">Volumes source:target, um por linha</span>
            <textarea disabled={!includeSampleService} value={volumesText} onChange={(event) => setVolumesText(event.target.value)} placeholder={'/var/run/docker.sock:/var/run/docker.sock\napp_data:/data'} className="input-field min-h-24 disabled:opacity-40" />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-text-muted">Depends on, use service ou service:condition</span>
            <textarea disabled={!includeSampleService} value={dependsText} onChange={(event) => setDependsText(event.target.value)} placeholder={'sonarqube-db:service_healthy'} className="input-field min-h-20 disabled:opacity-40" />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-text-muted">Command multiline</span>
            <textarea disabled={!includeSampleService} value={commandText} onChange={(event) => setCommandText(event.target.value)} placeholder={'zap.sh -daemon\n  -host 0.0.0.0\n  -port 8090'} className="input-field min-h-20 font-mono disabled:opacity-40" />
          </label>
          <div className="col-span-2 flex items-center justify-between rounded-md border border-panel-border p-3">
            <div>
              <div className="text-xs text-text-secondary">Healthcheck</div>
              <div className="text-[11px] text-text-muted">Configure test, interval, timeout, retries e start_period.</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${healthcheckEnabled ? 'text-accent-green' : 'text-text-muted'}`}>{healthcheckEnabled ? 'Configurado' : 'Nao configurado'}</span>
              <button disabled={!includeSampleService} onClick={() => setShowHealthcheck(true)} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover disabled:opacity-40">Configurar</button>
            </div>
          </div>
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

      {showHealthcheck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4">
          <div className="w-full max-w-xl rounded-md border border-panel-border bg-panel-card shadow-elevated">
            <div className="border-b border-panel-border px-5 py-4">
              <h2 className="text-base font-semibold text-text-primary">Healthcheck do service</h2>
              <p className="mt-1 text-sm text-text-secondary">Defina a verificacao de saude que entrara no YAML do service.</p>
            </div>
            <div className="space-y-4 px-5 py-4">
              <label className="flex items-center gap-2 text-sm text-text-secondary">
                <input type="checkbox" checked={healthcheckEnabled} onChange={(event) => setHealthcheckEnabled(event.target.checked)} />
                Incluir healthcheck
              </label>
              <label className="space-y-1 block">
                <span className="text-xs text-text-secondary">Test CMD-SHELL</span>
                <textarea value={healthcheckTest} onChange={(event) => setHealthcheckTest(event.target.value)} className="input-field min-h-20 font-mono" />
              </label>
              <div className="grid grid-cols-4 gap-3">
                <input value={healthcheckInterval} onChange={(event) => setHealthcheckInterval(event.target.value)} placeholder="interval 30s" className="input-field" />
                <input value={healthcheckTimeout} onChange={(event) => setHealthcheckTimeout(event.target.value)} placeholder="timeout 10s" className="input-field" />
                <input value={healthcheckRetries} onChange={(event) => setHealthcheckRetries(event.target.value)} placeholder="retries" className="input-field" />
                <input value={healthcheckStartPeriod} onChange={(event) => setHealthcheckStartPeriod(event.target.value)} placeholder="start_period" className="input-field" />
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-panel-border px-5 py-4">
              <button onClick={() => setShowHealthcheck(false)} className="px-4 py-2 rounded-md border border-panel-border hover:bg-panel-card-hover">Fechar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function OverviewView({ document, containers, activeFile }: { document: ComposeDocument; containers: ContainerInfo[]; activeFile: string | null }) {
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
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-primary">Services no compose</h2>
          <div className="flex items-center gap-4 text-[11px] text-text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-accent-green" />Rodando</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-text-secondary" />Parado</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(document.services ?? {}).map(([serviceName, definition]) => {
            const container = containers.find((item) => item.service === serviceName);
            return <OverviewServiceNode key={serviceName} serviceName={serviceName} definition={definition} status={container?.status ?? 'stopped'} />;
          })}
        </div>
      </section>
    </div>
  );
}

function OverviewServiceNode({ serviceName, definition, status }: { serviceName: string; definition: ServiceDefinition; status: ContainerInfo['status'] }) {
  const statusVisual = getServiceStatusVisual(status);
  const networksCount = normalizeTopologyList(definition.networks).length;
  const volumesCount = normalizeVolumeMounts(definition.volumes).length;
  const envCount = recordToEnvironmentEntries(definition.environment).length + normalizeTopologyList(definition.env_file).length;
  const dependsCount = Array.isArray(definition.depends_on)
    ? definition.depends_on.length
    : definition.depends_on && typeof definition.depends_on === 'object'
      ? Object.keys(definition.depends_on).length
      : 0;

  return (
    <div className={`rounded-md border-2 bg-panel-card shadow-card ${statusVisual.border}`}>
      <div className="flex items-start gap-2 px-3 pt-3 pb-2">
        <Box className={`w-4 h-4 mt-0.5 ${statusVisual.icon}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-text-primary truncate">{serviceName}</span>
            <span className={`w-2.5 h-2.5 rounded-full ${statusVisual.dot}`} title={status} />
          </div>
          <div className="text-[10px] text-text-muted font-mono break-all leading-4">{definition.image || getBuildLabel(definition.build)}</div>
        </div>
      </div>
      <div className="border-t border-panel-border px-3 py-2 grid grid-cols-4 gap-2 text-[11px] text-text-secondary">
        <OverviewServiceStat icon={<Network className="w-3.5 h-3.5 text-accent-orange" />} value={networksCount} label="Networks" />
        <OverviewServiceStat icon={<Database className="w-3.5 h-3.5 text-accent-green" />} value={volumesCount} label="Volumes" />
        <OverviewServiceStat icon={<Variable className="w-3.5 h-3.5 text-accent-purple" />} value={envCount} label="Env" />
        <OverviewServiceStat icon={<Layers className="w-3.5 h-3.5 text-accent-blue" />} value={dependsCount} label="Depends on" />
      </div>
      <div className={`px-3 pb-3 text-[11px] font-medium ${statusVisual.text}`}>{statusVisual.label}</div>
    </div>
  );
}

function OverviewServiceStat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <span className="inline-flex items-center justify-center gap-1 rounded-md border border-panel-border bg-panel-bg px-2 py-1" title={`${label}: ${value}`} aria-label={`${label}: ${value}`}>
      {icon}
      <span className="font-mono text-text-secondary">{value}</span>
    </span>
  );
}

function TopologyContextAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-xs text-text-secondary hover:bg-panel-card-hover hover:text-text-primary transition-colors">
      {icon}
      <span>{label}</span>
    </button>
  );
}

function TopologyView({ document, containers, postMessage }: { document: ComposeDocument; containers: ContainerInfo[]; postMessage: PostMessage }) {
  const topologyPanelRef = useRef<HTMLDivElement>(null);
  const topologyCanvasRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ offsetX: number; offsetY: number; width: number; height: number } | null>(null);
  const [topologyWidth, setTopologyWidth] = useState(1100);
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [contextMenu, setContextMenu] = useState<{ serviceName: string; x: number; y: number } | null>(null);
  const services = document.services ?? {};
  const entries = Object.entries(services);

  useEffect(() => {
    if (!contextMenu) { return undefined; }
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', close);
    };
  }, [contextMenu]);

  useEffect(() => {
    const panel = topologyPanelRef.current;
    if (!panel) {
      return undefined;
    }
    const updateWidth = () => {
      setTopologyWidth(Math.max(920, Math.floor(panel.clientWidth)));
    };
    updateWidth();
    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(panel);
    return () => resizeObserver.disconnect();
  }, []);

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

  const orderedServiceNames = orderedLevels.flatMap(({ serviceNames }) => serviceNames.sort((a, b) => a.localeCompare(b)));
  const getStatus = (serviceName: string) => containers.find((container) => container.service === serviceName)?.status ?? 'stopped';
  const networkNames = new Set<string>(Object.keys(document.networks ?? {}));
  const resourceMap = new Map<string, { id: string; label: string; kind: 'volume' | 'file' | 'env'; services: string[] }>();
  const serviceNetworks = new Map<string, string[]>();

  for (const serviceName of orderedServiceNames) {
    const definition = services[serviceName];
    const networks = normalizeTopologyList(definition.networks);
    serviceNetworks.set(serviceName, networks);
    networks.forEach((name) => networkNames.add(name));

    for (const mount of normalizeVolumeMounts(definition.volumes)) {
      const id = `${mount.kind}:${mount.label}`;
      const current = resourceMap.get(id) ?? { id, label: mount.label, kind: mount.kind, services: [] };
      current.services.push(serviceName);
      resourceMap.set(id, current);
    }

    for (const envFile of normalizeTopologyList(definition.env_file)) {
      const id = `env:${envFile}`;
      const current = resourceMap.get(id) ?? { id, label: envFile, kind: 'env', services: [] };
      current.services.push(serviceName);
      resourceMap.set(id, current);
    }
  }

  const rowGap = 156;
  const topOffset = 88;
  const canvasWidth = topologyWidth;
  const graphWidth = Math.min(canvasWidth, 1040);
  const graphLeft = Math.max(0, Math.round((canvasWidth - graphWidth) / 2));
  const serviceWidth = 240;
  const serviceHeight = 120;
  const networkX = graphLeft + 34;
  const networkWidth = 138;
  const resourceWidth = 210;
  const resourceX = graphLeft + graphWidth - resourceWidth - 44;
  const serviceX = Math.max(graphLeft + 236, resourceX - serviceWidth - 260);
  const serviceY = new Map(orderedServiceNames.map((serviceName, index) => [serviceName, topOffset + (index * rowGap)]));
  const canvasHeight = Math.max(460, topOffset + ((orderedServiceNames.length - 1) * rowGap) + 190);
  const networks = Array.from(networkNames).filter((network) => orderedServiceNames.some((serviceName) => serviceNetworks.get(serviceName)?.includes(network)));
  const networkNodes = distributeTopologyNodes(networks.map((network) => {
    const linked = orderedServiceNames.filter((serviceName) => serviceNetworks.get(serviceName)?.includes(network));
    return { name: network, y: averageY(linked.map((serviceName) => serviceY.get(serviceName) ?? topOffset), topOffset) };
  }), 64, topOffset - 10, canvasHeight - 58);
  const resourceNodes = distributeTopologyNodes(Array.from(resourceMap.values()).map((resource) => ({
    ...resource,
    y: averageY(resource.services.map((serviceName) => serviceY.get(serviceName) ?? topOffset), topOffset),
  })), 74, topOffset - 8, canvasHeight - 58);

  const getNodePosition = (nodeId: string, fallback: { x: number; y: number }) => nodePositions[nodeId] ?? fallback;

  const startNodeDrag = (
    event: React.PointerEvent<HTMLDivElement>,
    nodeId: string,
    fallback: { x: number; y: number },
    size: { width: number; height: number },
  ) => {
    if (event.button !== 0) {
      return;
    }
    const canvas = topologyCanvasRef.current;
    if (!canvas) {
      return;
    }
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const current = getNodePosition(nodeId, fallback);
    dragStateRef.current = {
      offsetX: event.clientX - rect.left - current.x,
      offsetY: event.clientY - rect.top - current.y,
      ...size,
    };

    const moveNode = (moveEvent: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) {
        return;
      }
      const nextX = clamp(moveEvent.clientX - rect.left - drag.offsetX, 0, canvasWidth - drag.width);
      const nextY = clamp(moveEvent.clientY - rect.top - drag.offsetY, 0, canvasHeight - drag.height);
      setNodePositions((currentPositions) => ({ ...currentPositions, [nodeId]: { x: nextX, y: nextY } }));
    };

    const stopDragging = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', moveNode);
      window.removeEventListener('pointerup', stopDragging);
    };

    window.addEventListener('pointermove', moveNode);
    window.addEventListener('pointerup', stopDragging);
  };

  const openServiceContextMenu = (event: React.MouseEvent<HTMLDivElement>, serviceName: string) => {
    event.preventDefault();
    event.stopPropagation();
    const canvas = topologyCanvasRef.current;
    if (!canvas) { return; }
    const rect = canvas.getBoundingClientRect();
    setContextMenu({
      serviceName,
      x: clamp(event.clientX - rect.left, 8, canvasWidth - 172),
      y: clamp(event.clientY - rect.top, 8, canvasHeight - 168),
    });
  };

  const runServiceAction = (command: string, serviceName: string) => {
    postMessage(command, { services: [serviceName] });
    setContextMenu(null);
  };

  return (
    <div ref={topologyPanelRef} className="card overflow-x-auto p-0 w-full">
      <div style={{ width: canvasWidth }}>
        <div className="flex items-center justify-between border-b border-panel-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Topologia do compose</h2>
            <p className="text-xs text-text-muted mt-1">Redes, dependencias, volumes, arquivos e env files conectados aos services.</p>
          </div>
          <span className="text-xs text-text-muted">{entries.length} services</span>
        </div>
        <div
          ref={topologyCanvasRef}
          className="relative mt-4 rounded-md border border-panel-border overflow-hidden"
          style={{
            width: canvasWidth,
            height: canvasHeight,
            backgroundColor: 'var(--vscode-editor-background)',
            backgroundImage: 'radial-gradient(var(--vscode-editorWidget-border, rgba(127,127,127,.35)) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        >
          <svg className="absolute inset-0 pointer-events-none" width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}>
            <defs>
              <marker id="topology-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
                <path d="M 0 0 L 8 4 L 0 8 z" fill="var(--vscode-button-background)" />
              </marker>
            </defs>
            {networkNodes.flatMap((network) => orderedServiceNames
              .filter((serviceName) => serviceNetworks.get(serviceName)?.includes(network.name))
              .map((serviceName) => {
                const networkPosition = getNodePosition(`network:${network.name}`, { x: networkX, y: network.y });
                const servicePosition = getNodePosition(`service:${serviceName}`, { x: serviceX, y: serviceY.get(serviceName) ?? topOffset });
                return (
                  <path
                    key={`network-${network.name}-${serviceName}`}
                    d={`M ${networkPosition.x + networkWidth} ${networkPosition.y + 18} C ${networkPosition.x + 190} ${networkPosition.y + 18}, ${servicePosition.x - 70} ${servicePosition.y + 58}, ${servicePosition.x} ${servicePosition.y + 58}`}
                    fill="none"
                    stroke="var(--vscode-editorWarning-foreground, #ff9800)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    opacity="0.9"
                  />
                );
              }))}
            {orderedServiceNames.flatMap((serviceName) => (dependencies[serviceName] ?? [])
              .filter((dependency) => services[dependency])
              .map((dependency) => {
                const dependencyPosition = getNodePosition(`service:${dependency}`, { x: serviceX, y: serviceY.get(dependency) ?? topOffset });
                const servicePosition = getNodePosition(`service:${serviceName}`, { x: serviceX, y: serviceY.get(serviceName) ?? topOffset });
                const fromY = dependencyPosition.y + serviceHeight;
                const toY = servicePosition.y;
                const midY = fromY + ((toY - fromY) / 2);
                const x = dependencyPosition.x + (serviceWidth / 2);
                const targetX = servicePosition.x + (serviceWidth / 2);
                return (
                  <g key={`dependency-${dependency}-${serviceName}`}>
                    <path
                      d={`M ${x} ${fromY} C ${x} ${midY}, ${targetX} ${midY}, ${targetX} ${toY}`}
                      fill="none"
                      stroke="var(--vscode-button-background)"
                      strokeWidth="2.25"
                      markerEnd="url(#topology-arrow)"
                      opacity="0.95"
                    />
                    <text x={Math.min(x, targetX) + 8} y={midY - 4} fill="var(--vscode-descriptionForeground)" fontSize="10">depends_on</text>
                  </g>
                );
              }))}
            {resourceNodes.flatMap((resource) => resource.services.map((serviceName) => (
              (() => {
                const servicePosition = getNodePosition(`service:${serviceName}`, { x: serviceX, y: serviceY.get(serviceName) ?? topOffset });
                const resourcePosition = getNodePosition(`resource:${resource.id}`, { x: resourceX, y: resource.y });
                return (
                  <path
                    key={`resource-${resource.id}-${serviceName}`}
                    d={`M ${servicePosition.x + serviceWidth} ${servicePosition.y + 58} C ${servicePosition.x + serviceWidth + 54} ${servicePosition.y + 58}, ${resourcePosition.x - 54} ${resourcePosition.y + 18}, ${resourcePosition.x} ${resourcePosition.y + 18}`}
                    fill="none"
                    stroke="var(--vscode-testing-iconPassed, #4caf50)"
                    strokeWidth="2.5"
                    opacity="0.9"
                  />
                );
              })()
            )))}
          </svg>

          {networkNodes.map((network) => {
            const nodeId = `network:${network.name}`;
            const position = getNodePosition(nodeId, { x: networkX, y: network.y });
            return (
            <div key={network.name} onPointerDown={(event) => startNodeDrag(event, nodeId, { x: networkX, y: network.y }, { width: networkWidth, height: 40 })} className="absolute z-10 flex cursor-move select-none items-center gap-2 rounded-md border-2 border-accent-orange bg-panel-card px-3 py-2 text-xs font-medium text-text-primary shadow-card" style={{ left: position.x, top: position.y, width: networkWidth }}>
              <Network className="w-4 h-4 text-accent-orange" />
              <span className="truncate">{network.name}</span>
            </div>
          );
          })}

          {orderedServiceNames.map((serviceName) => {
            const definition = services[serviceName];
            const status = getStatus(serviceName);
            const statusVisual = getServiceStatusVisual(status);
            const networksCount = serviceNetworks.get(serviceName)?.length ?? 0;
            const volumesCount = normalizeVolumeMounts(definition.volumes).length;
            const envCount = recordToEnvironmentEntries(definition.environment).length + normalizeTopologyList(definition.env_file).length;
            const nodeId = `service:${serviceName}`;
            const fallbackPosition = { x: serviceX, y: serviceY.get(serviceName) ?? topOffset };
            const position = getNodePosition(nodeId, fallbackPosition);
            return (
              <div key={serviceName} onContextMenu={(event) => openServiceContextMenu(event, serviceName)} onPointerDown={(event) => startNodeDrag(event, nodeId, fallbackPosition, { width: serviceWidth, height: serviceHeight })} className={`absolute z-20 cursor-move select-none rounded-md border-2 bg-panel-card shadow-card ${statusVisual.border}`} style={{ left: position.x, top: position.y, width: serviceWidth, minHeight: serviceHeight }}>
                <div className="flex items-start gap-2 px-3 pt-3 pb-2">
                  <Box className={`w-4 h-4 mt-0.5 ${statusVisual.icon}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary truncate">{serviceName}</span>
                      <span className="inline-flex shrink-0 items-center gap-1.5">
                        <span className={`text-[10px] font-medium ${statusVisual.text}`}>{statusVisual.label}</span>
                        <span className={`w-2.5 h-2.5 rounded-full ${statusVisual.dot}`} title={status} />
                      </span>
                    </div>
                    <div className="text-[10px] text-text-muted font-mono break-all leading-4">{definition.image || getBuildLabel(definition.build)}</div>
                  </div>
                </div>
                <div className="border-t border-panel-border px-3 py-2 space-y-1 text-[11px] text-text-secondary">
                  <div>Networks {networksCount ? `(${networksCount})` : ''}</div>
                  <div>Volumes {volumesCount ? `(${volumesCount})` : ''}</div>
                  <div>Env {envCount ? `(${envCount})` : ''}</div>
                  {(dependencies[serviceName] ?? []).length ? <div className="text-accent-blue">Depende de: {(dependencies[serviceName] ?? []).join(', ')}</div> : null}
                </div>
              </div>
            );
          })}

          {contextMenu && (
            <div className="absolute z-30 w-40 rounded-md border border-panel-border bg-panel-card shadow-card p-1" style={{ left: contextMenu.x, top: contextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
              <div className="px-2 py-1.5 text-[11px] font-medium text-text-muted border-b border-panel-border truncate">{contextMenu.serviceName}</div>
              <TopologyContextAction icon={<Play className="w-3.5 h-3.5 text-accent-green" />} label="Start" onClick={() => runServiceAction('stack:start', contextMenu.serviceName)} />
              <TopologyContextAction icon={<Square className="w-3.5 h-3.5 text-accent-orange" />} label="Stop" onClick={() => runServiceAction('stack:stop', contextMenu.serviceName)} />
              <TopologyContextAction icon={<ArrowDown className="w-3.5 h-3.5 text-accent-red" />} label="Down" onClick={() => runServiceAction('stack:down', contextMenu.serviceName)} />
              <TopologyContextAction icon={<RotateCcw className="w-3.5 h-3.5 text-accent-blue" />} label="Restart" onClick={() => runServiceAction('stack:restart', contextMenu.serviceName)} />
            </div>
          )}

          {resourceNodes.map((resource) => {
            const Icon = resource.kind === 'volume' ? Database : resource.kind === 'env' ? Variable : FileText;
            const nodeId = `resource:${resource.id}`;
            const fallbackPosition = { x: resourceX, y: resource.y };
            const position = getNodePosition(nodeId, fallbackPosition);
            return (
              <div key={resource.id} onPointerDown={(event) => startNodeDrag(event, nodeId, fallbackPosition, { width: resourceWidth, height: 40 })} className="absolute z-10 flex cursor-move select-none items-center gap-2 rounded-md border-2 border-accent-green bg-panel-card px-3 py-2 text-xs font-medium text-text-primary shadow-card" style={{ left: position.x, top: position.y, width: resourceWidth }}>
                <Icon className="w-4 h-4 text-accent-green shrink-0" />
                <span className="truncate">{resource.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function normalizeTopologyList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).filter(Boolean);
  }
  if (value && typeof value === 'object') {
    return Object.keys(value);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

function normalizeVolumeMounts(value: unknown): { label: string; kind: 'volume' | 'file' }[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((mount) => {
    if (typeof mount === 'string') {
      const [source] = mount.split(':');
      if (!source) { return null; }
      return { label: source, kind: isBindLikeMount(source) ? 'file' : 'volume' };
    }
    if (mount && typeof mount === 'object') {
      const source = String((mount as { source?: unknown }).source ?? '').trim();
      if (!source) { return null; }
      const type = String((mount as { type?: unknown }).type ?? '').trim();
      return { label: source, kind: type === 'bind' || isBindLikeMount(source) ? 'file' : 'volume' };
    }
    return null;
  }).filter((mount): mount is { label: string; kind: 'volume' | 'file' } => Boolean(mount));
}

function isBindLikeMount(source: string) {
  return source.startsWith('.') || source.startsWith('/') || source.startsWith('~');
}

function averageY(values: number[], fallback: number) {
  if (values.length === 0) { return fallback; }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function distributeTopologyNodes<T extends { y: number }>(nodes: T[], minGap: number, minY: number, maxY: number): T[] {
  const sorted = [...nodes].sort((a, b) => a.y - b.y);
  let previous = minY - minGap;
  return sorted.map((node) => {
    const y = Math.min(Math.max(node.y, previous + minGap), maxY);
    previous = y;
    return { ...node, y };
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getBuildLabel(build: ServiceDefinition['build']) {
  if (!build) { return 'build'; }
  return typeof build === 'string' ? build : build.context ?? 'build';
}

function getServiceStatusVisual(status: string) {
  if (status === 'running') {
    return { border: 'border-accent-green', dot: 'bg-accent-green animate-pulse', icon: 'text-accent-green', text: 'text-accent-green', label: 'Rodando' };
  }
  if (status === 'starting') {
    return { border: 'border-accent-purple', dot: 'bg-accent-purple animate-pulse', icon: 'text-accent-purple', text: 'text-accent-purple', label: 'Subindo' };
  }
  if (status === 'stopping') {
    return { border: 'border-accent-purple', dot: 'bg-accent-purple animate-pulse', icon: 'text-accent-purple', text: 'text-accent-purple', label: 'Parando' };
  }
  if (status === 'restarting') {
    return { border: 'border-accent-purple', dot: 'bg-accent-purple animate-pulse', icon: 'text-accent-purple', text: 'text-accent-purple', label: 'Reiniciando' };
  }
  if (status === 'unhealthy') {
    return { border: 'border-accent-orange', dot: 'bg-accent-orange', icon: 'text-accent-orange', text: 'text-accent-orange', label: 'Unhealthy' };
  }
  if (status === 'exited') {
    return { border: 'border-accent-red', dot: 'bg-accent-red', icon: 'text-accent-red', text: 'text-accent-red', label: 'Finalizado' };
  }
  return { border: 'border-text-secondary', dot: 'bg-text-secondary', icon: 'text-text-secondary', text: 'text-text-secondary', label: 'Parado' };
}

function ServicesView({ services, containers, postMessage }: { services: Record<string, ServiceDefinition>; containers: ContainerInfo[]; postMessage: PostMessage }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<string | null>(null);
  const [serviceDraft, setServiceDraft] = useState('');

  const startEditing = (serviceName: string, definition: ServiceDefinition) => {
    setExpanded(serviceName);
    setEditingService(serviceName);
    setServiceDraft(formatServiceDefinitionYaml(definition));
  };

  const cancelEditing = () => {
    setEditingService(null);
    setServiceDraft('');
  };

  const saveEditing = (serviceName: string) => {
    postMessage('service:update', { name: serviceName, definitionYaml: serviceDraft });
    cancelEditing();
  };

  return (
    <div className="space-y-2">
      {Object.entries(services).map(([serviceName, definition]) => {
        const container = containers.find((item) => item.service === serviceName);
        const serviceIsActive = isServiceActive(container);
        const expandedService = expanded === serviceName;
        const serviceIsEditing = editingService === serviceName;
        const buildDetails = formatBuildDetails(definition.build);
        const commandDetails = formatComposeValue(definition.command);
        const healthcheckDetails = formatComposeValue(definition.healthcheck);
        const dependsDetails = formatComposeValue(definition.depends_on);
        const environmentDetails = formatComposeValue(definition.environment);
        const envFileDetails = formatComposeValue(definition.env_file);
        const extraDetails = getExtraServiceOptions(definition);
        return (
          <div key={serviceName} className="card p-0 overflow-hidden">
            <button onClick={() => setExpanded(expandedService ? null : serviceName)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-panel-card-hover transition-colors">
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${container?.status === 'running' ? 'bg-accent-green' : 'bg-text-muted'}`} />
                <span className="font-medium text-text-primary text-sm">{serviceName}</span>
                <span className="text-xs text-text-muted font-mono">{definition.image || getBuildLabel(definition.build)}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-text-muted transition-transform ${expandedService ? 'rotate-180' : ''}`} />
            </button>
            {expandedService && (
              <div className="px-4 pb-4 border-t border-panel-border space-y-3">
                {serviceIsActive && (
                  <div className="rounded-md border border-accent-orange/30 bg-accent-orange/10 px-3 py-2 text-xs text-accent-orange">
                    Pare o service antes de alterar ou remover as opcoes do YAML.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-xs pt-3">
                  {definition.image && <Detail label="Image" value={definition.image} />}
                  {buildDetails && <Detail label="Build" value={buildDetails} />}
                  {definition.container_name && <Detail label="Container" value={definition.container_name} />}
                  {container?.uptime && <Detail label="Uptime" value={container.uptime} />}
                  {definition.restart && <Detail label="Restart" value={definition.restart} />}
                  {definition.ports?.length && <Detail label="Ports" value={definition.ports.join(', ')} />}
                  {definition.volumes?.length && <Detail label="Volumes" value={definition.volumes.join(', ')} />}
                  {definition.networks?.length && <Detail label="Networks" value={definition.networks.join(', ')} />}
                  {definition.env_file && <Detail label="Env file" value={envFileDetails} />}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {commandDetails && <ServiceOptionBlock title="Command" value={commandDetails} />}
                  {dependsDetails && <ServiceOptionBlock title="Depends on" value={dependsDetails} />}
                  {environmentDetails && <ServiceOptionBlock title="Environment" value={environmentDetails} />}
                  {healthcheckDetails && <ServiceOptionBlock title="Healthcheck" value={healthcheckDetails} />}
                  {extraDetails.map(([key, value]) => <ServiceOptionBlock key={key} title={key} value={formatComposeValue(value)} />)}
                </div>
                {serviceIsEditing && (
                  <section className="rounded-md border border-panel-border bg-panel-bg p-3 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-text-primary">Editar YAML do service</h3>
                        <p className="text-xs text-text-muted mt-1">Edite apenas as opcoes internas do service; o nome fica preservado.</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => saveEditing(serviceName)} disabled={serviceIsActive} className="btn-primary text-xs py-1.5 flex items-center gap-1.5 disabled:opacity-40">
                          <Save className="w-3.5 h-3.5" />Salvar
                        </button>
                        <button onClick={cancelEditing} className="px-3 py-1.5 text-xs rounded-md border border-panel-border hover:bg-panel-card-hover">Cancelar</button>
                      </div>
                    </div>
                    <textarea value={serviceDraft} onChange={(event) => setServiceDraft(event.target.value)} spellCheck={false} className="input-field min-h-[260px] font-mono text-xs leading-5 resize-y" />
                  </section>
                )}
                <div className="flex gap-1 pt-1">
                  <SmallBtn label="Start" variant="green" onClick={() => postMessage('stack:start', { services: [serviceName] })} />
                  <SmallBtn label="Stop" variant="orange" onClick={() => postMessage('stack:stop', { services: [serviceName] })} />
                  <SmallBtn label="Restart" variant="blue" onClick={() => postMessage('stack:restart', { services: [serviceName] })} />
                  <SmallBtn label="Logs" variant="default" onClick={() => postMessage('logs:start', { service: serviceName })} />
                  <button onClick={() => serviceIsEditing ? cancelEditing() : startEditing(serviceName, definition)} disabled={serviceIsActive} className="px-2.5 py-1 rounded-md text-xs text-accent-blue hover:bg-panel-card-hover border border-panel-border transition-colors disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-1" title={serviceIsActive ? 'Pare o service antes de editar' : 'Editar YAML do service'}>
                    <Edit className="w-3.5 h-3.5" />Editar
                  </button>
                  <SmallBtn label="Remove" variant="red" onClick={() => postMessage('service:remove', { name: serviceName })} disabled={serviceIsActive} title={serviceIsActive ? 'Pare o service antes de remover' : undefined} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VariablesView({ document, rawYaml, containers, postMessage }: { document: ComposeDocument; rawYaml: string; containers: ContainerInfo[]; postMessage: PostMessage }) {
  const variables = useMemo(() => collectVariables(document, rawYaml), [document, rawYaml]);
  const [selectedService, setSelectedService] = useState(Object.keys(document.services ?? {})[0] ?? '');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const filteredVariables = variables.filter((variable) => variable.service === selectedService);
  const selectedServiceIsActive = isServiceActive(containers.find((container) => container.service === selectedService));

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
        {selectedServiceIsActive && <p className="text-xs text-accent-orange">Pare o service antes de alterar variaveis no YAML.</p>}
        <div className="border-t border-panel-border pt-3 space-y-3">
          <h3 className="text-sm font-semibold text-text-primary">Adicionar variavel</h3>
        <input value={key} onChange={(event) => setKey(event.target.value)} placeholder="VAR_NAME" className="input-field" />
        <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="valor" className="input-field" />
        <button onClick={addVariable} disabled={selectedServiceIsActive} className="btn-primary w-full disabled:opacity-40">Adicionar ao service</button>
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

function YamlView({ rawYaml, containers, postMessage }: { rawYaml: string; containers: ContainerInfo[]; postMessage: PostMessage }) {
  const [draft, setDraft] = useState(rawYaml);
  const activeServices = containers.filter(isServiceActive).map((container) => container.service).filter(Boolean);
  const yamlLocked = activeServices.length > 0;
  useEffect(() => { setDraft(rawYaml); }, [rawYaml]);
  return <div className="h-full min-h-[520px] flex flex-col gap-3"><div className="flex items-center justify-between gap-4"><div><h2 className="text-sm font-semibold text-text-primary">Visualizar e editar compose YAML</h2><p className="text-xs text-text-muted">Salva diretamente no arquivo selecionado.</p>{yamlLocked && <p className="text-xs text-accent-orange mt-1">Pare todos os services antes de alterar o YAML. Ativos: {Array.from(new Set(activeServices)).join(', ')}</p>}</div><button onClick={() => postMessage('compose:raw:save', { rawYaml: draft })} disabled={yamlLocked} className="btn-primary flex items-center gap-2 disabled:opacity-40"><Save className="w-4 h-4" />Salvar YAML</button></div><textarea value={draft} onChange={(event) => setDraft(event.target.value)} readOnly={yamlLocked} spellCheck={false} className={`input-field flex-1 font-mono text-xs leading-5 resize-none ${yamlLocked ? 'opacity-70 cursor-not-allowed' : ''}`} /></div>;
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

function formatBuildDetails(build: ServiceDefinition['build']) {
  if (!build) { return ''; }
  if (typeof build === 'string') { return build; }
  const details = [`context=${build.context ?? '.'}`];
  if (build.dockerfile) { details.push(`dockerfile=${build.dockerfile}`); }
  if (build.args) { details.push(`args=${formatComposeValue(build.args)}`); }
  return details.join('\n');
}

function formatComposeValue(value: unknown): string {
  if (value === undefined || value === null || value === '') {
    return '';
  }
  if (Array.isArray(value)) {
    return value.map((item) => typeof item === 'object' ? JSON.stringify(item) : String(item)).join('\n');
  }
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${typeof item === 'object' ? JSON.stringify(item) : String(item)}`)
      .join('\n');
  }
  return String(value);
}

function getExtraServiceOptions(definition: ServiceDefinition) {
  const known = new Set(['image', 'build', 'ports', 'volumes', 'environment', 'env_file', 'depends_on', 'networks', 'command', 'restart', 'container_name', 'healthcheck']);
  return Object.entries(definition).filter(([key, value]) => !known.has(key) && value !== undefined && value !== null);
}

function isServiceActive(container?: ContainerInfo) {
  return !!container && ['running', 'unhealthy', 'starting', 'stopping', 'restarting'].includes(container.status);
}

function formatServiceDefinitionYaml(definition: ServiceDefinition) {
  return stringifyYamlValue(definition, 0);
}

function stringifyYamlValue(value: unknown, indent: number): string {
  const pad = ' '.repeat(indent);
  if (Array.isArray(value)) {
    if (value.length === 0) { return '[]'; }
    return value.map((item) => {
      if (item && typeof item === 'object') {
        return `${pad}-\n${stringifyYamlValue(item, indent + 2)}`;
      }
      return `${pad}- ${formatYamlScalar(item, indent + 2)}`;
    }).join('\n');
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) { return '{}'; }
    return entries.map(([key, item]) => {
      if (item && typeof item === 'object') {
        const nested = stringifyYamlValue(item, indent + 2);
        return `${pad}${key}: ${nested === '{}' || nested === '[]' ? nested : `\n${nested}`}`;
      }
      return `${pad}${key}: ${formatYamlScalar(item, indent + 2)}`;
    }).join('\n');
  }
  return `${pad}${formatYamlScalar(value, indent)}`;
}

function formatYamlScalar(value: unknown, indent: number): string {
  if (value === null || value === undefined) { return 'null'; }
  if (typeof value === 'number' || typeof value === 'boolean') { return String(value); }
  const text = String(value);
  if (text.includes('\n')) {
    const pad = ' '.repeat(indent);
    return `|\n${text.split(/\r?\n/).map((line) => `${pad}${line}`).join('\n')}`;
  }
  return JSON.stringify(text);
}

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return <div className="card flex items-center gap-3"><div>{icon}</div><div><div className="text-2xl font-semibold text-text-primary">{value}</div><div className="text-xs uppercase text-text-muted tracking-wide">{label}</div></div></div>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><span className="text-text-muted">{label}: </span><span className="text-text-secondary font-mono whitespace-pre-wrap break-all">{value}</span></div>;
}

function ServiceOptionBlock({ title, value }: { title: string; value: string }) {
  if (!value) { return null; }
  return (
    <section className="rounded-md border border-panel-border bg-panel-bg p-3 text-xs">
      <h3 className="font-medium text-text-primary mb-2">{title}</h3>
      <pre className="font-mono text-[11px] text-text-secondary whitespace-pre-wrap break-words leading-5 m-0">{value}</pre>
    </section>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="card text-center py-12"><FileText className="w-8 h-8 mx-auto text-text-muted mb-3" /><h2 className="text-sm font-semibold text-text-primary">{title}</h2><p className="text-xs text-text-muted mt-1">{text}</p></div>;
}

function SmallBtn({ label, variant, onClick, disabled, title }: { label: string; variant: 'green' | 'orange' | 'blue' | 'red' | 'default'; onClick: () => void; disabled?: boolean; title?: string }) {
  const styles: Record<string, string> = { green: 'text-accent-green', orange: 'text-accent-orange', blue: 'text-accent-blue', red: 'text-accent-red', default: 'text-text-secondary' };
  return <button onClick={onClick} disabled={disabled} title={title} className={`px-2.5 py-1 rounded-md text-xs ${styles[variant]} hover:bg-panel-card-hover border border-panel-border transition-colors disabled:opacity-40 disabled:hover:bg-transparent`}>{label}</button>;
}

function StackBtn({ icon, label, variant, onClick, disabled }: { icon: React.ReactNode; label: string; variant: 'green' | 'orange' | 'red' | 'blue' | 'purple'; onClick: () => void; disabled?: boolean }) {
  const styles: Record<string, string> = { green: 'text-accent-green border-accent-green/30', orange: 'text-accent-orange border-accent-orange/30', red: 'text-accent-red border-accent-red/30', blue: 'text-accent-blue border-accent-blue/30', purple: 'text-accent-purple border-accent-purple/30' };
  return <button onClick={onClick} disabled={disabled} className={`px-3 py-1.5 text-xs rounded-md border ${styles[variant]} hover:bg-panel-card-hover transition-colors disabled:opacity-30 flex items-center gap-1.5`}>{icon}{label}</button>;
}
