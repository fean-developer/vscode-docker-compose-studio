# Changelog

## [0.2.8] - 2026-06-21

### Added
- New compose creation form now supports adding multiple exposed port mappings

### Changed
- Rename Activity Bar icon asset to `docker-composer-studio-activity.svg` to avoid collisions with other extension icons

## [0.2.7] - 2026-06-21

### Changed
- Use a dedicated SVG icon for the Docker Composer Studio Activity Bar entry
- Launcher now closes the VS Code sidebar and bottom panel before showing the Compose Manager UI

## [0.2.6] - 2026-06-21

### Added
- Restored the Activity Bar entry as a lightweight launcher for Docker Composer Studio
- Added a launcher view so the Activity Bar icon can start the UI

### Changed
- Activity Bar launcher opens the expanded Compose Manager panel without showing the old stack TreeView

## [0.2.5] - 2026-06-21

### Changed
- Removed the VS Code TreeView contribution so the extension no longer shows a lateral stack tree
- Open the UI in the active editor column for a wider Compose Manager experience
- Replaced topology cards with a dependency org chart grouped by `depends_on` levels

## [0.2.4] - 2026-06-21

### Changed
- Rename visible product branding from Docker Studio/Docker Compose Studio to Docker Composer Studio
- Show compose resources with null/empty definitions as `configuracao padrao` instead of raw `null`

## [0.2.3] - 2026-06-21

### Changed
- Variables tab now filters the table by the service selected in the side panel
- The selected service panel now clearly controls both variable display and variable creation

## [0.2.2] - 2026-06-21

### Added
- Directory picker for new compose YAML creation, defaulting to the current workspace directory (`.`)
- Registry selector for initial service images in the new compose flow
- Docker Hub image search from the compose creation form
- Custom registry catalog search using `/v2/_catalog` when a registry host is provided
- Manual image entry remains available alongside registry search

## [0.2.1] - 2026-06-21

### Added
- New compose YAML creation flow from the Compose Manager UI
- Multi-compose workflow: newly created compose files are scanned, selected, and loaded automatically
- Compose creation template with optional initial service, port mapping, network, and volume

### Changed
- Removed general Docker dashboard navigation items from the main sidebar
- Compose Manager is now the first screen and primary product surface
- README and specs now describe Docker Compose management as the core scope

## [0.2.0] - 2026-06-21

### Added
- Full Docker dashboard with Node Info (hostname, Docker version, OS, CPUs, memory)
- Summary cards: containers (running/stopped), images (total size), volumes, networks
- Containers page with interactive management (start, stop, restart, remove, logs)
- Images page with pull, remove, and filtering
- Networks page with list and remove
- Volumes page with list and remove
- Compose Manager with sub-tabs: Topology, Services, Logs, Builder
- Compose Manager expanded with Overview, Variables, Resources, YAML, Logs, Builder, Services and Topology tabs
- Raw compose YAML viewer/editor with save-to-file support
- Compose variables view listing service environment, env_file, and `${VAR}` interpolations
- Compose resources manager for top-level networks and volumes
- Compose file selector with real active-file tracking
- Top-level compose network/volume add/remove commands
- Topology view showing service cards with status, ports, networks, depends_on
- Sidebar navigation with modern dark-theme design (Lucide icons)
- Settings page with UI for all extension configuration
- Docker system info API (`docker system info`, `docker version`)
- Docker container management APIs (start, stop, restart, remove individual containers)
- Docker image management APIs (list, pull, remove)
- Docker network and volume listing and removal APIs
- Compose file selector with auto-detect and manual selection
- New message protocol for dashboard, containers, images, networks, volumes
- Dashboard store (Zustand) for Docker system state
- Material Design UI mapped to VS Code theme variables (auto light/dark)

### Changed
- Complete UI redesign from tab-based to sidebar navigation layout
- Upgraded from VS Code theme colors to custom dark-theme palette
- WebviewProvider now sends full dashboard data on panel open
- Extension.ts handles 30+ message types (up from 15)
- Compose service CRUD now writes parsed ComposeDocument back to YAML correctly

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
