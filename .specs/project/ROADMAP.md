# Roadmap

**Current Milestone:** Milestone 3 — Compose Authoring & Multi-Compose Management
**Status:** Complete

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

## Milestone 2: Dashboard & Full Docker Management ✅ COMPLETE

**Goal:** Transformar a extensão em um dashboard Docker completo com interface moderna, gerenciamento de containers/imagens/redes/volumes e topologia visual.

### Features

**Modern Dashboard UI** - COMPLETE

- Layout sidebar + main content (estilo painel de controle)
- Node Info card (hostname, Docker version, OS, CPUs, memory)
- Summary cards: containers, imagens, volumes, redes com contagens
- Design Material integrado ao tema do VS Code

**Containers Management** - COMPLETE

- Lista interativa de todos os containers Docker
- Ações por container: start, stop, restart, remove
- Detalhes expandíveis: ports, image, status, uptime
- Streaming de logs por container

**Images Management** - COMPLETE

- Lista de imagens locais com tags, tamanho
- Pull de nova imagem (nome + tag)
- Remove imagem
- Conexão a registries (Docker Hub, ACR, ECR, private)

**Networks Management** - COMPLETE

- Lista de redes Docker
- Detalhes: driver, scope, containers conectados

**Volumes Management** - COMPLETE

- Lista de volumes Docker
- Detalhes: driver, mountpoint

**Compose Manager** - COMPLETE

- Visualização topológica de services
- Dependências (depends_on) e networks
- Ações rápidas por service
- Seletor real de compose file ativo
- Visão geral do compose selecionado
- Visualização e edição do YAML bruto
- Listagem filtrada pelo service selecionado e adição de variáveis de ambiente por service
- Detecção de env_file e interpolação `${VAR}`
- Gerenciamento de top-level networks e volumes no compose

**Settings Page** - COMPLETE

- Configuração de compose command
- Registry configuration
- Polling interval
- Auto-detect toggle

---

## Milestone 3: Compose Authoring & Multi-Compose Management ✅ COMPLETE

**Goal:** Centralizar o produto no gerenciamento de Docker Compose, com criação de novos YAMLs e administração de múltiplos compose files no workspace.

### Features

**Compose-First Navigation** - COMPLETE

- Remover Dashboard, Containers, Imagens, Redes e Volumes da navegação principal
- Remover a TreeView lateral da extensão no VS Code
- Manter ícone dedicado na Activity Bar como launcher simples para abrir a UI
- Abrir o webview diretamente no Compose Manager
- Abrir o webview como painel principal expandido, fechando sidebar e painel inferior
- Manter Configurações como página secundária

**New Compose Flow** - COMPLETE

- Criar novo `docker-compose.yml` dentro do workspace
- Definir diretório e nome do arquivo
- Usar `.` como diretório default e permitir seleção via picker do VS Code
- Opcionalmente criar service inicial com imagem e múltiplos ports
- Buscar imagem inicial no Docker Hub ou registry custom, ou digitar `image:tag` manualmente
- Opcionalmente criar network e volume iniciais
- Selecionar automaticamente o compose recém-criado

**Multi-Compose Management** - COMPLETE

- Auto-detectar múltiplos compose files
- Selecionar compose ativo pela UI
- Atualizar overview, YAML, resources, variables, topology, logs e builder conforme arquivo ativo
- Mostrar topologia como organograma de dependências entre services

---

## Milestone 4: Advanced Features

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

## Milestone 5: DevOps & Enterprise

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
