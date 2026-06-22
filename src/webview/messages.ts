/** Message commands from Webview → Extension Host */
export const FROM_WEBVIEW = {
  // Stack operations
  STACK_START: 'stack:start',
  STACK_STOP: 'stack:stop',
  STACK_DOWN: 'stack:down',
  STACK_RESTART: 'stack:restart',
  STACK_BUILD: 'stack:build',
  STACK_SCALE: 'stack:scale',
  // Log operations
  LOGS_START: 'logs:start',
  LOGS_STOP: 'logs:stop',
  // Service CRUD
  SERVICE_ADD: 'service:add',
  SERVICE_UPDATE: 'service:update',
  SERVICE_REMOVE: 'service:remove',
  COMPOSE_RAW_SAVE: 'compose:raw:save',
  COMPOSE_FILE_CREATE: 'compose:file:create',
  COMPOSE_DIRECTORY_PICK: 'compose:directory:pick',
  COMPOSE_IMAGE_SEARCH: 'compose:image:search',
  COMPOSE_NETWORK_ADD: 'compose:network:add',
  COMPOSE_NETWORK_REMOVE: 'compose:network:remove',
  COMPOSE_VOLUME_ADD: 'compose:volume:add',
  COMPOSE_VOLUME_REMOVE: 'compose:volume:remove',
  // Data requests
  COMPOSE_GET: 'compose:get',
  STATUS_GET: 'status:get',
  // Dashboard
  DASHBOARD_GET: 'dashboard:get',
  SYSTEM_INFO_GET: 'system:info',
  // Docker management
  CONTAINERS_LIST: 'containers:list',
  CONTAINER_START: 'container:start',
  CONTAINER_STOP: 'container:stop',
  CONTAINER_RESTART: 'container:restart',
  CONTAINER_REMOVE: 'container:remove',
  CONTAINER_LOGS: 'container:logs',
  IMAGES_LIST: 'images:list',
  IMAGE_PULL: 'image:pull',
  IMAGE_REMOVE: 'image:remove',
  NETWORKS_LIST: 'networks:list',
  NETWORK_REMOVE: 'network:remove',
  VOLUMES_LIST: 'volumes:list',
  VOLUME_REMOVE: 'volume:remove',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SAVE: 'settings:save',
  SETTINGS_TEST: 'settings:test',
  SETTINGS_DISCONNECT: 'settings:disconnect',
  // Compose files
  COMPOSE_FILES_LIST: 'compose:files:list',
  COMPOSE_FILE_SELECT: 'compose:file:select',
  COMPOSE_FILE_PICK: 'compose:file:pick',
} as const;

/** Message commands from Extension Host → Webview */
export const TO_WEBVIEW = {
  CONTAINERS_UPDATE: 'containers:update',
  COMPOSE_UPDATE: 'compose:update',
  LOG_LINE: 'log:line',
  LOG_HISTORY: 'log:history',
  OPERATION_START: 'operation:start',
  OPERATION_END: 'operation:end',
  ERROR: 'error',
  // Dashboard data
  DASHBOARD_UPDATE: 'dashboard:update',
  SYSTEM_INFO_UPDATE: 'system:info:update',
  // Docker management data
  ALL_CONTAINERS_UPDATE: 'all:containers:update',
  IMAGES_UPDATE: 'images:update',
  NETWORKS_UPDATE: 'networks:update',
  VOLUMES_UPDATE: 'volumes:update',
  SETTINGS_UPDATE: 'settings:update',
  SETTINGS_TEST_RESULT: 'settings:test:result',
  // Compose files
  COMPOSE_FILES_UPDATE: 'compose:files:update',
  COMPOSE_DIRECTORY_SELECTED: 'compose:directory:selected',
  COMPOSE_IMAGE_RESULTS: 'compose:image:results',
} as const;
