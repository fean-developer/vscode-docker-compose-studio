import * as vscode from 'vscode';
import { YamlService } from './yamlService';
import { isComposeFile } from '../utils/fileUtils';

const DEBOUNCE_MS = 300;

export class DiagnosticProvider implements vscode.Disposable {
  private readonly diagnosticCollection: vscode.DiagnosticCollection;
  private readonly yamlService: YamlService;
  private debounceTimer: ReturnType<typeof setTimeout> | undefined;
  private disposables: vscode.Disposable[] = [];

  constructor(yamlService: YamlService) {
    this.yamlService = yamlService;
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('dockerComposeStudio');

    // Update on document change
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (isComposeFile(e.document.fileName)) {
          this.debouncedUpdate(e.document);
        }
      })
    );

    // Update on document open
    this.disposables.push(
      vscode.workspace.onDidOpenTextDocument((doc) => {
        if (isComposeFile(doc.fileName)) {
          this.updateDiagnostics(doc);
        }
      })
    );

    // Clear on document close
    this.disposables.push(
      vscode.workspace.onDidCloseTextDocument((doc) => {
        this.diagnosticCollection.delete(doc.uri);
      })
    );

    // Check already open documents
    for (const doc of vscode.workspace.textDocuments) {
      if (isComposeFile(doc.fileName)) {
        this.updateDiagnostics(doc);
      }
    }
  }

  updateDiagnostics(document: vscode.TextDocument) {
    const content = document.getText();
    const errors = this.yamlService.validate(content);

    const diagnostics = errors.map((err) => {
      const range = new vscode.Range(
        new vscode.Position(err.range.start.line, err.range.start.character),
        new vscode.Position(err.range.end.line, err.range.end.character)
      );

      const severity =
        err.severity === 'error'
          ? vscode.DiagnosticSeverity.Error
          : err.severity === 'warning'
            ? vscode.DiagnosticSeverity.Warning
            : vscode.DiagnosticSeverity.Information;

      const diagnostic = new vscode.Diagnostic(range, err.message, severity);
      diagnostic.source = 'Docker Composer Studio';
      if (err.code) {
        diagnostic.code = err.code;
      }
      return diagnostic;
    });

    this.diagnosticCollection.set(document.uri, diagnostics);
  }

  private debouncedUpdate(document: vscode.TextDocument) {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.updateDiagnostics(document);
    }, DEBOUNCE_MS);
  }

  dispose() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.diagnosticCollection.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
