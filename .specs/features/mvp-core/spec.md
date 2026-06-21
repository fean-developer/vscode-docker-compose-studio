# MVP Core — Specification

## Problem Statement

Desenvolvedores que utilizam Docker Compose dependem exclusivamente da CLI para gerenciar suas stacks, resultando em workflow fragmentado entre terminal e editor. Não existe uma ferramenta integrada ao VS Code que ofereça controle visual completo sobre Docker Compose com feedback em tempo real, forçando context-switching constante e reduzindo produtividade.

## Goals

- [ ] Usuário consegue subir/parar uma stack Docker Compose 100% via GUI
- [ ] UI reflete corretamente o estado do YAML e dos containers em tempo real
- [ ] Logs e status funcionam com streaming em tempo real
- [ ] Builder visual gera YAML válido e sincroniza bidirecionalmente
- [ ] Extensão é performática (< 200ms para operações de UI)

## Out of Scope

Explicitamente excluído para MVP. Documentado para prevenir scope creep.

| Feature | Reason |
|---------|--------|
| Graph view da arquitetura | Complexidade alta, adiado para v2 |
| Templates prontos | Nice-to-have, não essencial para MVP |
| Monitoramento CPU/memória | Requer métricas avançadas, v2 |
| Profiles/environments | Funcionalidade avançada, v2 |
| Remote Docker | Complexidade de SSH/contexts, v3 |
| Kubernetes conversion | Fora do core, v3 |
| CI/CD integration | Fora do core, v3 |
| Git integration | Fora do core, v3 |

---

## User Stories

### P1: Extension Foundation ⭐ MVP

**User Story**: As a developer, I want to install the extension and see a Docker Compose sidebar so that I can access compose management from within VS Code.

**Why P1**: Sem a base da extensão, nenhuma funcionalidade é possível.

**Acceptance Criteria**:

1. WHEN user installs extension THEN VS Code SHALL show "Docker Composer Studio" icon in Activity Bar
2. WHEN user clicks the icon THEN VS Code SHALL open a sidebar with compose project information
3. WHEN workspace contains a compose file THEN extension SHALL detect and list it automatically
4. WHEN workspace has no compose file THEN extension SHALL show empty state with "Create Compose" action

**Independent Test**: Instalar extensão, abrir workspace com compose.yaml, verificar que sidebar aparece com o projeto listado.

---

### P1: Stack Control ⭐ MVP

**User Story**: As a developer, I want to start, stop, and restart my Docker Compose stack with buttons so that I don't need to switch to the terminal.

**Why P1**: Core value proposition — controlar stack sem terminal.

**Acceptance Criteria**:

1. WHEN user clicks "Start" THEN extension SHALL execute `docker compose up -d` and show progress indicator
2. WHEN user clicks "Stop" THEN extension SHALL execute `docker compose stop` and update status
3. WHEN user clicks "Down" THEN extension SHALL execute `docker compose down` and clear container list
4. WHEN user clicks "Restart" THEN extension SHALL execute `docker compose restart` on selected services
5. WHEN user clicks "Build" THEN extension SHALL execute `docker compose up --build -d`
6. WHEN operation is in progress THEN UI SHALL show loading state and disable conflicting buttons
7. WHEN operation fails THEN extension SHALL show error notification with stderr output
8. WHEN user wants to scale THEN extension SHALL allow specifying replica count per service

**Independent Test**: Abrir projeto com compose válido, clicar Start, verificar containers subindo, clicar Stop, verificar containers parando.

---

### P1: Real-Time Status ⭐ MVP

**User Story**: As a developer, I want to see the real-time status of my containers so that I know which services are running, stopped, or unhealthy without running `docker ps`.

**Why P1**: Feedback visual é essencial para o controle de stack funcionar.

**Acceptance Criteria**:

1. WHEN stack is running THEN extension SHALL list all containers with status (running/stopped/unhealthy/restarting)
2. WHEN container status changes THEN UI SHALL update within 3 seconds
3. WHEN container is unhealthy THEN extension SHALL show warning icon and health details
4. WHEN user hovers on container THEN extension SHALL show ports, image, and uptime
5. WHEN compose file changes THEN extension SHALL refresh the service list

**Independent Test**: Subir stack, verificar status "running" para todos os serviços, parar um serviço manualmente via CLI, verificar que status atualiza na UI.

---

### P1: Integrated Logs ⭐ MVP

**User Story**: As a developer, I want to view streaming logs per service so that I can debug issues without switching to terminal.

**Why P1**: Logs são a ferramenta primária de debug — essencial para o workflow.

**Acceptance Criteria**:

1. WHEN user selects a service THEN extension SHALL show its logs in a dedicated panel
2. WHEN new log lines arrive THEN panel SHALL auto-scroll and show them in real-time
3. WHEN user types in search box THEN extension SHALL filter log lines matching the query
4. WHEN log contains ERROR/WARN patterns THEN extension SHALL highlight with appropriate colors
5. WHEN user clicks "Clear" THEN extension SHALL clear the log view (not the actual logs)
6. WHEN service is stopped THEN extension SHALL show last available logs with "Service stopped" indicator

**Independent Test**: Subir stack com serviço que gera logs, abrir painel de logs do serviço, verificar streaming em tempo real, testar busca.

---

### P1: Intelligent YAML Editor ⭐ MVP

**User Story**: As a developer, I want autocomplete and validation when editing compose files so that I write valid YAML faster and catch errors immediately.

