# Docker Compose Studio

> Dashboard Docker completo integrado ao VS Code — containers, imagens, redes, volumes e compose com interface moderna estilo painel de controle.

## Funcionalidades

### Dashboard
- **Node Info** — Hostname, Docker Version, API Version, OS, Arquitetura, CPUs, Memória
- **Summary Cards** — Containers (running/stopped), Imagens (tamanho total), Volumes, Redes
- **Containers Recentes** — Tabela com nome, imagem, status, ports

### Containers
- Lista interativa de todos os containers Docker
- Ações por container: **Start**, **Stop**, **Restart**, **Remove**, **Logs**
- Filtro por nome ou imagem
- Status com cores: running (verde), stopped (cinza), exited (vermelho), unhealthy (laranja)

### Imagens
- Lista de imagens locais com repository, tag, ID, tamanho, data
- **Pull de nova imagem** — Digite nome + tag e clique Pull
- **Remove imagem** diretamente da lista
- Filtro por nome

### Redes
- Lista de redes Docker com driver e scope
- Remove rede diretamente

### Volumes
- Lista de volumes Docker com driver e mountpoint
- Remove volume diretamente

### Compose Manager
- **Topology** — Visualização topológica dos services com status, ports, networks, depends_on
- **Services** — Cards expandíveis com detalhes e ações (start/stop/restart/logs por serviço)
- **Logs** — Streaming em tempo real com filtro e colorização por nível
- **Builder** — Editor visual de serviços com formulário e CRUD
- **Seletor de compose file** — Auto-detecção ou seleção manual
- **Stack Actions** — Start, Stop, Down, Restart, Build

### YAML Intelligence
- Autocomplete context-aware para compose files
- Validação em tempo real (sintaxe + semântica)
- Diagnostics integrados ao editor

### Sidebar TreeView
- Detecção automática de compose files
- Status colorido por serviço na Activity Bar

### Configurações

| Setting | Default | Descrição |
|---------|---------|-----------|
| `dockerComposeStudio.composeCommand` | `docker compose` | Comando Docker Compose |
| `dockerComposeStudio.pollingInterval` | `2000` | Intervalo de polling (ms) |
| `dockerComposeStudio.logBufferSize` | `5000` | Buffer de logs por serviço |
| `dockerComposeStudio.autoDetectFiles` | `true` | Auto-detectar compose files |

## Interface

A interface usa design dark-theme moderno com:
- Sidebar navegável com ícones (Dashboard, Containers, Imagens, Redes, Volumes, Compose, Settings)
- Cards com bordas coloridas por tipo
- Tabelas interativas com ações inline
- Cores: cyan (principal), green (running/success), orange (warning), red (error), purple (networks)

## Requisitos

- VS Code 1.85+
- Docker com Docker Compose v2 (`docker compose`)

## Instalação

```bash
git clone https://github.com/fean/vscode-docker-composer-studio.git
cd vscode-docker-composer-studio
npm install
cd webview-ui && npm install && npm run build && cd ..
npm run build
```

Para instalar localmente:
```bash
npx @vscode/vsce package
code --install-extension docker-compose-studio-0.2.0.vsix
```

## Desenvolvimento

```bash
npm run watch        # Extension (watch mode)
cd webview-ui && npm run dev  # Webview (dev server)
```

Pressione `F5` para Extension Development Host.

## Licença

MIT
