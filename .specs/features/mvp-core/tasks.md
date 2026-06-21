# MVP Core — Tasks

**Design**: `.specs/features/mvp-core/design.md`
**Status**: Draft

---

## Execution Plan

### Phase 1: Foundation (Sequential)

Setup do projeto, configuração de build, e estrutura base da extensão.

```
T1 → T2 → T3 → T4
```

### Phase 2: Docker Integration (Sequential)

Camada de integração com Docker CLI — base para todas as features.

```
T4 → T5 → T6
```

### Phase 3: Extension Features (Parallel OK)

Features da extensão que dependem da base mas são independentes entre si.

```
      ┌→ T7  (TreeView + Status) ─┐
T6 ───┼→ T8  (YAML Service)       ┼──→ T13
      ├→ T9  (Completion)         │
      ├→ T10 (Diagnostics)        │
      └→ T11 (Log Provider)  ─────┘
```

### Phase 4: Webview (Sequential then Parallel)

React app + comunicação + pages.

```
T13 → T14 → T15

         ┌→ T16 (Overview Page)    ─┐
T15 ─────┼→ T17 (Services Page)     ┼──→ T20
         ├→ T18 (Logs Page)         │
         └→ T19 (Builder Page)  ────┘
```

### Phase 5: Integration & Polish (Sequential)

Conectar tudo e polir.

```
T20 → T21 → T22
```

---

## Task Breakdown

### T1: Scaffold Extension Project

**What**: Criar estrutura do projeto com package.json, tsconfig, esbuild config, e extension manifest
**Where**: `/` (root do projeto)
**Depends on**: None
**Reuses**: N/A
**Requirement**: DCS-01

**Done when**:

- [ ] `package.json` com extensão VS Code configurada (activationEvents, contributes)
- [ ] `tsconfig.json` configurado para ES2022 + Node
- [ ] `esbuild.js` para bundle da extensão
- [ ] `.vscodeignore` configurado
- [ ] `npm install` executa sem erros
- [ ] Comandos registrados: `compose.start`, `compose.stop`, `compose.down`, `compose.restart`, `compose.build`, `compose.openPanel`

**Tests**: none (scaffold)
**Gate**: build

---

### T2: Create Extension Entry Point

**What**: Criar `src/extension.ts` com activation/deactivation e registro de comandos
**Where**: `src/extension.ts`
**Depends on**: T1
**Reuses**: N/A
**Requirement**: DCS-01

**Done when**:

- [ ] `activate()` registra todos os comandos
- [ ] `deactivate()` faz cleanup de recursos
- [ ] Extensão ativa quando workspace contém compose file
- [ ] `activationEvents` usa `workspaceContains:**/compose.{yaml,yml}` e `workspaceContains:**/docker-compose.{yaml,yml}`
- [ ] Compila sem erros TypeScript

**Tests**: none (integration point)
**Gate**: build

---

### T3: Scaffold Webview React App

**What**: Criar projeto React no `webview-ui/` com Vite, Tailwind, Zustand
**Where**: `webview-ui/`
**Depends on**: T1
**Reuses**: N/A
**Requirement**: DCS-07

**Done when**:

- [ ] React app com Vite configurado
- [ ] Tailwind CSS integrado com VS Code CSS variables
- [ ] Zustand instalado e store básico criado
- [ ] `npm run build` gera bundle para webview
- [ ] Types compartilhados em `webview-ui/src/types/`
- [ ] `useVsCode` hook criado para postMessage

**Tests**: none (scaffold)
**Gate**: build

---

### T4: Create Shared Types

**What**: Definir interfaces TypeScript compartilhadas entre extension host e webview
**Where**: `src/types.ts` + `webview-ui/src/types/index.ts`
**Depends on**: T2, T3
**Reuses**: Data models do design.md
**Requirement**: DCS-01

**Done when**:

- [ ] `ComposeDocument`, `ServiceDefinition`, `ContainerInfo`, `CommandResult`, `LogEntry`, `WebviewMessage`, `ValidationError` definidos
- [ ] Types exportados e importáveis de ambos os lados
- [ ] Sem duplicação — single source of truth (copiar ou symlink)
- [ ] Compila sem erros

**Tests**: none (types only)
**Gate**: build

---

### T5: Implement DockerService

**What**: Criar wrapper para Docker CLI com todos os comandos compose
**Where**: `src/docker/dockerService.ts`
**Depends on**: T4
**Reuses**: N/A
**Requirement**: DCS-02

**Done when**:

