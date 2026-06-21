# Docker Compose Studio

**Vision:** Uma extensão VS Code de nível profissional que oferece gerenciamento visual completo de Docker Compose e Docker local — services, variáveis, YAML, networks, volumes, containers, imagens e registries — com interface Material integrada ao tema do VS Code.

**For:** Desenvolvedores e engenheiros DevOps que trabalham com Docker e Docker Compose.

**Solves:** Eliminar a fricção de gerenciar Docker exclusivamente via terminal, oferecendo um dashboard visual moderno e completo que supera o Docker Desktop em produtividade e integração com o editor.

## Goals

- Dashboard Docker completo com Node Info, containers, imagens, redes e volumes
- Gerenciamento interativo de containers (start, stop, restart, remove, logs, exec)
- Gerenciamento de imagens com pull, remove e conexão a registries (Docker Hub, ACR, ECR, etc.)
- Gerenciamento completo de compose stacks (services, YAML bruto, variáveis, networks, volumes, topologia)
- Auto-detecção de compose files com seleção de repositório/diretório
- Interface Material integrada ao tema atual do VS Code
- Sincronização bidirecional YAML ↔ UI em tempo real

## Tech Stack

**Core:**

- Language: TypeScript 5.x
- Framework: VS Code Extension API
- UI: React 18+ (Webview)
- State: Zustand
- Styling: Tailwind CSS
- Icons: Lucide React (modern icon library)

**Key dependencies:**

- VS Code Webview API (frontend panels)
- Docker CLI (docker + docker compose)
- YAML parser (yaml library)

## Scope

**v1 (Current) includes:**

- Dashboard com Docker System Info (hostname, version, OS, CPUs, RAM)
- Dashboard cards: containers, imagens, volumes, redes (contagens + resumos)
- Sidebar navegável: Dashboard, Containers, Imagens, Redes, Volumes, Compose, Configurações
- Containers page: lista interativa com start/stop/restart/remove/logs por container
- Images page: lista de imagens, pull de novas imagens, conexão a registry
- Networks page: lista de redes Docker
- Volumes page: lista de volumes Docker
- Compose page: seleção de arquivo ativo, overview, topologia, services, variáveis/env_file/interpolação, networks, volumes, YAML editor, logs e builder visual
- Settings page: compose command, polling, auto-detect, registry config
- Auto-detecção de compose files no workspace
- YAML intelligence (autocomplete + diagnostics)

**v2 includes:**

- Exec interativo em containers (terminal embarcado)
- Monitoramento de recursos (CPU/memória por container)
- Templates prontos de stacks
- Profiles e environments (.env, override)

**Explicitly out of scope:**

- Kubernetes management
- CI/CD integration
- Remote Docker (SSH/contexts)
- Docker Swarm

## Constraints

- Technical: Deve funcionar com Docker Engine local (Docker Desktop ou Docker CE)
- Technical: Compatível com VS Code 1.85+
- Technical: Webview segue estilo Material e respeita variáveis de tema do VS Code
- Performance: Extensão não pode degradar performance do editor
- Resources: Single developer (Felipe)
