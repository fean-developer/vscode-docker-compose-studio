import * as vscode from 'vscode';
import * as fs from 'fs';
import { DockerService } from './docker/dockerService';
import { YamlService } from './yaml/yamlService';
import { ComposeCompletionProvider } from './yaml/completionProvider';
import { DiagnosticProvider } from './yaml/diagnosticProvider';
import { StatusProvider } from './providers/statusProvider';
import { LogProvider } from './providers/logProvider';
import { ComposeTreeProvider } from './providers/composeTreeProvider';
import { ComposeFileDetector } from './utils/fileUtils';
import { StackCommands } from './commands/stackCommands';
import { WebviewProvider } from './webview/webviewProvider';
import { FROM_WEBVIEW, TO_WEBVIEW } from './webview/messages';
import { getConfig, onConfigChange } from './utils/config';

const COMPOSE_FILE_SELECTOR: vscode.DocumentSelector = [
  { language: 'yaml', pattern: '**/compose.{yaml,yml}' },
  { language: 'yaml', pattern: '**/docker-compose.{yaml,yml}' },
  { language: 'dockercompose', pattern: '**/*' },
];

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

  // Scan for compose files
  if (config.autoDetectFiles) {
    await fileDetector.scan();
    fileDetector.startWatching();
  }

  // Start polling if files found
  const files = fileDetector.getFiles();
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

  // TreeView
  const treeProvider = new ComposeTreeProvider(fileDetector, statusProvider);
  const treeView = vscode.window.createTreeView('dockerComposeStudio.stacks', {
    treeDataProvider: treeProvider,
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
    return detected.length > 0 ? detected[0] : undefined;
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
        data: { document: doc, activeFile: file },
      });
    } catch {
      // File read error — skip
    }
  }

  webviewProvider.onMessage(async (msg) => {
    const file = getActiveFile();
    if (!file && msg.command !== FROM_WEBVIEW.STATUS_GET && msg.command !== FROM_WEBVIEW.COMPOSE_GET) {
      webviewProvider.postMessage({
        command: TO_WEBVIEW.ERROR,
        data: { message: 'No compose file detected in workspace.' },
      });
      return;
    }

    try {
      switch (msg.command) {
        case FROM_WEBVIEW.STACK_START: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, data: { operation: 'start' } });
          await dockerService.composeUp(file!, msg.data);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, data: { operation: 'start' } });
          break;
        }
        case FROM_WEBVIEW.STACK_STOP: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, data: { operation: 'stop' } });
          await dockerService.composeStop(file!, msg.data?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, data: { operation: 'stop' } });
          break;
        }
        case FROM_WEBVIEW.STACK_DOWN: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, data: { operation: 'down' } });
          await dockerService.composeDown(file!, msg.data);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, data: { operation: 'down' } });
          break;
        }
        case FROM_WEBVIEW.STACK_RESTART: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, data: { operation: 'restart' } });
          await dockerService.composeRestart(file!, msg.data?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, data: { operation: 'restart' } });
          break;
        }
        case FROM_WEBVIEW.STACK_BUILD: {
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_START, data: { operation: 'build' } });
          await dockerService.composeBuild(file!, msg.data?.services);
          webviewProvider.postMessage({ command: TO_WEBVIEW.OPERATION_END, data: { operation: 'build' } });
          break;
        }
        case FROM_WEBVIEW.STACK_SCALE: {
          const { service, replicas } = msg.data ?? {};
          if (service && replicas !== undefined) {
            await dockerService.composeScale(file!, service, replicas);
          }
          break;
        }
        case FROM_WEBVIEW.LOGS_START: {
          const service = msg.data?.service;
          if (service) {
            // Send history first
            const history = logProvider.getHistory(service);
            webviewProvider.postMessage({ command: TO_WEBVIEW.LOG_HISTORY, data: { service, entries: history } });
            logProvider.startStreaming(file!, service);
          }
          break;
        }
        case FROM_WEBVIEW.LOGS_STOP: {
          const service = msg.data?.service;
          if (service) {
            logProvider.stopStreaming(service);
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_ADD: {
          const content = fs.readFileSync(file!, 'utf-8');
          const { name, ...definition } = msg.data ?? {};
          if (name) {
            const updated = yamlService.addService(content, name, definition);
            fs.writeFileSync(file!, updated, 'utf-8');
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_UPDATE: {
          const content = fs.readFileSync(file!, 'utf-8');
          const { name, changes } = msg.data ?? {};
          if (name && changes) {
            const updated = yamlService.updateService(content, name, changes);
            fs.writeFileSync(file!, updated, 'utf-8');
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.SERVICE_REMOVE: {
          const content = fs.readFileSync(file!, 'utf-8');
          const { name } = msg.data ?? {};
          if (name) {
            const updated = yamlService.removeService(content, name);
            fs.writeFileSync(file!, updated, 'utf-8');
            sendComposeUpdate();
          }
          break;
        }
        case FROM_WEBVIEW.COMPOSE_GET: {
          sendComposeUpdate();
          break;
        }
        case FROM_WEBVIEW.STATUS_GET: {
          webviewProvider.postMessage({
            command: TO_WEBVIEW.CONTAINERS_UPDATE,
            data: statusProvider.getContainers(),
          });
          break;
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      webviewProvider.postMessage({ command: TO_WEBVIEW.ERROR, data: { message } });
    }
  });

  // Forward status changes to webview
  statusProvider.onStatusChange((containers) => {
    webviewProvider.postMessage({
      command: TO_WEBVIEW.CONTAINERS_UPDATE,
      data: containers,
    });
  });

  // Forward log lines to webview
  logProvider.onLogLine((entry) => {
    webviewProvider.postMessage({
      command: TO_WEBVIEW.LOG_LINE,
      data: entry,
    });
  });

  // Open panel command
  const openPanelCmd = vscode.commands.registerCommand('dockerComposeStudio.openPanel', () => {
    webviewProvider.createOrShowPanel();
    // Send initial data
    sendComposeUpdate();
    webviewProvider.postMessage({
      command: TO_WEBVIEW.CONTAINERS_UPDATE,
      data: statusProvider.getContainers(),
    });
  });

  // Register disposables
  context.subscriptions.push(
    treeView,
    completionProvider,
    diagnosticProvider,
    statusProvider,
    logProvider,
    fileDetector,
    stackCommands,
    webviewProvider,
    openPanelCmd,
    configWatcher,
  );
}

export function deactivate() {
  // All cleanup handled via disposables
}