- [ ] `composeUp()` executa `docker compose up -d` com streaming
- [ ] `composeStop()` executa `docker compose stop`
- [ ] `composeDown()` executa `docker compose down`
- [ ] `composeRestart()` executa `docker compose restart`
- [ ] `composeBuild()` executa `docker compose up --build -d`
- [ ] `composePs()` retorna `ContainerInfo[]` parseado do JSON output
- [ ] `composeLogs()` retorna ChildProcess para streaming
- [ ] `composeScale()` executa `docker compose up -d --scale service=N`
- [ ] Error handling para: Docker não instalado, daemon offline, timeout (30s)
- [ ] Suporte a custom compose command via settings
- [ ] Unit tests para parsing de output

**Tests**: unit
**Gate**: quick

---

### T6: Implement Compose File Detection

**What**: Detectar compose files no workspace e watch por mudanças
**Where**: `src/utils/fileUtils.ts`
**Depends on**: T4
**Reuses**: vscode.workspace API
**Requirement**: DCS-01, DCS-08

**Done when**:

- [ ] Detecta `compose.yaml`, `compose.yml`, `docker-compose.yaml`, `docker-compose.yml`
- [ ] FileSystemWatcher para novos/removidos compose files
- [ ] Retorna lista de compose files com path absoluto
- [ ] Evento quando lista muda
- [ ] Unit tests

**Tests**: unit
**Gate**: quick

---

### T7: Implement StatusProvider + TreeView [P]

**What**: Provider que monitora containers via polling e TreeView para sidebar
**Where**: `src/providers/statusProvider.ts` + `src/providers/composeTreeProvider.ts`
**Depends on**: T5, T6
**Reuses**: DockerService.composePs()
**Requirement**: DCS-03

**Done when**:

- [ ] Polling a cada 2s com `docker compose ps --format json`
- [ ] Emite evento `onStatusChange` quando status muda
- [ ] TreeView mostra: Compose File → Services → Container status
- [ ] Icons corretos: running (green), stopped (gray), unhealthy (yellow), error (red)
- [ ] Hover tooltip com ports, image, uptime
- [ ] Context menu nos tree items (start/stop/restart/logs)
- [ ] Refresh manual via botão
- [ ] Unit tests para StatusProvider

**Tests**: unit
**Gate**: quick

---

### T8: Implement YamlService [P]

**What**: Serviço para parse, validate e manipulate compose YAML
**Where**: `src/yaml/yamlService.ts` + `src/yaml/schema.ts`
**Depends on**: T4
**Reuses**: npm `yaml` package
**Requirement**: DCS-05, DCS-06

**Done when**:

- [ ] `parse()` converte YAML string → ComposeDocument preservando comments
- [ ] `stringify()` converte ComposeDocument → YAML string preservando formatting
- [ ] `validate()` retorna erros semânticos (ports inválidos, keys desconhecidas, services vazios)
- [ ] `addService()` adiciona service ao document
- [ ] `removeService()` remove service do document
- [ ] `updateService()` atualiza fields de um service
- [ ] Schema definido com keys válidas para cada nível do compose
- [ ] Unit tests para todas as operações

**Tests**: unit
**Gate**: quick

---

### T9: Implement CompletionProvider [P]

**What**: Autocomplete para compose YAML no editor
**Where**: `src/yaml/completionProvider.ts`
**Depends on**: T8
**Reuses**: YamlService, vscode.languages.registerCompletionItemProvider
**Requirement**: DCS-05

**Done when**:

- [ ] Autocomplete top-level keys: services, networks, volumes, version
- [ ] Autocomplete service keys: image, build, ports, volumes, environment, depends_on, etc.
- [ ] Autocomplete para valores comuns (restart policies, network modes)
- [ ] Documentação inline nos items de completion
- [ ] Registrado para `dockercompose` language ID e `yaml` com compose file pattern
- [ ] Unit tests

**Tests**: unit
**Gate**: quick

---

### T10: Implement DiagnosticProvider [P]

**What**: Validação em tempo real com error highlighting no editor
**Where**: `src/yaml/diagnosticProvider.ts`
**Depends on**: T8
**Reuses**: YamlService.validate(), vscode.languages.createDiagnosticCollection
**Requirement**: DCS-05

**Done when**:

- [ ] Diagnostics atualizam on document change (debounced 300ms)
- [ ] Erros de sintaxe YAML marcados como Error
- [ ] Erros semânticos (port format, unknown keys) marcados como Warning
- [ ] Range correto para cada diagnostic (line + column)
- [ ] Clear diagnostics quando file é fechado
- [ ] Unit tests para mapping de ValidationError → Diagnostic

