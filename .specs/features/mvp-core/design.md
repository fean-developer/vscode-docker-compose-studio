# MVP Core — Design

**Spec**: `.specs/features/mvp-core/spec.md`
**Status**: Draft

---

## Architecture Overview

A extensão segue o padrão VS Code Extension com Webview, dividida em 3 camadas:

```mermaid
graph TD
    subgraph "VS Code Extension Host"
        EXT[Extension Entry Point]
        CMD[Command Registry]
        DKR[Docker Service]
        YML[YAML Service]
        STS[Status Provider]
        LOG[Log Provider]
        TREE[TreeView Provider]
    end

    subgraph "Webview (React)"
        WV[Webview Panel]
        OV[Overview Tab]
        BLD[Builder Tab]
        LGV[Logs Tab]
        SRV[Services Tab]
    end

    subgraph "External"
        CLI[Docker CLI]
        FS[File System]
        DOCK[Docker Daemon]
    end

    EXT --> CMD
    EXT --> TREE
    EXT --> WV

    CMD --> DKR
    CMD --> YML
    
    DKR --> CLI
    CLI --> DOCK
    
    YML --> FS
    
    WV <-->|postMessage| EXT
    
    STS --> DKR
    LOG --> DKR
    
    TREE --> STS
    TREE --> YML
```

---

## Communication Architecture

