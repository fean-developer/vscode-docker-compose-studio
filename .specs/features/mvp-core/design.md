# Docker Composer Studio - Design

**Spec**: `.specs/features/mvp-core/spec.md`
**Status**: Implemented (v0.2.0)

---

## Architecture Overview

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
        CFG[Config Manager]
    end

    subgraph "Webview (React + Zustand)"
        WV[Webview Panel]
        DASH[Dashboard Page]
        CONT[Containers Page]
        IMGS[Images Page]
        NETS[Networks Page]
        VOLS[Volumes Page]
        COMP[Compose Page]
        SET[Settings Page]
        SB[Sidebar Navigation]
    end

    subgraph "Docker CLI"
        D_SYS[docker system info]
        D_PS[docker ps -a]
        D_IMG[docker images]
        D_NET[docker network ls]
        D_VOL[docker volume ls]
        D_COMP[docker compose up/stop/down/...]
    end

    EXT --> CMD
    EXT --> TREE
    EXT --> WV
    EXT --> CFG

    DKR --> D_SYS
    DKR --> D_PS
    DKR --> D_IMG
    DKR --> D_NET
    DKR --> D_VOL
    DKR --> D_COMP

    WV <-->|postMessage| EXT
    WV --> SB
    SB --> DASH
    SB --> CONT
    SB --> IMGS
    SB --> NETS
    SB --> VOLS
    SB --> COMP
    SB --> SET
```

---

## UI Layout

```
┌──────────────────────────────────────────────┐
│ DOCKER COMPOSER STUDIO   │  Main Content     │
│                           │                   │
│  Dashboard               │  [Active Page]     │
│  Containers              │                    │
│  Imagens                 │                    │
│  Redes                   │                    │
│  Volumes                 │                    │
│                           │                    │
│  COMPOSE MANAGER          │                    │
│  Compose                 │                    │
│                           │                    │
│  Configurações           │                    │
│                           │                    │
│  v0.2.0                  │                    │
└──────────────────────────────────────────────┘
```

## Color System

| Token | Hex | Usage |
|-------|-----|-------|
| panel-bg | #0d1117 | Background |
| panel-card | #161b22 | Cards |
| panel-border | #30363d | Borders |
| accent-cyan | #00e5ff | Primary accent, active states |
| accent-green | #00e676 | Running, success |
| accent-purple | #b388ff | Networks, sections |
| accent-orange | #ff9100 | Warnings, containers |
| accent-red | #ff5252 | Errors, destructive actions |
| accent-blue | #448aff | Info, restarting |
| text-primary | #e6edf3 | Main text |
| text-secondary | #8b949e | Secondary text |
| text-muted | #484f58 | Muted text |

## Message Protocol

### FROM_WEBVIEW (30+ commands)
- `dashboard:get` — Request full dashboard data
- `containers:list` / `container:start/stop/restart/remove`
- `images:list` / `image:pull/remove`
- `networks:list` / `network:remove`
- `volumes:list` / `volume:remove`
- `compose:files:list` / `compose:file:select`
- `stack:start/stop/down/restart/build/scale`
- `logs:start/stop`
- `service:add/update/remove`
- `compose:get` / `status:get`

### TO_WEBVIEW
- `dashboard:update` / `system:info:update`
- `all:containers:update` / `images:update` / `networks:update` / `volumes:update`
- `containers:update` / `compose:update`
- `log:line` / `log:history`
- `operation:start/end` / `error`
- `compose:files:update`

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