**Tests**: unit
**Gate**: quick

---

### T11: Implement LogProvider [P]

**What**: Provider para streaming de logs por serviço
**Where**: `src/providers/logProvider.ts`
**Depends on**: T5
**Reuses**: DockerService.composeLogs()
**Requirement**: DCS-04

**Done when**:

- [ ] `startStreaming()` inicia `docker compose logs -f --tail=100 [service]`
- [ ] `stopStreaming()` mata o processo
- [ ] Parseia cada linha em `LogEntry` (timestamp, level, message)
- [ ] Detecta nível: ERROR/WARN/INFO/DEBUG por regex
- [ ] Buffer de histórico (últimas 5000 linhas por serviço)
- [ ] Emite `onLogLine` event para cada nova linha
- [ ] Cleanup de todos os streams no deactivate
- [ ] Unit tests

**Tests**: unit
**Gate**: quick

---

### T12: Implement Stack Commands

**What**: Command handlers que conectam botões/commands ao DockerService
**Where**: `src/commands/stackCommands.ts`
**Depends on**: T5, T7
**Reuses**: DockerService, StatusProvider
**Requirement**: DCS-02

**Done when**:

- [ ] `compose.start` → composeUp + progress notification
- [ ] `compose.stop` → composeStop + status update
- [ ] `compose.down` → composeDown + clear tree
- [ ] `compose.restart` → composeRestart (selected service ou all)
- [ ] `compose.build` → composeBuild + progress
- [ ] Error handling: mostra notification com stderr
- [ ] Disable commands quando operação em andamento (mutex)
- [ ] Status bar item mostrando operação atual

**Tests**: unit
**Gate**: quick

---

### T13: Implement WebviewProvider

**What**: Provider que cria e gerencia o painel Webview com React
**Where**: `src/webview/webviewProvider.ts` + `src/webview/messages.ts`
**Depends on**: T3, T7, T8, T11
**Reuses**: VS Code Webview API
**Requirement**: DCS-07

**Done when**:

- [ ] `createPanel()` cria WebviewPanel com React app bundled
- [ ] CSP (Content Security Policy) configurado corretamente
- [ ] `postMessage()` envia dados para webview
- [ ] `onMessage` recebe comandos da webview
- [ ] Message router que despacha para services corretos
- [ ] State persistence (webview retém estado ao esconder/mostrar)
- [ ] Dispose cleanup

**Tests**: unit
**Gate**: quick

---

### T14: Implement Webview Communication Layer

**What**: Hooks e stores React que se comunicam com Extension Host
**Where**: `webview-ui/src/hooks/useVsCode.ts` + `webview-ui/src/stores/`
**Depends on**: T13
**Reuses**: useVsCode hook base do T3
**Requirement**: DCS-07

**Done when**:

- [ ] `useVsCode()` hook com `postMessage` e `onMessage` listener
- [ ] `containerStore` (Zustand) com estado de containers + ações
- [ ] `composeStore` (Zustand) com estado do compose document + ações
- [ ] Request/response pattern com requestId para operações async
- [ ] Type-safe message handling

**Tests**: unit
**Gate**: quick

---

### T15: Implement App Shell with Tabs

**What**: Componente App principal com navegação por tabs
**Where**: `webview-ui/src/App.tsx`
**Depends on**: T14
**Reuses**: Tailwind, VS Code design tokens
**Requirement**: DCS-07

**Done when**:

- [ ] Tab navigation: Overview, Services, Logs, Builder
- [ ] Active tab highlighting
- [ ] Tab content renders without losing state (keep-alive)
- [ ] Responsive ao VS Code theme (dark/light/high-contrast)
- [ ] Loading state enquanto dados não chegam

**Tests**: unit
**Gate**: quick

---

### T16: Implement Overview Page [P]

**What**: Página inicial com resumo da stack (status, quick actions)
**Where**: `webview-ui/src/pages/Overview.tsx` + components
**Depends on**: T15
**Reuses**: containerStore, composeStore
**Requirement**: DCS-02, DCS-03

**Done when**:

- [ ] Mostra compose file ativo
- [ ] Lista services com status badges (running/stopped/unhealthy)
- [ ] Botões de ação rápida: Start All, Stop All, Down, Build
- [ ] Contagem de containers: X running, Y stopped
- [ ] Loading/error states

**Tests**: unit
**Gate**: quick

---

### T17: Implement Services Page [P]

