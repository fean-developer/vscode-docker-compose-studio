# Roadmap

**Current Milestone:** Milestone 1 — MVP Core
**Status:** Planning

---

## Milestone 1: MVP Core

**Goal:** Extensão funcional que permite controlar Docker Compose stacks via GUI, com editor inteligente, controle de stack, status em tempo real e logs integrados.
**Target:** Extensão publicável no VS Code Marketplace com funcionalidades core.

### Features

**Extension Foundation** - PLANNED

- Scaffolding da extensão VS Code (TypeScript)
- Configuração do Webview com React + Tailwind
- Comunicação Extension Host ↔ Webview
- Registro de comandos VS Code

**Docker Integration Layer** - PLANNED

- Wrapper para Docker CLI (compose up/stop/down/restart/build)
- Parser de status dos containers
- Detecção automática de compose files no workspace
- Streaming de logs via CLI

**Intelligent YAML Editor** - PLANNED

- Syntax highlighting para Docker Compose YAML
- Autocomplete (services, volumes, networks, ports, env vars)
- Validação em tempo real (lint)
- Highlight de erros com mensagens descritivas

**Stack Control Panel** - PLANNED

- Botões: Start, Stop, Down, Restart, Build
- Scale services
- Seleção de compose file ativo
- Feedback visual de operações em andamento

**Real-Time Status** - PLANNED

- Lista de containers ativos
- Status por service (running/stopped/unhealthy)
- Associação containers ↔ compose file atual
- Auto-refresh periódico

**Integrated Logs** - PLANNED

- Logs por serviço individual
- Streaming em tempo real
- Filtros e busca
- Highlight de erros/warnings

**Visual Builder (Basic)** - PLANNED

- Criar serviços via formulário (nome, imagem, portas, volumes, env vars)
- Gerar YAML automaticamente
- Sync bidirecional YAML ↔ UI

---

## Milestone 2: Advanced Features

**Goal:** Funcionalidades avançadas que diferenciam a extensão — visualização de arquitetura, templates, monitoramento e profiles.

### Features

**Architecture Graph View** - PLANNED

- Nós = services
- Conexões = networks/depends_on
- Atualização em tempo real ao editar YAML
- React Flow ou D3.js

**Profiles & Environments** - PLANNED

- Suporte a .env files
- Suporte a compose.override.yml
- Alternar entre dev/stage/prod
- UI para gerenciar variáveis de ambiente

**Ready-Made Templates** - PLANNED

- Node + MongoDB
- NestJS + Kafka
- React + API + Database
- PostgreSQL standalone
- Redis standalone

**Configuration Management** - PLANNED

- UI para environment variables
- UI para secrets
- UI para configs
- Validação de valores

**Basic Monitoring** - PLANNED

- CPU/memória por container
- Healthcheck status
- Restart count
- Gráficos simples de recursos

---

## Milestone 3: DevOps & Enterprise

**Goal:** Integrações avançadas para workflows DevOps profissionais.

### Features

**Git Integration** - PLANNED
**CI/CD Export** - PLANNED
**Remote Docker** - PLANNED
**Kubernetes Conversion** - PLANNED

---

## Future Considerations

- Suporte a Docker Swarm
- Marketplace de templates da comunidade
- Colaboração multi-usuário
- AI-powered compose generation
- Integração com registries (Docker Hub, ACR, ECR)
