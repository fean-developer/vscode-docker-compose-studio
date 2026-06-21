/** Message commands from Webview → Extension Host */
export const FROM_WEBVIEW = {
  STACK_START: 'stack:start',
  STACK_STOP: 'stack:stop',
  STACK_DOWN: 'stack:down',
  STACK_RESTART: 'stack:restart',
  STACK_BUILD: 'stack:build',
  STACK_SCALE: 'stack:scale',
  LOGS_START: 'logs:start',
  LOGS_STOP: 'logs:stop',
  SERVICE_ADD: 'service:add',
  SERVICE_UPDATE: 'service:update',
  SERVICE_REMOVE: 'service:remove',
  COMPOSE_GET: 'compose:get',
  STATUS_GET: 'status:get',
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
} as const;