**What**: Página detalhada de serviços com informações e ações por serviço
**Where**: `webview-ui/src/pages/Services.tsx` + components
**Depends on**: T15
**Reuses**: containerStore
**Requirement**: DCS-03

**Done when**:

- [ ] Lista expandível de serviços
- [ ] Detalhes por serviço: image, ports, volumes, env vars, status
- [ ] Ações por serviço: start, stop, restart, view logs, scale
- [ ] Status badge com cores corretas
- [ ] Responsivo e scrollable

**Tests**: unit
**Gate**: quick

---

### T18: Implement Logs Page [P]

**What**: Página de logs com streaming, filtro e busca
**Where**: `webview-ui/src/pages/Logs.tsx` + `webview-ui/src/components/LogViewer.tsx`
**Depends on**: T15
**Reuses**: LogProvider via messages
**Requirement**: DCS-04

**Done when**:

- [ ] Selector de serviço para ver logs
- [ ] Log viewer com auto-scroll
- [ ] Colorização por nível (error=red, warn=yellow, info=default)
- [ ] Campo de busca/filtro em tempo real
- [ ] Botão "Clear" para limpar view
- [ ] Botão "Scroll to bottom" quando não está no final
- [ ] Performance OK com 5000+ linhas (virtualização)

**Tests**: unit
**Gate**: quick

---

### T19: Implement Builder Page [P]

**What**: Visual builder com formulário para criar/editar serviços
**Where**: `webview-ui/src/pages/Builder.tsx` + `webview-ui/src/components/ServiceForm.tsx`
**Depends on**: T15
**Reuses**: composeStore, YamlService via messages
**Requirement**: DCS-06

**Done when**:

- [ ] Formulário com campos: name, image, ports[], volumes[], environment{}
- [ ] Adicionar/remover entries dinâmicas (ports, volumes, env vars)
- [ ] Validação inline (nome obrigatório, port format válido)
- [ ] "Save" gera YAML e atualiza compose file
- [ ] Lista de serviços existentes com "Edit" button
- [ ] "Delete" service com confirmação
- [ ] Preview do YAML gerado em tempo real
- [ ] Sync bidirecional: editar YAML atualiza o form

**Tests**: unit
**Gate**: quick

---

### T20: Integration — Connect All Messages

**What**: Conectar todos os message handlers entre Extension Host e Webview
**Where**: `src/webview/webviewProvider.ts` (update message router)
**Depends on**: T16, T17, T18, T19
**Reuses**: Todos os providers e services
**Requirement**: DCS-02, DCS-03, DCS-04, DCS-06

**Done when**:

- [ ] Messages de stack control (start/stop/down/restart/build) funcionam end-to-end
- [ ] Messages de status update chegam na webview em tempo real
- [ ] Messages de logs streamam corretamente
- [ ] Messages de builder (add/edit/remove service) atualizam YAML
- [ ] YAML changes atualizam webview (file watcher → message)
- [ ] Error messages propagam corretamente para UI

**Tests**: integration
**Gate**: full

---

### T21: Extension Configuration & Settings

**What**: Configurações da extensão via VS Code settings
**Where**: `src/utils/config.ts` + `package.json` (contributes.configuration)
**Depends on**: T20
**Reuses**: vscode.workspace.getConfiguration
**Requirement**: DCS-09

**Done when**:

- [ ] Setting: `dockerComposeStudio.composeCommand` (default: "docker compose")
- [ ] Setting: `dockerComposeStudio.pollingInterval` (default: 2000ms)
- [ ] Setting: `dockerComposeStudio.logBufferSize` (default: 5000)
- [ ] Setting: `dockerComposeStudio.autoDetectFiles` (default: true)
- [ ] Settings refletidas em runtime sem restart
- [ ] Documentação das settings no README

**Tests**: unit
**Gate**: quick

---

### T22: README + Packaging

**What**: Documentação e configuração para publicação no Marketplace
**Where**: `README.md` + `.vscodeignore` + `package.json` metadata
**Depends on**: T21
**Reuses**: N/A
**Requirement**: DCS-01

**Done when**:

- [ ] README com: features, screenshots placeholder, installation, usage, configuration, contributing
- [ ] `package.json` com: publisher, repository, categories, keywords, icon placeholder
- [ ] `.vscodeignore` exclui: webview-ui/src, node_modules, .specs, tests
- [ ] `vsce package` gera .vsix sem erros
- [ ] CHANGELOG.md com versão 0.1.0

**Tests**: none
**Gate**: build

---

## Parallel Execution Map