**Why P1**: Melhora diretamente a produtividade de edição do compose.

**Acceptance Criteria**:

1. WHEN user types in compose file THEN extension SHALL offer autocomplete for services/volumes/networks/ports/environment
2. WHEN YAML has syntax errors THEN extension SHALL show red underline with error message
3. WHEN YAML has semantic errors (invalid port format, unknown key) THEN extension SHALL show warning
4. WHEN user hovers on a key THEN extension SHALL show documentation tooltip
5. WHEN user triggers autocomplete for `image:` THEN extension SHALL suggest common images (optional: from Docker Hub)

**Independent Test**: Abrir compose.yaml, digitar novo service, verificar autocomplete funcionando, introduzir erro, verificar highlight.

---

### P1: Visual Builder (Basic) ⭐ MVP

**User Story**: As a developer, I want to create and edit services via a visual form so that I can compose my stack without memorizing YAML syntax.

**Why P1**: Diferencial da extensão — low-code para Docker Compose.

**Acceptance Criteria**:

1. WHEN user clicks "Add Service" THEN extension SHALL show a form with fields: name, image, ports, volumes, environment
2. WHEN user fills the form and confirms THEN extension SHALL generate valid YAML and add to compose file
3. WHEN user edits a service in the form THEN YAML SHALL update in real-time
4. WHEN user edits YAML directly THEN form SHALL reflect the changes (bidirectional sync)
5. WHEN form has validation errors THEN extension SHALL show inline error messages
6. WHEN user removes a service via UI THEN extension SHALL remove it from YAML

**Independent Test**: Abrir builder, criar serviço via form, verificar YAML gerado, editar YAML, verificar form atualizado.

---

### P2: Webview Panel (Full UI)

**User Story**: As a developer, I want a full-featured webview panel with tabs for different views so that I have a unified interface for all compose operations.

**Why P2**: Melhora UX significativamente mas não bloqueia funcionalidades core que podem usar TreeView/sidebar.

**Acceptance Criteria**:

1. WHEN user opens Docker Composer Studio panel THEN extension SHALL show tabs: Overview, Services, Logs, Builder
2. WHEN user switches tabs THEN content SHALL load without losing state
3. WHEN VS Code theme changes THEN webview SHALL adapt colors accordingly
4. WHEN webview is closed and reopened THEN state SHALL be restored

**Independent Test**: Abrir panel, navegar entre tabs, mudar tema do VS Code, verificar adaptação.

---

### P2: Multi-File Support

**User Story**: As a developer, I want to work with multiple compose files in the same workspace so that I can manage different stacks.

**Why P2**: Common scenario mas MVP pode funcionar com single file.

**Acceptance Criteria**:

1. WHEN workspace has multiple compose files THEN extension SHALL list all in sidebar
2. WHEN user selects a compose file THEN all operations SHALL target that file
3. WHEN user has docker-compose.yml AND compose.yaml THEN extension SHALL show both

**Independent Test**: Workspace com 2 compose files, verificar ambos listados, selecionar um, verificar operações direcionadas.

---

### P3: Custom Compose Command

**User Story**: As a developer, I want to customize the Docker Compose command used so that I can support docker-compose (v1) or custom paths.

**Why P3**: Edge case, maioria usa `docker compose` v2.

**Acceptance Criteria**:

1. WHEN user configures custom command in settings THEN extension SHALL use it instead of default
2. WHEN custom command is invalid THEN extension SHALL show error and fallback to default

**Independent Test**: Configurar comando customizado, executar operação, verificar comando usado.

---

## Edge Cases

- WHEN Docker daemon is not running THEN extension SHALL show clear error "Docker not running" with action to start
- WHEN compose file has syntax errors THEN stack control buttons SHALL be disabled with tooltip explaining why
- WHEN Docker CLI is not installed THEN extension SHALL show "Install Docker" guidance
- WHEN container exits immediately (crash loop) THEN status SHALL show "restarting" with exit code
- WHEN compose file is outside workspace root THEN extension SHALL not detect it (security boundary)
- WHEN user runs compose command while another is in progress THEN extension SHALL queue or reject with message
- WHEN network/volume names conflict with existing THEN extension SHALL surface Docker's error message clearly

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
|----------------|-------|-------|--------|
| DCS-01 | P1: Extension Foundation | Design | Pending |
| DCS-02 | P1: Stack Control | Design | Pending |
| DCS-03 | P1: Real-Time Status | Design | Pending |
| DCS-04 | P1: Integrated Logs | Design | Pending |
| DCS-05 | P1: Intelligent YAML Editor | Design | Pending |
| DCS-06 | P1: Visual Builder | Design | Pending |
| DCS-07 | P2: Webview Panel | - | Pending |
| DCS-08 | P2: Multi-File Support | - | Pending |
| DCS-09 | P3: Custom Compose Command | - | Pending |

**ID format:** `DCS-[NUMBER]` (Docker Composer Studio)

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 9 total, 0 mapped to tasks, 9 unmapped ⚠️

---

## Success Criteria

- [ ] Usuário consegue subir uma stack completa sem abrir terminal
- [ ] UI atualiza status em < 3 segundos após mudança real
- [ ] Builder visual gera YAML 100% válido e parseável
- [ ] Logs streamam em tempo real sem lag perceptível (< 500ms)
- [ ] Extensão ativa em < 2 segundos no startup
- [ ] Zero crashes em uso normal por 1 hora contínua
