import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import { spawn } from 'child_process';
import { parseDocument } from 'yaml';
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

const REGISTRY_SECRET_KEY = 'dockerComposeStudio.registrySecret';

interface RegistryAuthInput {
  registryProvider?: string;
  registryUrl?: string;
  registryAuthType?: string;
  registryUsername?: string;
  registrySecret?: string;
  registryLoginWithDocker?: boolean;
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
    const activeFile = getActiveFile();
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
  function getComposeFilesForWebview(): string[] {
    const files = fileDetector.getFiles();
    if (activeComposeFile && fs.existsSync(activeComposeFile)) {
      return Array.from(new Set([...files, activeComposeFile])).sort();
    }
    return files;
  }

  function getActiveFile(): string | undefined {
    const detected = fileDetector.getFiles();
    if (activeComposeFile && fs.existsSync(activeComposeFile)) {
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
    const safeFileName = (fileName || 'docker-compose.yml').trim();
    if (!safeFileName.endsWith('.yml') && !safeFileName.endsWith('.yaml')) {
      throw new Error('O arquivo compose precisa terminar com .yml ou .yaml.');
    }
    if (safeFileName !== path.basename(safeFileName)) {
      throw new Error('Informe apenas o nome do arquivo compose, sem diretorios no campo de nome.');
    }
    const selectedDirectory = (directory?.trim() || '.');
    if (!root && !path.isAbsolute(selectedDirectory)) {
      throw new Error('Abra uma pasta no VS Code ou selecione um diretorio absoluto antes de criar um compose.');
    }
    const targetDirectory = path.isAbsolute(selectedDirectory)
      ? selectedDirectory
      : path.resolve(root!, selectedDirectory);
    const target = path.resolve(targetDirectory, safeFileName);
    return target;
  }

  function toWorkspaceRelative(directory: string): string {
    const root = getWorkspaceRoot();
    if (!root) {
      return directory;
    }
    const relative = path.relative(root, directory);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      return directory;
    }
    return relative || '.';
  }

