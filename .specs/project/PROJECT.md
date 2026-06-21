# Docker Compose Studio

**Vision:** Uma extensão VS Code de nível profissional que substitui a necessidade de CLI para gerenciar Docker Compose stacks, oferecendo uma GUI moderna, interativa e integrada ao editor.

**For:** Desenvolvedores e engenheiros DevOps que trabalham com aplicações multi-contêiner via Docker Compose.

**Solves:** Eliminar a fricção de gerenciar stacks Docker Compose exclusivamente via terminal, oferecendo experiência visual superior ao Docker Desktop com foco em workflow DevOps real.

## Goals

- Gerenciar Docker Compose stacks 100% via GUI sem necessidade de terminal
- Sincronização bidirecional YAML ↔ UI em tempo real
- Monitoramento e logs integrados com streaming em tempo real
- Builder visual (low-code) que gera YAML válido
- Experiência visual superior ao Docker Desktop para workflows de desenvolvimento

## Tech Stack

**Core:**

- Language: TypeScript 5.x
- Framework: VS Code Extension API
- UI: React 18+ (Webview)
- State: Zustand
- Styling: Tailwind CSS

**Key dependencies:**

- VS Code Webview API (frontend panels)
- VS Code Terminal API (execução de comandos)
- Docker CLI / Docker Engine API (integração Docker)
- React Flow ou D3.js (graph visualization)
- YAML parser (yaml library)

## Scope

**v1 (MVP) includes:**

- Editor inteligente com autocomplete e validação YAML
- Controle de stack (up/stop/down/restart/build)
- Status em tempo real dos containers
- Logs integrados por serviço com streaming
- Builder visual básico (criar serviços via formulário)
- Sync YAML ↔ UI

**v2 includes:**

- Visualização da arquitetura (graph view)
- Profiles e environments (.env, override)
- Templates prontos
- Monitoramento básico (CPU/memória)
- Gerenciamento de configs/secrets

**Explicitly out of scope (v1 e v2):**

- Conversão para Kubernetes
- Integração com CI/CD (GitHub Actions, Azure DevOps)
- Remote Docker (SSH/contexts)
- Git integration avançada (diff, histórico)
- Suporte a Docker Swarm

## Constraints

- Technical: Deve funcionar com Docker Engine local (Docker Desktop ou Docker CE)
- Technical: Compatível com VS Code 1.85+
- Technical: Webview deve seguir VS Code design guidelines
- Performance: Extensão não pode degradar performance do editor
- Resources: Single developer (Felipe)
