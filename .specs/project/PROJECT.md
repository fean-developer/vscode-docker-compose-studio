# Docker Composer Studio

**Vision:** Uma extensão VS Code de nível profissional para gerenciamento visual de Docker Compose — criação e seleção de múltiplos compose YAML, services, variáveis, topologia, networks, volumes, logs e ações de stack — com interface Material integrada ao tema do VS Code.

**For:** Desenvolvedores e engenheiros DevOps que trabalham com Docker e Docker Compose.

**Solves:** Eliminar a fricção de criar, editar e administrar Docker Compose exclusivamente via terminal, mantendo o YAML como fonte da verdade e oferecendo uma UI produtiva dentro do editor.

## Goals

- Gerenciar múltiplos arquivos compose no mesmo workspace
- Criar um novo compose YAML completo pela UI, com diretório selecionável e imagem digitada ou escolhida via registry
- Gerenciamento completo de compose stacks (services, YAML bruto, variáveis, networks, volumes, topologia em organograma)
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

- Sidebar interna focada em Compose Manager e Configurações, com launcher dedicado na Activity Bar e sem TreeView lateral de stacks no VS Code
- Criação de novo compose YAML com diretório padrão (`.`), seletor de pasta, service inicial, múltiplos ports, network e volume opcionais
- Busca de imagens no Docker Hub ou registry custom ao criar o service inicial, com digitação manual como alternativa
- Compose page: seleção de arquivo ativo, overview, topologia em organograma de dependências, services, variáveis/env_file filtradas por service selecionado, networks, volumes, YAML editor, logs e builder visual
- Settings page: compose command, polling, auto-detect, registry config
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