```mermaid
sequenceDiagram
    participant WV as Webview (React)
    participant EH as Extension Host
    participant DC as Docker CLI

    WV->>EH: postMessage({command: 'stack:up'})
    EH->>DC: spawn('docker compose up -d')
    DC-->>EH: stdout/stderr stream
    EH-->>WV: postMessage({type: 'status:update', data})
    
    Note over EH: Polling loop (every 2s)
    EH->>DC: spawn('docker compose ps --format json')
    DC-->>EH: JSON container status
    EH-->>WV: postMessage({type: 'containers:update', data})
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
|-----------|----------|------------|
| VS Code Extension API | `vscode` module | TreeView, commands, webview panels |
| VS Code Language Features | `vscode.languages` | CompletionProvider, DiagnosticCollection |
| child_process | Node.js built-in | Spawn Docker CLI commands |
| yaml library | npm `yaml` | Parse/stringify compose YAML |

### Integration Points

| System | Integration Method |
|--------|-------------------|
| Docker CLI | child_process.spawn com streaming stdout/stderr |
| File System | vscode.workspace.fs + fs/promises para watch |
| VS Code UI | TreeView API para sidebar, Webview API para panels |
| YAML files | FileSystemWatcher + yaml parser |

---

## Components

### DockerService

- **Purpose**: Abstrai toda comunicação com Docker CLI
- **Location**: `src/docker/dockerService.ts`
- **Interfaces**:
  - `composeUp(file: string, options?: ComposeOptions): Promise<CommandResult>`
  - `composeStop(file: string, services?: string[]): Promise<CommandResult>`
  - `composeDown(file: string, options?: DownOptions): Promise<CommandResult>`
  - `composeRestart(file: string, services?: string[]): Promise<CommandResult>`
  - `composeBuild(file: string, services?: string[]): Promise<CommandResult>`
  - `composePs(file: string): Promise<ContainerInfo[]>`
  - `composeLogs(file: string, service: string): ChildProcess` (streaming)
  - `composeScale(file: string, service: string, replicas: number): Promise<CommandResult>`
- **Dependencies**: Node.js child_process, VS Code configuration
- **Reuses**: N/A (new project)

### YamlService

- **Purpose**: Parse, validate e manipula compose YAML
- **Location**: `src/yaml/yamlService.ts`
- **Interfaces**:
  - `parse(content: string): ComposeDocument`
  - `stringify(doc: ComposeDocument): string`
  - `validate(doc: ComposeDocument): ValidationError[]`
  - `addService(doc: ComposeDocument, service: ServiceDefinition): ComposeDocument`
  - `removeService(doc: ComposeDocument, name: string): ComposeDocument`
  - `updateService(doc: ComposeDocument, name: string, changes: Partial<ServiceDefinition>): ComposeDocument`
  - `getCompletionItems(position: YamlPosition): CompletionItem[]`
- **Dependencies**: yaml npm package
- **Reuses**: N/A

### StatusProvider

- **Purpose**: Monitora e publica status dos containers em tempo real
- **Location**: `src/providers/statusProvider.ts`
- **Interfaces**:
  - `startPolling(file: string): void`
  - `stopPolling(): void`
  - `getContainers(): ContainerInfo[]`
  - `onStatusChange: Event<ContainerInfo[]>`
- **Dependencies**: DockerService, VS Code EventEmitter
- **Reuses**: N/A

### LogProvider

- **Purpose**: Gerencia streaming de logs por serviço
- **Location**: `src/providers/logProvider.ts`
- **Interfaces**:
  - `startStreaming(file: string, service: string): void`
  - `stopStreaming(service: string): void`
  - `onLogLine: Event<LogEntry>`
  - `getHistory(service: string): LogEntry[]`
- **Dependencies**: DockerService
- **Reuses**: N/A

### ComposeTreeProvider

- **Purpose**: Renderiza a sidebar TreeView com projetos e containers
- **Location**: `src/providers/composeTreeProvider.ts`
- **Interfaces**:
  - `getTreeItem(element: ComposeTreeItem): TreeItem`
  - `getChildren(element?: ComposeTreeItem): ComposeTreeItem[]`
  - `refresh(): void`
- **Dependencies**: StatusProvider, YamlService, vscode.TreeDataProvider
- **Reuses**: N/A

### WebviewProvider

- **Purpose**: Gerencia o painel Webview com React
- **Location**: `src/webview/webviewProvider.ts`
- **Interfaces**:
  - `createPanel(): WebviewPanel`
  - `postMessage(message: WebviewMessage): void`
  - `onMessage: Event<WebviewMessage>`
- **Dependencies**: VS Code Webview API
- **Reuses**: N/A

### CompletionProvider

- **Purpose**: Fornece autocomplete para compose YAML
- **Location**: `src/yaml/completionProvider.ts`
- **Interfaces**:
  - `provideCompletionItems(document, position): CompletionItem[]`
- **Dependencies**: YamlService, vscode.CompletionItemProvider
- **Reuses**: N/A

### DiagnosticProvider

- **Purpose**: Validação em tempo real do YAML com error highlighting
- **Location**: `src/yaml/diagnosticProvider.ts`
- **Interfaces**:
  - `updateDiagnostics(document: TextDocument): void`
- **Dependencies**: YamlService, vscode.DiagnosticCollection
- **Reuses**: N/A

---

## Data Models

### ComposeDocument

```typescript
interface ComposeDocument {
  version?: string;
  services: Record<string, ServiceDefinition>;
  networks?: Record<string, NetworkDefinition>;
  volumes?: Record<string, VolumeDefinition>;
}
```

### ServiceDefinition

```typescript
interface ServiceDefinition {
  image?: string;
  build?: string | BuildConfig;
  ports?: string[];
  volumes?: string[];
  environment?: Record<string, string> | string[];
  depends_on?: string[] | Record<string, DependsOnConfig>;
  networks?: string[];
  command?: string | string[];
  restart?: string;
  healthcheck?: HealthcheckConfig;
  [key: string]: unknown; // Extensible for unknown keys
}
```

### ContainerInfo

```typescript
interface ContainerInfo {
  id: string;
  name: string;
  service: string;
  status: 'running' | 'stopped' | 'unhealthy' | 'restarting' | 'exited';
  ports: PortMapping[];
  image: string;
  uptime: string;
  health?: string;
  exitCode?: number;
}
```

### CommandResult

```typescript
interface CommandResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
}
```

### LogEntry

```typescript
interface LogEntry {
  service: string;
  timestamp: string;
  message: string;
  level: 'info' | 'warn' | 'error' | 'debug';
}
```

### WebviewMessage

```typescript
interface WebviewMessage {
  command: string;
  payload?: unknown;
  requestId?: string; // Para request/response pattern
}
```

### ValidationError

```typescript
interface ValidationError {
  message: string;
  range: { start: Position; end: Position };
  severity: 'error' | 'warning' | 'info';
  code?: string;
}
```

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
|----------------|----------|-------------|
| Docker não instalado | Detect on activation, show install guide | Notification com link para install |
| Docker daemon offline | Detect on first command, retry with guidance | Notification "Start Docker" com botão |
| Compose file inválido | YamlService.validate(), disable stack controls | Inline errors + disabled buttons |
| Command timeout (30s) | Kill process, show timeout error | Notification com opção de retry |
| Permission denied | Surface error clearly | Notification com guidance (sudo/group) |
| Network conflict | Surface Docker error | Notification com stderr message |
| Webview crash | Auto-recover panel state | Seamless re-render |
| Container crash loop | Show restart count + exit code | Warning icon com detalhes |

---

## Tech Decisions (only non-obvious ones)

| Decision | Rationale |
|----------|-----------|
| Docker CLI over API | API requer socket access (problemas em Windows/macOS); CLI é universal e já instalado |
| Polling (2s) over events | Docker events API é unreliable para compose; polling `docker compose ps` é robusto |
| Webview + TreeView (hybrid) | TreeView para sidebar (lightweight); Webview para panels complexos (builder, logs) |
| Zustand over Redux | Menos boilerplate, bundle menor, ideal para Webview com estado limitado |
| `yaml` npm over js-yaml | Preserva comments e formatting, melhor para roundtrip editing |
| Message-based communication | VS Code pattern padrão para Extension ↔ Webview; type-safe com interfaces |

---

## Project Structure

```
docker-compose-studio/
├── src/                          # Extension Host (TypeScript)
│   ├── extension.ts              # Entry point, activation
│   ├── commands/                 # VS Code command handlers
│   │   ├── stackCommands.ts      # up/stop/down/restart/build
│   │   └── editorCommands.ts     # open builder, open logs
│   ├── docker/                   # Docker integration
│   │   ├── dockerService.ts      # CLI wrapper
│   │   └── types.ts              # Docker-related types
│   ├── yaml/                     # YAML processing
│   │   ├── yamlService.ts        # Parse/validate/manipulate
│   │   ├── completionProvider.ts # Autocomplete
│   │   ├── diagnosticProvider.ts # Validation/linting
│   │   └── schema.ts            # Compose schema definition
│   ├── providers/                # VS Code providers
│   │   ├── composeTreeProvider.ts
│   │   ├── statusProvider.ts
│   │   └── logProvider.ts
│   ├── webview/                  # Webview management
│   │   ├── webviewProvider.ts
│   │   └── messages.ts          # Message type definitions
│   └── utils/                    # Shared utilities
│       ├── config.ts             # Extension configuration
│       └── fileUtils.ts          # Compose file detection
├── webview-ui/                   # React Webview App
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── components/           # Reusable components
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── LogViewer.tsx
│   │   │   ├── ServiceForm.tsx
│   │   │   └── ContainerList.tsx
│   │   ├── pages/               # Tab pages
│   │   │   ├── Overview.tsx
│   │   │   ├── Builder.tsx
│   │   │   ├── Logs.tsx
│   │   │   └── Services.tsx
│   │   ├── hooks/               # Custom hooks
│   │   │   ├── useVsCode.ts     # postMessage abstraction
│   │   │   └── useContainers.ts
│   │   ├── stores/              # Zustand stores
│   │   │   ├── containerStore.ts
│   │   │   └── composeStore.ts
│   │   └── types/               # Shared types
│   │       └── index.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
├── package.json                  # Extension manifest
├── tsconfig.json
├── .vscodeignore
├── esbuild.js                    # Extension bundler
├── README.md
└── CHANGELOG.md
```
