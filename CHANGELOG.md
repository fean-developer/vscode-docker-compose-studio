# Changelog

## [0.1.0] - 2025-07-11

### Added
- Extension scaffold with esbuild bundler and TypeScript
- Docker CLI wrapper (`DockerService`) for compose up/stop/down/restart/build/ps/logs/scale
- Compose file auto-detection and watching (`ComposeFileDetector`)
- Container status polling with change events (`StatusProvider`)
- TreeView sidebar with color-coded service status icons
- Log streaming with timestamp/level parsing (`LogProvider`)
- YAML parser with comment preservation (`YamlService`)
- Service CRUD operations (add, update, remove) on compose files
- Context-aware YAML autocomplete for compose files
- Real-time YAML diagnostics (syntax + semantic validation)
- Stack commands with QuickPick for multi-file selection and progress notifications
- React webview with Vite + Tailwind CSS + Zustand
- Webview communication layer with typed message bus
- Overview page with container summary and quick actions
- Services page with expandable detail cards
- Logs page with streaming viewer, filter, and level colorization
- Builder page with visual service form and YAML preview
- Full bidirectional message integration between webview and extension
- Extension settings: composeCommand, pollingInterval, logBufferSize, autoDetectFiles
- Live config reload on settings changes
