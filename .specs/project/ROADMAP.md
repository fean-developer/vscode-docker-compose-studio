# Roadmap

**Current Milestone:** Milestone 2 — Dashboard & Full Docker Management
**Status:** In Progress

---

## Milestone 1: MVP Core ✅ COMPLETE

**Goal:** Extensão funcional com controle de stack, editor YAML, status em tempo real, logs e builder básico.

### Features — ALL COMPLETE

- Extension Foundation ✅
- Docker Integration Layer ✅
- Intelligent YAML Editor ✅
- Stack Control Panel ✅
- Real-Time Status ✅
- Integrated Logs ✅
- Visual Builder (Basic) ✅
- Webview Integration ✅
- Extension Settings ✅

---

## Milestone 2: Dashboard & Full Docker Management 🚧 IN PROGRESS

**Goal:** Transformar a extensão em um dashboard Docker completo com interface moderna, gerenciamento de containers/imagens/redes/volumes e topologia visual.

### Features

**Modern Dashboard UI** - IN PROGRESS

- Layout sidebar + main content (estilo painel de controle)
- Node Info card (hostname, Docker version, OS, CPUs, memory)
- Summary cards: containers, imagens, volumes, redes com contagens
- Design dark-theme moderno com cores cyan/green/purple

**Containers Management** - PLANNED

- Lista interativa de todos os containers Docker
- Ações por container: start, stop, restart, remove
- Detalhes expandíveis: ports, image, status, uptime
- Streaming de logs por container

**Images Management** - PLANNED

- Lista de imagens locais com tags, tamanho
- Pull de nova imagem (nome + tag)
- Remove imagem
- Conexão a registries (Docker Hub, ACR, ECR, private)

**Networks Management** - PLANNED

- Lista de redes Docker
- Detalhes: driver, scope, containers conectados

**Volumes Management** - PLANNED

- Lista de volumes Docker
- Detalhes: driver, mountpoint

**Compose Topology** - PLANNED

- Visualização topológica de services
- Dependências (depends_on) e networks
- Ações rápidas por service

**Settings Page** - PLANNED

- Configuração de compose command
- Registry configuration
- Polling interval
- Auto-detect toggle

---

## Milestone 3: Advanced Features

**Goal:** Funcionalidades avançadas — exec interativo, monitoramento, templates.

### Features

**Interactive Exec** - PLANNED
**Resource Monitoring** - PLANNED
**Ready-Made Templates** - PLANNED
**Profiles & Environments** - PLANNED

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
