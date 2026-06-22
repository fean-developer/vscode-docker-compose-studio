# Changelog

## [0.2.26] - 2026-06-22

### Fixed
- Added MIT LICENSE file and repository metadata required for VSIX packaging

## [0.2.25] - 2026-06-22

### Changed
- Topology service nodes now show the status label beside the color dot, making unhealthy/yellow states explicit

## [0.2.24] - 2026-06-22

### Changed
- Service cards and topology nodes now use purple only for transitional states: starting, stopping, and restarting
- Docker status parsing now recognizes healthcheck `starting` and removal/stopping states

## [0.2.23] - 2026-06-22

### Added
- Topology service nodes now support a right-click context menu with Start, Stop, Down, and Restart actions for the selected service

### Changed
- Service-scoped Down now stops and removes only the selected service container instead of running project-wide compose down

## [0.2.22] - 2026-06-22

### Changed
- Overview service counters now use icons for networks, volumes, environment, and dependencies

## [0.2.21] - 2026-06-22

### Changed
- Overview service cards now use the same visual node style as Topology
- Stopped services now appear in light gray in Overview and Topology service nodes

## [0.2.20] - 2026-06-22

### Changed
- Raw YAML editing is locked while any compose service is running, unhealthy, or restarting
- Raw YAML saves are also blocked in the extension host when services are active

## [0.2.19] - 2026-06-22

### Added
- Service cards now allow editing the service YAML directly when the service is stopped

### Changed
- Service update and remove operations are blocked while the service container is running, unhealthy, or restarting

## [0.2.18] - 2026-06-22

### Added
- Expanded service details now show build/Dockerfile, multiline command, healthcheck, depends_on, environment/env_file, volumes, networks, ports, and extra YAML options

## [0.2.17] - 2026-06-22

### Fixed
- Compose creation now preserves absolute directories selected outside the current VS Code workspace root, instead of converting them to unusable parent-relative paths

## [0.2.16] - 2026-06-22

### Added
- New compose wizard can create an initial service from a ready image or from a local Dockerfile build
- Advanced service options in the new compose wizard: container name, multiline command, restart policy, environment, volumes, depends_on, and healthcheck modal

### Fixed
- Selected compose directory is now applied directly to the create wizard and target directories are created when needed

## [0.2.15] - 2026-06-22

### Added
- Disconnect registry authentication action with confirmation modal
- Registry disconnect removes the saved SecretStorage credential and runs docker logout when Docker CLI authentication is enabled

## [0.2.14] - 2026-06-22

### Added
- Settings page now loads persisted Docker/registry configuration from the extension host
- Registry connection test button validates the currently entered Docker Hub, ACR, ECR, or custom registry credentials

### Changed
- Registry secret field now indicates when a credential is already stored in VS Code SecretStorage

## [0.2.13] - 2026-06-22

### Added
- Drag-and-drop support for topology network, service, volume, file, and env nodes

### Changed
- Topology default graph layout is more compact so service-to-volume links stay closer

## [0.2.12] - 2026-06-22

### Changed
- Topology panel now expands to the available webview width and repositions services/resources with aligned connectors

## [0.2.11] - 2026-06-22

### Added
- Registry authentication settings for Docker Hub private registries, Azure Container Registry, Amazon ECR, and custom registries
- Support for Docker CLI login, Basic auth, and Bearer token registry modes with secrets stored in VS Code SecretStorage
- Image search can use the configured private registry by default

## [0.2.10] - 2026-06-22

### Changed
- Redesign topology as a visual compose map with dotted canvas, central service cards, side network/resource nodes, and colored SVG connectors
- Keep topology cards and connectors on the same fixed coordinate canvas to avoid detached or overlapping links

## [0.2.9] - 2026-06-21

### Added
- Manual compose YAML picker beside the new compose button
- Picked compose files are added to the active compose list and loaded immediately

### Changed
- Activity Bar launcher reopens the main UI whenever the launcher view becomes visible
- Topology dependency connector lines use a stronger accent color for better visibility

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
