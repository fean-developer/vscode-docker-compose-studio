import * as vscode from 'vscode';
import { isComposeFile } from '../utils/fileUtils';
import { TOP_LEVEL_KEYS, SERVICE_KEYS, RESTART_POLICIES, NETWORK_MODES, COMMON_IMAGES, DEPENDS_ON_CONDITIONS } from './schema';

export class ComposeCompletionProvider implements vscode.CompletionItemProvider {
  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.CompletionItem[] | undefined {
    if (!isComposeFile(document.fileName)) {
      return undefined;
    }

    const line = document.lineAt(position).text;
    const indent = line.search(/\S/);

    // Determine context based on indentation
    if (indent <= 0) {
      return this.topLevelCompletions();
    }

    // Check if we're inside a service definition (indent >= 4)
    const context = this.getContext(document, position);

    if (context === 'service-key') {
      return this.serviceKeyCompletions();
    }

    if (context === 'image-value') {
      return this.imageCompletions();
    }

    if (context === 'restart-value') {
      return this.restartCompletions();
    }

    if (context === 'network-mode-value') {
      return this.networkModeCompletions();
    }

    if (context === 'condition-value') {
      return this.conditionCompletions();
    }

    return undefined;
  }

  private getContext(document: vscode.TextDocument, position: vscode.Position): string {
    const line = document.lineAt(position).text;
    const trimmed = line.trimStart();

    // Check current line for value context
    if (trimmed.startsWith('image:')) {
      return 'image-value';
    }
    if (trimmed.startsWith('restart:')) {
      return 'restart-value';
    }
    if (trimmed.startsWith('network_mode:')) {
      return 'network-mode-value';
    }
    if (trimmed.startsWith('condition:')) {
      return 'condition-value';
    }

    // Walk up to find parent context
    const indent = line.search(/\S/);
    for (let i = position.line - 1; i >= 0; i--) {
      const prevLine = document.lineAt(i).text;
      const prevIndent = prevLine.search(/\S/);
      if (prevIndent < indent && prevIndent >= 0) {
        const prevTrimmed = prevLine.trimStart();
        if (prevTrimmed.startsWith('services:')) {
          return 'service-name';
        }
        // If parent is a service name (under services), we're at service key level
        if (prevIndent >= 2) {
          return 'service-key';
        }
        break;
      }
    }

    // Default: check if we're at service key depth
    if (indent >= 4) {
      return 'service-key';
    }

    return 'unknown';
  }

  private topLevelCompletions(): vscode.CompletionItem[] {
    return TOP_LEVEL_KEYS.map((key) => {
      const item = new vscode.CompletionItem(key, vscode.CompletionItemKind.Property);
      item.insertText = new vscode.SnippetString(`${key}:\n  $0`);
      item.documentation = `Docker Compose top-level key: ${key}`;
      return item;
    });
  }

  private serviceKeyCompletions(): vscode.CompletionItem[] {
    return SERVICE_KEYS.map((key) => {
      const item = new vscode.CompletionItem(key, vscode.CompletionItemKind.Property);
      item.insertText = this.getServiceKeySnippet(key);
      item.documentation = `Service configuration: ${key}`;
      return item;
    });
  }

  private imageCompletions(): vscode.CompletionItem[] {
    return COMMON_IMAGES.map((img) => {
      const item = new vscode.CompletionItem(img, vscode.CompletionItemKind.Value);
      item.detail = 'Docker image';
      return item;
    });
  }

  private restartCompletions(): vscode.CompletionItem[] {
    return RESTART_POLICIES.map((policy) => {
      const item = new vscode.CompletionItem(policy, vscode.CompletionItemKind.EnumMember);
      item.detail = 'Restart policy';
      return item;
    });
  }

  private networkModeCompletions(): vscode.CompletionItem[] {
    return NETWORK_MODES.map((mode) => {
      const item = new vscode.CompletionItem(mode, vscode.CompletionItemKind.EnumMember);
      item.detail = 'Network mode';
      return item;
    });
  }

  private conditionCompletions(): vscode.CompletionItem[] {
    return DEPENDS_ON_CONDITIONS.map((cond) => {
      const item = new vscode.CompletionItem(cond, vscode.CompletionItemKind.EnumMember);
      item.detail = 'depends_on condition';
      return item;
    });
  }

  private getServiceKeySnippet(key: string): vscode.SnippetString {
    switch (key) {
      case 'ports':
        return new vscode.SnippetString('ports:\n      - "${1:8080}:${2:80}"');
      case 'volumes':
        return new vscode.SnippetString('volumes:\n      - "${1:./data}:${2:/app/data}"');
      case 'environment':
        return new vscode.SnippetString('environment:\n      ${1:KEY}: ${2:value}');
      case 'depends_on':
        return new vscode.SnippetString('depends_on:\n      - ${1:service}');
      case 'networks':
        return new vscode.SnippetString('networks:\n      - ${1:default}');
      case 'healthcheck':
        return new vscode.SnippetString(
          'healthcheck:\n      test: ["CMD", "${1:curl}", "-f", "${2:http://localhost}"]' +
          '\n      interval: ${3:30s}\n      timeout: ${4:10s}\n      retries: ${5:3}'
        );
      case 'build':
        return new vscode.SnippetString('build:\n      context: ${1:.}\n      dockerfile: ${2:Dockerfile}');
      default:
        return new vscode.SnippetString(`${key}: $0`);
    }
  }
}
