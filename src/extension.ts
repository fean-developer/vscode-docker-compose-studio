import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import { DockerService } from './docker/dockerService';
import { YamlService } from './yaml/yamlService';
import { ComposeCompletionProvider } from './yaml/completionProvider';
import { DiagnosticProvider } from './yaml/diagnosticProvider';
import { StatusProvider } from './providers/statusProvider';
import { LogProvider } from './providers/logProvider';
import { ComposeFileDetector } from './utils/fileUtils';
import { StackCommands } from './commands/stackCommands';
import { LauncherViewProvider, WebviewProvider } from './webview/webviewProvider';
import { FROM_WEBVIEW, TO_WEBVIEW } from './webview/messages';
import { getConfig, onConfigChange } from './utils/config';

const COMPOSE_FILE_SELECTOR: vscode.DocumentSelector = [
  { language: 'yaml', pattern: '**/compose.{yaml,yml}' },
  { language: 'yaml', pattern: '**/docker-compose.{yaml,yml}' },
  { language: 'dockercompose', pattern: '**/*' },
];

interface ImageSearchResult {
  name: string;
  description?: string;
  source: string;
}

export async function activate(context: vscode.ExtensionContext) {
  // Load config
  const config = getConfig();

  // Core services
  const dockerService = new DockerService(config.composeCommand);
  const yamlService = new YamlService();
  const fileDetector = new ComposeFileDetector();
  const statusProvider = new StatusProvider(dockerService);
  const logProvider = new LogProvider(dockerService);
  const webviewProvider = new WebviewProvider(context.extensionUri);
  let activeComposeFile: string | undefined;

  // Scan for compose files
  if (config.autoDetectFiles) {
    await fileDetector.scan();
    fileDetector.startWatching();
  }

  // Start polling if files found
  const files = fileDetector.getFiles();
  activeComposeFile = files[0];
  if (files.length > 0) {
    statusProvider.startPolling(files[0], config.pollingInterval);
  }

  // React to config changes
  const configWatcher = onConfigChange(() => {
    const updated = getConfig();
    dockerService.setComposeCommand(updated.composeCommand);
    // Restart polling with new interval if active
    const activeFile = fileDetector.getFiles()[0];
    if (activeFile) {
      statusProvider.startPolling(activeFile, updated.pollingInterval);
    }
  });

  // YAML language features
  const completionProvider = vscode.languages.registerCompletionItemProvider(
    COMPOSE_FILE_SELECTOR,
    new ComposeCompletionProvider(),
    '.', ':', ' '
  );

  const diagnosticProvider = new DiagnosticProvider(yamlService);

  // Stack commands
  const stackCommands = new StackCommands(dockerService, statusProvider, fileDetector);
  stackCommands.register(context);

  // --- Webview message handling ---
  function getActiveFile(): string | undefined {
    const detected = fileDetector.getFiles();
    if (activeComposeFile && detected.includes(activeComposeFile)) {
      return activeComposeFile;
    }
    activeComposeFile = detected[0];
    return activeComposeFile;
  }

  function readComposeDocument(file: string) {
    const content = fs.readFileSync(file, 'utf-8');
    return { content, document: yamlService.parse(content) };
  }

  function writeComposeDocument(file: string, document: ReturnType<typeof yamlService.parse>) {
    fs.writeFileSync(file, yamlService.stringify(document), 'utf-8');
  }

  function getWorkspaceRoot(): string | undefined {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  }

  function resolveComposeTarget(directory: string | undefined, fileName: string | undefined): string {
    const root = getWorkspaceRoot();
    if (!root) {
      throw new Error('Abra uma pasta no VS Code antes de criar um compose.');
    }
    const safeFileName = (fileName || 'docker-compose.yml').trim();
    if (!safeFileName.endsWith('.yml') && !safeFileName.endsWith('.yaml')) {
      throw new Error('O arquivo compose precisa terminar com .yml ou .yaml.');
    }
    const target = path.resolve(root, directory?.trim() || '.', safeFileName);
    const relative = path.relative(root, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error('O compose precisa ser criado dentro do workspace atual.');
    }
    return target;
  }

  function toWorkspaceRelative(directory: string): string {
    const root = getWorkspaceRoot();
    if (!root) {
      return '.';
    }
    const relative = path.relative(root, directory);
    return relative || '.';
  }

  function requestJson(url: string): Promise<any> {
    return new Promise((resolve, reject) => {
      https.get(url, { headers: { Accept: 'application/json', 'User-Agent': 'Docker-Compose-Studio' } }, (response) => {
        let data = '';
        response.on('data', (chunk) => { data += chunk; });
        response.on('end', () => {
          if ((response.statusCode ?? 500) >= 400) {
            reject(new Error(`Registry returned HTTP ${response.statusCode}`));
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch (error) {
            reject(error);
          }
        });
      }).on('error', reject);
    });
  }

  async function searchDockerHub(query: string): Promise<ImageSearchResult[]> {
    const encoded = encodeURIComponent(query);
    const result = await requestJson(`https://hub.docker.com/v2/search/repositories/?query=${encoded}&page_size=10`);
    return (result.results ?? []).map((item: any) => {
      const name = item.repo_name || item.name;
      const namespace = item.repo_owner || item.namespace;
      const image = namespace && namespace !== 'library' ? `${namespace}/${name}:latest` : `${name}:latest`;
      return { name: image, description: item.short_description || item.description, source: 'Docker Hub' };
    }).filter((item: ImageSearchResult) => item.name);
  }

  async function searchRegistryCatalog(registryUrl: string, query: string): Promise<ImageSearchResult[]> {
    const base = registryUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const result = await requestJson(`https://${base}/v2/_catalog?n=100`);
    const repositories = (result.repositories ?? []) as string[];
    return repositories
      .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 10)
      .map((name) => ({ name: `${base}/${name}:latest`, description: 'Registry catalog result', source: base }));
  }

  async function refreshComposeFiles(selectedFile?: string) {
    const files = await fileDetector.scan();
    if (selectedFile) {
      activeComposeFile = selectedFile;
    } else if (!activeComposeFile || !files.includes(activeComposeFile)) {
      activeComposeFile = files[0];
    }
    webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_FILES_UPDATE, payload: files });
  }

  function sendComposeUpdate() {
    const file = getActiveFile();
    if (!file) {
      return;
    }
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const doc = yamlService.parse(content);
      webviewProvider.postMessage({
        command: TO_WEBVIEW.COMPOSE_UPDATE,
        payload: { document: doc, activeFile: file, rawYaml: content },
      });
    } catch {
      // File read error — skip
    }
  }

  webviewProvider.onMessage(async (msg) => {
    const file = getActiveFile();
    const payload: any = msg.payload ?? {};

    try {
      switch (msg.command) {
        // --- Dashboard ---
        case FROM_WEBVIEW.DASHBOARD_GET: {
          const [sysInfo, allContainers, imgs, nets, vols] = await Promise.all([
            dockerService.getSystemInfo(),
            dockerService.listAllContainers(),
            dockerService.listImages(),
            dockerService.listNetworks(),
            dockerService.listVolumes(),
          ]);
          webviewProvider.postMessage({ command: TO_WEBVIEW.SYSTEM_INFO_UPDATE, payload: sysInfo });
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: allContainers });
          webviewProvider.postMessage({ command: TO_WEBVIEW.IMAGES_UPDATE, payload: imgs });
          webviewProvider.postMessage({ command: TO_WEBVIEW.NETWORKS_UPDATE, payload: nets });
          webviewProvider.postMessage({ command: TO_WEBVIEW.VOLUMES_UPDATE, payload: vols });
          break;
        }
        case FROM_WEBVIEW.SYSTEM_INFO_GET: {
          const info = await dockerService.getSystemInfo();
          webviewProvider.postMessage({ command: TO_WEBVIEW.SYSTEM_INFO_UPDATE, payload: info });
          break;
        }

        // --- Container management ---
        case FROM_WEBVIEW.CONTAINERS_LIST: {
          const all = await dockerService.listAllContainers();
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: all });
          if (all.length === 0) {
            console.log('[Docker Composer Studio] containers:list returned 0 containers');
          }
          break;
        }
        case FROM_WEBVIEW.CONTAINER_START: {
          await dockerService.startContainer(payload.containerId);
          const all = await dockerService.listAllContainers();
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: all });
          break;
        }
        case FROM_WEBVIEW.CONTAINER_STOP: {
          await dockerService.stopContainer(payload.containerId);
          const all = await dockerService.listAllContainers();
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: all });
          break;
        }
        case FROM_WEBVIEW.CONTAINER_RESTART: {
          await dockerService.restartContainer(payload.containerId);
          const all = await dockerService.listAllContainers();
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: all });
          break;
        }
        case FROM_WEBVIEW.CONTAINER_REMOVE: {
          await dockerService.removeContainer(payload.containerId, true);
          const all = await dockerService.listAllContainers();
          webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: all });
          break;
        }
        case FROM_WEBVIEW.CONTAINER_LOGS: {
          const containerId = payload.containerId;
          if (!containerId) { break; }
          const result = await dockerService.getContainerLogHistory(containerId, 300);
          const entries = result.stdout
            .split('\n')
            .filter((line) => line.trim().length > 0)
            .map((line) => {
              const upper = line.toUpperCase();
              const level = upper.includes('ERROR') || upper.includes('FATAL') || upper.includes('PANIC')
                ? 'error'
                : upper.includes('WARN')
                  ? 'warn'
                  : upper.includes('DEBUG') || upper.includes('TRACE')
                    ? 'debug'
                    : 'info';
              return {
                service: containerId,
                timestamp: new Date().toISOString(),
                message: line,
                level,
              };
            });
          webviewProvider.postMessage({ command: TO_WEBVIEW.LOG_HISTORY, payload: entries });
          break;
        }

        // --- Images ---
        case FROM_WEBVIEW.IMAGES_LIST: {
          const imgs = await dockerService.listImages();
          webviewProvider.postMessage({ command: TO_WEBVIEW.IMAGES_UPDATE, payload: imgs });
          break;
        }
        case FROM_WEBVIEW.IMAGE_PULL: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'pulling' });
          await dockerService.pullImage(payload.imageName);
          const imgs = await dockerService.listImages();
          webviewProvider.postMessage({ command: TO_WEBVIEW.IMAGES_UPDATE, payload: imgs });
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'pulling' });
          break;
        }
        case FROM_WEBVIEW.IMAGE_REMOVE: {
          await dockerService.removeImage(payload.imageId);
          const imgs = await dockerService.listImages();
          webviewProvider.postMessage({ command: TO_WEBVIEW.IMAGES_UPDATE, payload: imgs });
          break;
        }

        // --- Networks ---
        case FROM_WEBVIEW.NETWORKS_LIST: {
          const nets = await dockerService.listNetworks();
          webviewProvider.postMessage({ command: TO_WEBVIEW.NETWORKS_UPDATE, payload: nets });
          break;
        }
        case FROM_WEBVIEW.NETWORK_REMOVE: {
          await dockerService.removeNetwork(payload.networkId);
          const nets = await dockerService.listNetworks();
          webviewProvider.postMessage({ command: TO_WEBVIEW.NETWORKS_UPDATE, payload: nets });
          break;
        }

        // --- Volumes ---
        case FROM_WEBVIEW.VOLUMES_LIST: {
          const vols = await dockerService.listVolumes();
          webviewProvider.postMessage({ command: TO_WEBVIEW.VOLUMES_UPDATE, payload: vols });
          break;
        }
        case FROM_WEBVIEW.VOLUME_REMOVE: {
          await dockerService.removeVolume(payload.volumeName);
          const vols = await dockerService.listVolumes();
          webviewProvider.postMessage({ command: TO_WEBVIEW.VOLUMES_UPDATE, payload: vols });
          break;
        }

        // --- Settings ---
        case FROM_WEBVIEW.SETTINGS_SAVE: {
          const settings = vscode.workspace.getConfiguration('dockerComposeStudio');
          if (payload.composeCommand) {
            await settings.update('composeCommand', payload.composeCommand, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.pollingInterval !== undefined) {
            await settings.update('pollingInterval', payload.pollingInterval, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.logBufferSize !== undefined) {
            await settings.update('logBufferSize', payload.logBufferSize, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.autoDetectFiles !== undefined) {
            await settings.update('autoDetectFiles', payload.autoDetectFiles, vscode.ConfigurationTarget.Workspace);
          }
          vscode.window.showInformationMessage('Docker Composer Studio settings saved.');
          break;
        }

        // --- Compose files ---
        case FROM_WEBVIEW.COMPOSE_FILES_LIST: {
          webviewProvider.postMessage({
            command: TO_WEBVIEW.COMPOSE_FILES_UPDATE,
            payload: fileDetector.getFiles(),
          });
          break;
        }
        case FROM_WEBVIEW.COMPOSE_FILE_SELECT: {
          const selectedFile = payload.file;
          if (selectedFile) {
            activeComposeFile = selectedFile;
            statusProvider.startPolling(selectedFile, getConfig().pollingInterval);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_DIRECTORY_PICK: {
          const root = getWorkspaceRoot();
          const selected = await vscode.window.showOpenDialog({
            canSelectFiles: false,
            canSelectFolders: true,
            canSelectMany: false,
            defaultUri: root ? vscode.Uri.file(root) : undefined,
            openLabel: 'Selecionar diretorio do compose',
          });
          if (selected?.[0]) {
            webviewProvider.postMessage({
              command: TO_WEBVIEW.COMPOSE_DIRECTORY_SELECTED,
              payload: { directory: toWorkspaceRelative(selected[0].fsPath) },
            });
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_IMAGE_SEARCH: {
          const query = String(payload.query || '').trim();
          if (!query) {
            webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_IMAGE_RESULTS, payload: { results: [] } });
            break;
          }
          const registryType = payload.registryType || 'dockerhub';
          const results = registryType === 'custom' && payload.registryUrl
            ? await searchRegistryCatalog(String(payload.registryUrl), query)
            : await searchDockerHub(query);
          webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_IMAGE_RESULTS, payload: { results } });
          break;
        }
        case FROM_WEBVIEW.COMPOSE_FILE_CREATE: {
          const target = resolveComposeTarget(payload.directory, payload.fileName);
          if (fs.existsSync(target)) {
            throw new Error(`Arquivo ja existe: ${target}`);
          }
          const serviceName = (payload.serviceName || 'app').trim();
          const includeService = Boolean(payload.includeSampleService);
          const includeNetwork = Boolean(payload.includeNetwork);
          const includeVolume = Boolean(payload.includeVolume);
          const networkName = (payload.networkName || 'app-net').trim();
          const volumeName = (payload.volumeName || 'app-data').trim();
          const ports = Array.isArray(payload.ports)
            ? payload.ports.map((port: unknown) => String(port).trim()).filter(Boolean)
            : (() => {
              const containerPort = String(payload.containerPort || '').trim();
              const hostPort = String(payload.hostPort || '').trim();
              return hostPort && containerPort ? [`${hostPort}:${containerPort}`] : [];
            })();
          const document: ReturnType<typeof yamlService.parse> = {
            services: includeService ? {
              [serviceName]: {
                image: (payload.image || 'nginx:alpine').trim(),
                ...(ports.length > 0 ? { ports } : {}),
                ...(includeNetwork ? { networks: [networkName] } : {}),
                ...(includeVolume ? { volumes: [`${volumeName}:/data`] } : {}),
              },
            } : {},
            ...(includeNetwork ? { networks: { [networkName]: { driver: 'bridge' } } } : {}),
            ...(includeVolume ? { volumes: { [volumeName]: { driver: 'local' } } } : {}),
          };
          fs.mkdirSync(path.dirname(target), { recursive: true });
          writeComposeDocument(target, document);
          await refreshComposeFiles(target);
          statusProvider.startPolling(target, getConfig().pollingInterval);
          sendComposeUpdate();
          vscode.window.showInformationMessage(`Compose criado: ${path.basename(target)}`);
          break;
        }

        // --- Stack operations ---
        case FROM_WEBVIEW.STACK_START: {
          if (!file) { break; }
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'start' });
          await dockerService.composeUp(file, payload);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'start' });
          break;
        }
        case FROM_WEBVIEW.STACK_STOP: {
          if (!file) { break; }
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'stop' });
          await dockerService.composeStop(file, payload?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'stop' });
          break;
        }
        case FROM_WEBVIEW.STACK_DOWN: {
          if (!file) { break; }
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'down' });
          await dockerService.composeDown(file, payload);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'down' });
          break;
        }
        case FROM_WEBVIEW.STACK_RESTART: {
          if (!file) { break; }
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'restart' });
          await dockerService.composeRestart(file, payload?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'restart' });
          break;
        }
        case FROM_WEBVIEW.STACK_BUILD: {
          if (!file) { break; }
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, payload: 'build' });
          await dockerService.composeBuild(file, payload?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, payload: 'build' });
          break;
        }
        case FROM_WEBVIEW.STACK_SCALE: {
          if (!file) { break; }
          const { service, replicas } = payload;
          if (service && replicas !== undefined) {
            await dockerService.composeScale(file, service, replicas);
          }
          break;
        }

        // --- Logs ---
        case FROM_WEBVIEW.LOGS_START: {
          if (!file) { break; }
          const logService = payload.service;
          if (logService) {
            const history = logProvider.getHistory(logService);
            webviewProvider.postMessage({ command: TO_WEBVIEW.LOG_HISTORY, payload: { service: logService, entries: history } });
            logProvider.startStreaming(file, logService);
          }
          break;
        }
        case FROM_WEBVIEW.LOGS_STOP: {
          const logService = payload.service;
          if (logService) {
            logProvider.stopStreaming(logService);
          }
          break;
        }

        // --- Service CRUD ---
        case FROM_WEBVIEW.SERVICE_ADD: {
          if (!file) { break; }
          const { name, ...definition } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            const updated = yamlService.addService(document, { name, ...definition });
            writeComposeDocument(file, updated);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_UPDATE: {
          if (!file) { break; }
          const { name, changes } = payload;
          if (name && changes) {
            const { document } = readComposeDocument(file);
            const updated = yamlService.updateService(document, name, changes);
            writeComposeDocument(file, updated);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_REMOVE: {
          if (!file) { break; }
          const { name } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            const updated = yamlService.removeService(document, name);
            writeComposeDocument(file, updated);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_RAW_SAVE: {
          if (!file) { break; }
          if (typeof payload.rawYaml === 'string') {
            yamlService.validate(payload.rawYaml);
            fs.writeFileSync(file, payload.rawYaml, 'utf-8');
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_NETWORK_ADD: {
          if (!file) { break; }
          const { name, driver, external } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            document.networks = {
              ...(document.networks ?? {}),
              [name]: {
                ...(driver ? { driver } : {}),
                ...(external !== undefined ? { external: Boolean(external) } : {}),
              },
            };
            writeComposeDocument(file, document);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_NETWORK_REMOVE: {
          if (!file) { break; }
          const { name } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            const { [name]: _removed, ...remaining } = document.networks ?? {};
            document.networks = remaining;
            writeComposeDocument(file, document);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_VOLUME_ADD: {
          if (!file) { break; }
          const { name, driver, external } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            document.volumes = {
              ...(document.volumes ?? {}),
              [name]: {
                ...(driver ? { driver } : {}),
                ...(external !== undefined ? { external: Boolean(external) } : {}),
              },
            };
            writeComposeDocument(file, document);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_VOLUME_REMOVE: {
          if (!file) { break; }
          const { name } = payload;
          if (name) {
            const { document } = readComposeDocument(file);
            const { [name]: _removed, ...remaining } = document.volumes ?? {};
            document.volumes = remaining;
            writeComposeDocument(file, document);
            sendComposeUpdate();
          }
          break;
        }

        // --- Data requests ---
        case FROM_WEBVIEW.COMPOSE_GET: {
          sendComposeUpdate();
          break;
        }
        case FROM_WEBVIEW.STATUS_GET: {
          webviewProvider.postMessage({
            command: TO_WEBVIEW.CONTAINERS_UPDATE,
            payload: statusProvider.getContainers(),
          });
          break;
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      webviewProvider.postMessage({ command: TO_WEBVIEW.ERROR, payload: { message } });
    }
  });

  // Forward status changes to webview
  statusProvider.onStatusChange((containers) => {
    webviewProvider.postMessage({
      command: TO_WEBVIEW.CONTAINERS_UPDATE,
      payload: containers,
    });
  });

  // Forward log lines to webview
  logProvider.onLogLine((entry) => {
    webviewProvider.postMessage({
      command: TO_WEBVIEW.LOG_LINE,
      payload: entry,
    });
  });

  // Open panel command
  const openPanelCmd = vscode.commands.registerCommand('dockerComposeStudio.openPanel', async () => {
    webviewProvider.createOrShowPanel();
    await vscode.commands.executeCommand('workbench.action.closeSidebar');
    await vscode.commands.executeCommand('workbench.action.closePanel');
    // Delay initial data push to allow the webview to load and register message handlers
    setTimeout(async () => {
      try {
        const [sysInfo, allContainers, imgs, nets, vols] = await Promise.all([
          dockerService.getSystemInfo(),
          dockerService.listAllContainers(),
          dockerService.listImages(),
          dockerService.listNetworks(),
          dockerService.listVolumes(),
        ]);
        webviewProvider.postMessage({ command: TO_WEBVIEW.SYSTEM_INFO_UPDATE, payload: sysInfo });
        webviewProvider.postMessage({ command: TO_WEBVIEW.ALL_CONTAINERS_UPDATE, payload: allContainers });
        webviewProvider.postMessage({ command: TO_WEBVIEW.IMAGES_UPDATE, payload: imgs });
        webviewProvider.postMessage({ command: TO_WEBVIEW.NETWORKS_UPDATE, payload: nets });
        webviewProvider.postMessage({ command: TO_WEBVIEW.VOLUMES_UPDATE, payload: vols });
        webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_FILES_UPDATE, payload: fileDetector.getFiles() });
      } catch {
        // ignore init errors
      }
      sendComposeUpdate();
      webviewProvider.postMessage({
        command: TO_WEBVIEW.CONTAINERS_UPDATE,
        payload: statusProvider.getContainers(),
      });
    }, 500);
  });

  const launcherViewProvider = vscode.window.registerWebviewViewProvider(
    LauncherViewProvider.viewType,
    new LauncherViewProvider()
  );

  // Register disposables
  context.subscriptions.push(
    completionProvider,
    diagnosticProvider,
    statusProvider,
    logProvider,
    fileDetector,
    stackCommands,
    webviewProvider,
    openPanelCmd,
    launcherViewProvider,
    configWatcher,
  );
}

export function deactivate() {
  // All cleanup handled via disposables
}
