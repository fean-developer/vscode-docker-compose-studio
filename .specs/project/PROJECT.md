# Docker Composer Studio

**Vision:** Uma extensão VS Code de nível profissional para gerenciamento visual de Docker Compose — criação e seleção de múltiplos compose YAML, services, variáveis, topologia, networks, volumes, logs e ações de stack — com interface Material integrada ao tema do VS Code.

**For:** Desenvolvedores e engenheiros DevOps que trabalham com Docker e Docker Compose.

**Solves:** Eliminar a fricção de criar, editar e administrar Docker Compose exclusivamente via terminal, mantendo o YAML como fonte da verdade e oferecendo uma UI produtiva dentro do editor.

## Goals

- Gerenciar múltiplos arquivos compose no mesmo workspace
- Criar um novo compose YAML completo pela UI, com diretório selecionável e imagem digitada ou escolhida via registry
- Gerenciamento completo de compose stacks (services, YAML bruto, variáveis, networks, volumes, topologia em organograma)
- Auto-detecção de compose files com seleção de repositório/diretório e picker manual de YAML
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

- Sidebar interna focada em Compose Manager e Configurações, com launcher dedicado na Activity Bar e sem TreeView lateral de stacks no VS Code
- Criação de novo compose YAML no diretório selecionado, incluindo caminhos absolutos fora da raiz aberta no VS Code, com diretório padrão (`.`), seletor de pasta, service inicial por imagem pronta ou build de Dockerfile, múltiplos ports, network, volumes, depends_on, environment, command multiline, restart e healthcheck
- Busca de imagens no Docker Hub ou registry custom ao criar o service inicial, com digitação manual como alternativa
- Compose page: seleção de arquivo ativo por dropdown ou picker manual, overview com cards de services no mesmo padrão visual da topologia, ícones para networks/volumes/env/dependências, services parados em cinza claro e estados transitórios em roxo, topologia em mapa visual expandido na largura disponível com canvas pontilhado, redes à esquerda, services no centro, recursos à direita, conectores coloridos, rótulo de status nos nós de service, drag-and-drop para qualquer caixa e menu de botão direito nos services para Start/Stop/Down/Restart apenas do service selecionado, services com detalhes completos de build/Dockerfile, command, healthcheck, depends_on, env/env_file, volumes e opções extras, edição do YAML do service somente quando ele não está em execução, variáveis/env_file filtradas por service selecionado, networks, volumes, YAML editor bloqueado enquanto qualquer service estiver em execução, logs, builder visual e busca de imagens em registry configurado
- Settings page: compose command, polling, auto-detect, registry config persistida com autenticação para Docker Hub privado, ACR, ECR e registry custom via Docker CLI login, Basic auth ou Bearer token, indicador de segredo salvo, teste de conexão e desconexão com confirmação
- Auto-detecção de compose files no workspace
- YAML intelligence (autocomplete + diagnostics)

**v2 includes:**

- Templates prontos de compose stacks
- Perfis e ambientes avançados (.env, override, profiles)
- Melhorias de formulário para build context, healthcheck, depends_on avançado e registries
- Exec interativo em containers (terminal embarcado)
- Monitoramento de recursos (CPU/memória por container)
- Registry browser para escolher imagens ao criar services

**Explicitly out of scope:**

- Kubernetes management
- Dashboard Docker geral como navegação principal
- CI/CD integration
- Remote Docker (SSH/contexts)
- Docker Swarm

## Constraints

- Technical: Deve funcionar com Docker Engine local (Docker Desktop ou Docker CE)
- Technical: Compatível com VS Code 1.85+
- Technical: Webview segue estilo Material e respeita variáveis de tema do VS Code
- Performance: Extensão não pode degradar performance do editor
- Resources: Single developer (Felipe)