  function requestJson(url: string, headers: Record<string, string> = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      https.get(url, { headers: { Accept: 'application/json', 'User-Agent': 'Docker-Compose-Studio', ...headers } }, (response) => {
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
    const base = normalizeRegistryHost(registryUrl);
    const result = await requestJson(`https://${base}/v2/_catalog?n=100`, await getRegistryAuthHeaders());
    const repositories = (result.repositories ?? []) as string[];
    return repositories
      .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 10)
      .map((name) => ({ name: `${base}/${name}:latest`, description: 'Registry catalog result', source: base }));
  }

  function normalizeRegistryHost(registryUrl: string): string {
    return registryUrl.replace(/^https?:\/\//, '').replace(/\/$/, '').trim();
  }

  async function getRegistryAuthHeaders(): Promise<Record<string, string>> {
    const cfg = getConfig();
    const secret = await context.secrets.get(REGISTRY_SECRET_KEY);
    return getRegistryAuthHeadersFor({ ...cfg, registrySecret: secret });
  }

  function getRegistryAuthHeadersFor(input: RegistryAuthInput): Record<string, string> {
    const secret = input.registrySecret;
    if (!secret) {
      return {};
    }
    if (input.registryAuthType === 'basic' && input.registryUsername) {
      return { Authorization: `Basic ${Buffer.from(`${input.registryUsername}:${secret}`).toString('base64')}` };
    }
    if (input.registryAuthType === 'bearer') {
      return { Authorization: `Bearer ${secret}` };
    }
    return {};
  }

  async function dockerLogin(registryUrl: string, input?: RegistryAuthInput): Promise<void> {
    const cfg = { ...getConfig(), ...(input ?? {}) };
    const secret = input?.registrySecret || await context.secrets.get(REGISTRY_SECRET_KEY);
    if (!cfg.registryLoginWithDocker || !secret || cfg.registryAuthType === 'bearer') {
      return;
    }
    const username = cfg.registryUsername || (cfg.registryProvider === 'ecr' ? 'AWS' : '');
    if (!username) {
      throw new Error('Informe o usuário do registry para executar docker login.');
    }
    const host = normalizeRegistryHost(registryUrl || cfg.registryUrl || (cfg.registryProvider === 'dockerhub' ? 'index.docker.io' : ''));
    await new Promise<void>((resolve, reject) => {
      const args = ['login'];
      if (host) {
        args.push(host);
      }
      args.push('--username', username, '--password-stdin');
      const child = spawn('docker', args, { shell: false });
      let stderr = '';
      child.stderr.on('data', (chunk) => { stderr += String(chunk); });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) {
          resolve();
          return;
        }
        reject(new Error(stderr.trim() || `docker login exited with code ${code}`));
      });
      child.stdin.end(secret);
    });
  }

  async function dockerLogout(registryUrl: string, input?: RegistryAuthInput): Promise<void> {
    const cfg = { ...getConfig(), ...(input ?? {}) };
    const host = normalizeRegistryHost(registryUrl || cfg.registryUrl || (cfg.registryProvider === 'dockerhub' ? 'index.docker.io' : ''));
    await new Promise<void>((resolve, reject) => {
      const args = ['logout'];
      if (host) {
        args.push(host);
      }
      const child = spawn('docker', args, { shell: false });
      let stderr = '';
      child.stderr.on('data', (chunk) => { stderr += String(chunk); });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) {
          resolve();
          return;
        }
        reject(new Error(stderr.trim() || `docker logout exited with code ${code}`));
      });
    });
  }

  async function getSettingsPayload() {
    const cfg = getConfig();
    return {
      ...cfg,
      hasRegistrySecret: Boolean(await context.secrets.get(REGISTRY_SECRET_KEY)),
    };
  }

  async function sendSettingsUpdate() {
    webviewProvider.postMessage({ command: TO_WEBVIEW.SETTINGS_UPDATE, payload: await getSettingsPayload() });
  }

  async function testRegistryConnection(input: RegistryAuthInput) {
    const cfg = { ...getConfig(), ...input };
    const secret = input.registrySecret || await context.secrets.get(REGISTRY_SECRET_KEY) || '';
    if (cfg.registryLoginWithDocker && cfg.registryAuthType !== 'bearer') {
      await dockerLogin(String(cfg.registryUrl || ''), { ...cfg, registrySecret: secret });
      return { ok: true, message: 'Docker login executado com sucesso.' };
    }
    if (cfg.registryProvider === 'dockerhub' && !cfg.registryUrl) {
      await searchDockerHub('hello-world');
      return { ok: true, message: 'Docker Hub respondeu com sucesso.' };
    }
    const host = normalizeRegistryHost(String(cfg.registryUrl || ''));
    if (!host) {
      throw new Error('Informe a Registry URL para testar essa conexão.');
    }
    await requestJson(`https://${host}/v2/_catalog?n=1`, getRegistryAuthHeadersFor({ ...cfg, registrySecret: secret }));
    return { ok: true, message: `Registry ${host} respondeu com sucesso.` };
  }

  async function refreshComposeFiles(selectedFile?: string) {
    const files = await fileDetector.scan();
    if (selectedFile) {
      activeComposeFile = selectedFile;
    } else if (!activeComposeFile || !fs.existsSync(activeComposeFile)) {
      activeComposeFile = files[0];
    }
    webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_FILES_UPDATE, payload: getComposeFilesForWebview() });
  }

  function parseKeyValueLines(text: unknown): Record<string, string> | undefined {
    const entries = String(text || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf('=');
        return separator === -1
          ? [line, ''] as const
          : [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
      })
      .filter(([key]) => key);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }

  function parseListLines(text: unknown): string[] {
    return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  function parseDependsOn(text: unknown): string[] | Record<string, { condition?: string }> | undefined {
    const lines = parseListLines(text);
    if (!lines.length) {
      return undefined;
    }
    if (!lines.some((line) => line.includes(':'))) {
      return lines;
    }
    return Object.fromEntries(lines.map((line) => {
      const [service, condition] = line.split(':').map((part) => part.trim());
      return [service, condition ? { condition } : {}];
    }).filter(([service]) => service));
  }

  function namedVolumeFromMount(mount: string): string | undefined {
    const [source] = mount.split(':');
    if (!source || source.startsWith('.') || source.startsWith('/') || source.startsWith('~')) {
      return undefined;
    }
    return source;
  }

  function parseServiceDefinitionYaml(serviceName: string, yamlText: unknown): Record<string, unknown> {
    const raw = String(yamlText || '').trim();
    if (!raw) {
      throw new Error('Informe o YAML do service antes de salvar.');
    }
    const doc = parseDocument(raw);
    if (doc.errors.length > 0) {
      throw new Error(doc.errors[0].message);
    }
    const parsed = doc.toJSON();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('O YAML do service precisa ser um objeto.');
    }
    const record = parsed as Record<string, unknown>;
    const services = record.services;
    if (services && typeof services === 'object' && !Array.isArray(services)) {
      const serviceDefinition = (services as Record<string, unknown>)[serviceName];
      if (serviceDefinition && typeof serviceDefinition === 'object' && !Array.isArray(serviceDefinition)) {
        return serviceDefinition as Record<string, unknown>;
      }
    }
    const namedDefinition = record[serviceName];
    if (namedDefinition && typeof namedDefinition === 'object' && !Array.isArray(namedDefinition) && Object.keys(record).length === 1) {
      return namedDefinition as Record<string, unknown>;
    }
    return record;
  }

  function assertServiceStopped(serviceName: string) {
    const activeStatuses = new Set(['running', 'unhealthy', 'starting', 'stopping', 'restarting']);
    const activeContainer = statusProvider.getContainers().find((container) => (
      container.service === serviceName && activeStatuses.has(container.status)
    ));
    if (activeContainer) {
      throw new Error(`Pare o service "${serviceName}" antes de alterar o YAML dele.`);
    }
  }

  function assertNoActiveServices() {
    const activeStatuses = new Set(['running', 'unhealthy', 'starting', 'stopping', 'restarting']);
    const activeServices = statusProvider.getContainers()
      .filter((container) => activeStatuses.has(container.status))
      .map((container) => container.service)
      .filter(Boolean);
    if (activeServices.length > 0) {
      throw new Error(`Pare todos os services antes de alterar o YAML bruto. Services ativos: ${Array.from(new Set(activeServices)).join(', ')}.`);
    }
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
        case FROM_WEBVIEW.SETTINGS_GET: {
          await sendSettingsUpdate();
          break;
        }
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
          if (payload.registryProvider !== undefined) {
            await settings.update('registryProvider', payload.registryProvider, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.registryUrl !== undefined) {
            await settings.update('registryUrl', payload.registryUrl, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.registryAuthType !== undefined) {
            await settings.update('registryAuthType', payload.registryAuthType, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.registryUsername !== undefined) {
            await settings.update('registryUsername', payload.registryUsername, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.registryLoginWithDocker !== undefined) {
            await settings.update('registryLoginWithDocker', payload.registryLoginWithDocker, vscode.ConfigurationTarget.Workspace);
          }
          if (payload.registrySecret) {
            await context.secrets.store(REGISTRY_SECRET_KEY, String(payload.registrySecret));
          }
          if (payload.registryLoginWithDocker && payload.registryAuthType !== 'bearer') {
            await dockerLogin(String(payload.registryUrl || ''), payload);
          }
          await sendSettingsUpdate();
          vscode.window.showInformationMessage('Docker Composer Studio settings saved.');
          break;
        }
        case FROM_WEBVIEW.SETTINGS_TEST: {
          try {
            const result = await testRegistryConnection(payload ?? {});
            webviewProvider.postMessage({ command: TO_WEBVIEW.SETTINGS_TEST_RESULT, payload: result });
            vscode.window.showInformationMessage(result.message);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            webviewProvider.postMessage({ command: TO_WEBVIEW.SETTINGS_TEST_RESULT, payload: { ok: false, message } });
            vscode.window.showErrorMessage(`Registry test failed: ${message}`);
          }
          break;
        }
        case FROM_WEBVIEW.SETTINGS_DISCONNECT: {
          await context.secrets.delete(REGISTRY_SECRET_KEY);
          if (payload?.registryLoginWithDocker) {
            try {
              await dockerLogout(String(payload.registryUrl || ''), payload);
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              vscode.window.showWarningMessage(`Registry secret removed, but docker logout failed: ${message}`);
            }
          }
          await sendSettingsUpdate();
          webviewProvider.postMessage({ command: TO_WEBVIEW.SETTINGS_TEST_RESULT, payload: { ok: true, message: 'Autenticação removida. Buscas em imagens privadas podem parar de funcionar.' } });
          vscode.window.showInformationMessage('Registry authentication removed.');
          break;
        }

        // --- Compose files ---
        case FROM_WEBVIEW.COMPOSE_FILES_LIST: {
          webviewProvider.postMessage({
            command: TO_WEBVIEW.COMPOSE_FILES_UPDATE,
            payload: getComposeFilesForWebview(),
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
        case FROM_WEBVIEW.COMPOSE_FILE_PICK: {
          const selected = await vscode.window.showOpenDialog({
            canSelectFiles: true,
            canSelectFolders: false,
            canSelectMany: false,
            filters: { 'Compose YAML': ['yml', 'yaml'] },
            openLabel: 'Selecionar compose YAML',
          });
          if (selected?.[0]) {
            activeComposeFile = selected[0].fsPath;
            const files = fileDetector.addFile(activeComposeFile);
            webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_FILES_UPDATE, payload: files });
            statusProvider.startPolling(activeComposeFile, getConfig().pollingInterval);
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
              requestId: msg.requestId,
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
          const cfg = getConfig();
          const registryType = payload.registryType || cfg.registryProvider || 'dockerhub';
          const registryUrl = String(payload.registryUrl || cfg.registryUrl || '');
          const results = registryType !== 'dockerhub' && registryUrl
            ? await searchRegistryCatalog(registryUrl, query)
            : await searchDockerHub(query);
          webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_IMAGE_RESULTS, payload: { results } });
          break;
        }
        case FROM_WEBVIEW.COMPOSE_FILE_CREATE: {
          const target = resolveComposeTarget(payload.directory, payload.fileName);
          if (fs.existsSync(target)) {
            throw new Error(`Arquivo ja existe: ${target}`);
          }
          fs.mkdirSync(path.dirname(target), { recursive: true });
          const serviceName = (payload.serviceName || 'app').trim();
          const includeService = Boolean(payload.includeSampleService);
          const includeNetwork = Boolean(payload.includeNetwork);
          const includeVolume = Boolean(payload.includeVolume);
          const networkName = (payload.networkName || 'app-net').trim();
          const volumeName = (payload.volumeName || 'app-data').trim();
          const serviceSource = payload.serviceSource === 'build' ? 'build' : 'image';
          const ports = Array.isArray(payload.ports)
            ? payload.ports.map((port: unknown) => String(port).trim()).filter(Boolean)
            : (() => {
              const containerPort = String(payload.containerPort || '').trim();
              const hostPort = String(payload.hostPort || '').trim();
              return hostPort && containerPort ? [`${hostPort}:${containerPort}`] : [];
            })();
          const extraVolumes = parseListLines(payload.volumesText);
          const allServiceVolumes = [
            ...extraVolumes,
            ...(includeVolume ? [`${volumeName}:/data`] : []),
          ];
          const environment = parseKeyValueLines(payload.environmentText);
          const dependsOn = parseDependsOn(payload.dependsText);
          const healthcheck = payload.healthcheck ? {
            test: ['CMD-SHELL', String(payload.healthcheck.test || '').trim()],
            ...(String(payload.healthcheck.interval || '').trim() ? { interval: String(payload.healthcheck.interval).trim() } : {}),
            ...(String(payload.healthcheck.timeout || '').trim() ? { timeout: String(payload.healthcheck.timeout).trim() } : {}),
            ...(String(payload.healthcheck.retries || '').trim() ? { retries: Number(payload.healthcheck.retries) } : {}),
            ...(String(payload.healthcheck.startPeriod || '').trim() ? { start_period: String(payload.healthcheck.startPeriod).trim() } : {}),
          } : undefined;
          const serviceDefinition: Record<string, unknown> = includeService ? {
            ...(serviceSource === 'build'
              ? {
                build: {
                  context: String(payload.buildContext || '.').trim() || '.',
                  dockerfile: String(payload.buildDockerfile || 'Dockerfile').trim() || 'Dockerfile',
                },
                ...(String(payload.image || '').trim() ? { image: String(payload.image).trim() } : {}),
              }
              : { image: String(payload.image || 'nginx:alpine').trim() || 'nginx:alpine' }),
            ...(String(payload.containerName || '').trim() ? { container_name: String(payload.containerName).trim() } : {}),
            ...(ports.length > 0 ? { ports } : {}),
            ...(environment ? { environment } : {}),
            ...(allServiceVolumes.length > 0 ? { volumes: allServiceVolumes } : {}),
            ...(includeNetwork ? { networks: [networkName] } : {}),
            ...(dependsOn ? { depends_on: dependsOn } : {}),
            ...(String(payload.commandText || '').trim() ? { command: String(payload.commandText).trim() } : {}),
            ...(String(payload.restartPolicy || '').trim() ? { restart: String(payload.restartPolicy).trim() } : {}),
            ...(healthcheck ? { healthcheck } : {}),
          } : {};
          const topLevelVolumeNames = Array.from(new Set([
            ...extraVolumes.map(namedVolumeFromMount).filter((name): name is string => Boolean(name)),
            ...(includeVolume ? [volumeName] : []),
          ]));
          const document: ReturnType<typeof yamlService.parse> = {
            services: includeService ? {
              [serviceName]: serviceDefinition,
            } : {},
            ...(includeNetwork ? { networks: { [networkName]: { driver: 'bridge' } } } : {}),
            ...(topLevelVolumeNames.length ? { volumes: Object.fromEntries(topLevelVolumeNames.map((name) => [name, {}])) } : {}),
          };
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
          if (Array.isArray(payload?.services) && payload.services.length > 0) {
            await dockerService.composeRemove(file, payload.services);
          } else {
            await dockerService.composeDown(file, payload);
          }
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
          const { name, changes, definitionYaml } = payload;
          if (name && (changes || definitionYaml)) {
            assertServiceStopped(name);
            const { document } = readComposeDocument(file);
            const updated = definitionYaml
              ? {
                ...document,
                services: {
                  ...document.services,
                  [name]: parseServiceDefinitionYaml(name, definitionYaml),
                },
              }
              : yamlService.updateService(document, name, changes);
            writeComposeDocument(file, updated);
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_REMOVE: {
          if (!file) { break; }
          const { name } = payload;
          if (name) {
            assertServiceStopped(name);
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
            assertNoActiveServices();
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
        webviewProvider.postMessage({ command: TO_WEBVIEW.COMPOSE_FILES_UPDATE, payload: getComposeFilesForWebview() });
        await sendSettingsUpdate();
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
