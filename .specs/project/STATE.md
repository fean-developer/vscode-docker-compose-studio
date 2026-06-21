# Project State

## Decisions

| Date | Decision | Context |
|------|----------|---------|
| 2026-06-21 | Zustand over Redux | Mais leve, menos boilerplate, ideal para Webview |
| 2026-06-21 | Docker CLI over Engine API | Mais portável, não requer socket direto, funciona em todos os OS |
| 2026-06-21 | React Flow para graphs | Melhor DX que D3.js para grafos interativos, componentes prontos |
| 2026-06-21 | Tailwind CSS para styling | Consistente com VS Code theming via CSS variables, utility-first |
| 2026-06-21 | MVP sem Remote Docker | Simplifica scope inicial, Docker local cobre 90% dos casos de uso |

## Blockers

_Nenhum blocker ativo._

## Lessons Learned

_Nenhuma lição registrada ainda._

## Deferred Ideas

- Plugin system para templates da comunidade
- MCP server integrado para AI agents interagirem com Docker
- Marketplace de compose snippets
- Integração com Portainer/Rancher
- Preview de mudanças antes de apply (dry-run visual)

## Session Log

| Date | Session | What was done |
|------|---------|---------------|
| 2026-06-21 | #1 | Inicialização completa: PROJECT.md, ROADMAP.md, STATE.md + Feature MVP spec/design/tasks (22 tasks em 5 fases) |
