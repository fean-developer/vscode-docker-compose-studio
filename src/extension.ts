import * as vscode from 'vscode';
import { DockerService } from './docker/dockerService';
import { YamlService } from './yaml/yamlService';
import { ComposeCompletionProvider } from './yaml/completionProvider';
import { DiagnosticProvider } from './yaml/diagnosticProvider';
import { StatusProvider } from './providers/statusProvider';
import { LogProvider } from './providers/logProvider';
import { ComposeTreeProvider } from './providers/composeTreeProvider';
import { ComposeFileDetector } from './utils/fileUtils';
import { StackCommands } from './commands/stackCommands';

const COMPOSE_FILE_SELECTOR: vscode.DocumentSelector = [
  { language: 'yaml', pattern: '**/compose.{yaml,yml}' },
  { language: 'yaml', pattern: '**/docker-compose.{yaml,yml}' },
  { language: 'dockercompose', pattern: '**/*' },
];

export async function activate(context: vscode.ExtensionContext) {
  // Core services
  const dockerService = new DockerService();
  const yamlService = new YamlService();
  const fileDetector = new ComposeFileDetector();
  const statusProvider = new StatusProvider(dockerService);
  const logProvider = new LogProvider(dockerService);

  // Scan for compose files
  await fileDetector.scan();
  fileDetector.startWatching();

  // Start polling if files found
  const files = fileDetector.getFiles();
  if (files.length > 0) {
    statusProvider.startPolling(files[0]);
  }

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

  // Open panel command (placeholder until WebviewProvider is implemented)
  const openPanelCmd = vscode.commands.registerCommand('dockerComposeStudio.openPanel', () => {
    vscode.window.showInformationMessage('Docker Compose Studio panel coming soon!');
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
    openPanelCmd,
  );
}

export function deactivate() {
  // All cleanup handled via disposables
}