```
Phase 1 (Sequential - Foundation):
  T1 ──→ T2 ──→ T3 ──→ T4

Phase 2 (Sequential - Docker):
  T4 ──→ T5 ──→ T6

Phase 3 (Parallel - Extension Features):
  T6 complete, then:
    ├── T7  [P] (StatusProvider + TreeView)
    ├── T8  [P] (YamlService)
    ├── T9  [P] (CompletionProvider) — depends T8
    ├── T10 [P] (DiagnosticProvider) — depends T8
    ├── T11 [P] (LogProvider)
    └── T12     (Stack Commands) — depends T5, T7

  Note: T9/T10 depend on T8, so within Phase 3:
    T8 → T9 [P]
    T8 → T10 [P]
    T7, T11 independent

Phase 4 (Webview):
  T13 ──→ T14 ──→ T15, then:
    ├── T16 [P] (Overview)
    ├── T17 [P] (Services)
    ├── T18 [P] (Logs)
    └── T19 [P] (Builder)

Phase 5 (Integration):
  T20 ──→ T21 ──→ T22
```

---

## Task Granularity Check

| Task | Scope | Status |
|------|-------|--------|
| T1: Scaffold Extension | 1 project setup | ✅ Granular |
| T2: Extension Entry Point | 1 file | ✅ Granular |
| T3: Scaffold Webview | 1 project setup | ✅ Granular |
| T4: Shared Types | 1-2 files (types) | ✅ Granular |
| T5: DockerService | 1 service class | ✅ Granular |
| T6: File Detection | 1 utility | ✅ Granular |
| T7: StatusProvider + TreeView | 2 related providers | ⚠️ OK (cohesive pair) |
| T8: YamlService | 1 service + schema | ⚠️ OK (cohesive) |
| T9: CompletionProvider | 1 provider | ✅ Granular |
| T10: DiagnosticProvider | 1 provider | ✅ Granular |
| T11: LogProvider | 1 provider | ✅ Granular |
| T12: Stack Commands | 1 file (related handlers) | ✅ Granular |
| T13: WebviewProvider | 1 provider | ✅ Granular |
| T14: Communication Layer | hooks + stores | ⚠️ OK (cohesive) |
| T15: App Shell | 1 component | ✅ Granular |
| T16: Overview Page | 1 page + components | ✅ Granular |
| T17: Services Page | 1 page + components | ✅ Granular |
| T18: Logs Page | 1 page + component | ✅ Granular |
| T19: Builder Page | 1 page + component | ✅ Granular |
| T20: Integration | 1 router update | ✅ Granular |
| T21: Configuration | 1 config file + manifest | ✅ Granular |
| T22: README + Packaging | docs + config | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (body) | Diagram Shows | Status |
|------|-------------------|---------------|--------|
| T1 | None | Start | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T1 | T1 → T3 (parallel with T2) | ⚠️ Adjusted: T3 after T2 in sequence |
| T4 | T2, T3 | T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T4 | T4 → T6 (after T5 in diagram) | ✅ Match |
| T7 | T5, T6 | T6 → T7 | ✅ Match |
| T8 | T4 | T6 → T8 | ✅ Match (T6 after T4) |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T8 | T8 → T10 | ✅ Match |
| T11 | T5 | T6 → T11 | ✅ Match (T5 before T6) |
| T12 | T5, T7 | After T7 | ✅ Match |
| T13 | T3, T7, T8, T11 | After Phase 3 | ✅ Match |
| T14 | T13 | T13 → T14 | ✅ Match |
| T15 | T14 | T14 → T15 | ✅ Match |
| T16 | T15 | T15 → T16 [P] | ✅ Match |
| T17 | T15 | T15 → T17 [P] | ✅ Match |
| T18 | T15 | T15 → T18 [P] | ✅ Match |
| T19 | T15 | T15 → T19 [P] | ✅ Match |
| T20 | T16, T17, T18, T19 | Phase 4 → T20 | ✅ Match |
| T21 | T20 | T20 → T21 | ✅ Match |
| T22 | T21 | T21 → T22 | ✅ Match |

---

## Estimation Summary

| Phase | Tasks | Effort |
|-------|-------|--------|
| Phase 1: Foundation | T1-T4 | Setup/scaffold |
| Phase 2: Docker | T5-T6 | Core logic |
| Phase 3: Features | T7-T12 | Main features (parallelizable) |
| Phase 4: Webview | T13-T19 | UI (parallelizable) |
| Phase 5: Polish | T20-T22 | Integration + docs |
| **Total** | **22 tasks** | **5 phases** |
