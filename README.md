# Docker Compose Studio

> GUI integrada ao VS Code para gerenciar, visualizar, editar e executar Docker Compose stacks.

## Funcionalidades

### Sidebar TreeView
- Detecção automática de arquivos `compose.yaml`, `docker-compose.yml`, etc.
- Visualização de serviços com ícones de status coloridos (running, stopped, unhealthy, restarting, exited)
- Tooltips detalhados com informações de cada container

### Painel Studio (Webview)
- **Overview** — Resumo de containers, ações rápidas (Start, Stop, Down, Build)
- **Services** — Cards expandíveis com detalhes de cada serviço, ações por serviço
- **Logs** — Streaming de logs em tempo real com filtro e colorização por nível
- **Builder** — Editor visual de serviços com preview YAML

### Stack Commands
- `Compose: Start Stack` — `docker compose up -d`
- `Compose: Stop Stack` — `docker compose stop`
- `Compose: Down Stack` — `docker compose down`
- `Compose: Restart Stack` — `docker compose restart`
- `Compose: Build Stack` — `docker compose up --build -d`
- `Compose: Open Studio Panel` — Abre o painel GUI

### YAML Intelligence
- **Autocomplete** — Sugestões context-aware para keys, imagens, restart policies, etc.
- **Diagnostics** — Validação em tempo real de sintaxe e semântica
- **CRUD** — Adicionar, editar, remover serviços via Builder visual

### Configurações

| Setting | Default | Descrição |
|---------|---------|-----------|
| `dockerComposeStudio.composeCommand` | `docker compose` | Comando usado para executar Docker Compose |
| `dockerComposeStudio.pollingInterval` | `2000` | Intervalo em ms para polling de status |
| `dockerComposeStudio.logBufferSize` | `5000` | Máximo de entradas de log por serviço |
| `dockerComposeStudio.autoDetectFiles` | `true` | Detectar automaticamente arquivos compose |

## Requisitos

- VS Code 1.85+
- Docker com Docker Compose v2 (`docker compose`)

## Instalação

```bash
# Clonar e buildar
git clone https://github.com/fean/vscode-docker-composer-studio.git
cd vscode-docker-composer-studio
npm install
cd webview-ui && npm install && npm run build && cd ..
npm run build
```

Para instalar localmente como extensão:
```bash
npx @vscode/vsce package
code --install-extension docker-compose-studio-0.1.0.vsix
```

## Desenvolvimento

```bash
# Extension (watch mode)
npm run watch

# Webview (dev server)
cd webview-ui && npm run dev
```

Pressione `F5` no VS Code para abrir uma janela Extension Development Host.

## Licença

MIT
