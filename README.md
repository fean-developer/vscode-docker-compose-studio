# Docker Composer Studio

> Gerenciador visual de Docker Compose integrado ao VS Code — crie, selecione, visualize, edite e administre múltiplos arquivos compose YAML em uma interface Material.

## Funcionalidades

### Compose Manager
- **Multi-compose** — Auto-detecção, seleção e administração de mais de um arquivo compose no workspace
- **Novo compose** — Criação de um `docker-compose.yml` completo com service inicial, múltiplos ports, network e volume opcionais
- **Diretório selecionável** — Criação no diretório atual do workspace por padrão (`.`) ou em uma pasta escolhida pelo seletor do VS Code
- **Imagem por registry ou manual** — Busca de imagens no Docker Hub ou em registry custom compatível com `/v2/_catalog`, mantendo digitação manual de `image:tag`
- **Overview** — Métricas do compose ativo, arquivo selecionado e services definidos
- **Topology** — Organograma de dependências entre services, agrupado por nível de `depends_on`
- **Services** — Cards expandíveis com detalhes e ações start/stop/restart/logs por serviço
- **Variáveis** — Listagem de `environment` e `env_file` filtrada pelo service selecionado, com adição de variável no service ativo
- **Resources** — Gerenciamento de top-level `networks` e `volumes` do YAML
- **Volumes padrão** — Volumes declarados sem configuração aparecem como `configuracao padrao`, em vez de `null`
- **YAML** — Visualização e edição do compose bruto com save-to-file
- **Logs** — Streaming em tempo real com filtro e colorização por nível
- **Builder** — Editor visual de services com formulário e CRUD
- **Stack Actions** — Start, Stop, Down, Restart, Build

### YAML Intelligence
- Autocomplete context-aware para compose files
- Validação em tempo real (sintaxe + semântica)
- Diagnostics integrados ao editor

### Configurações

| Setting | Default | Descrição |
|---------|---------|-----------|
| `dockerComposeStudio.composeCommand` | `docker compose` | Comando Docker Compose |
| `dockerComposeStudio.pollingInterval` | `2000` | Intervalo de polling (ms) |
| `dockerComposeStudio.logBufferSize` | `5000` | Buffer de logs por serviço |
| `dockerComposeStudio.autoDetectFiles` | `true` | Auto-detectar compose files |

## Interface

A interface usa design dark-theme moderno com:
- Sidebar focada em Compose Manager e Configurações
- Ícone dedicado `docker-composer-studio-activity.svg` na Activity Bar com launcher para abrir o Compose Manager
- Webview aberto como painel principal expandido, fechando sidebar/painel inferior e sem TreeView lateral de stacks
- Cards com bordas coloridas por tipo
- Tabelas e formulários interativos com ações inline
- Cores e superfícies baseadas nas variáveis de tema do VS Code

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
