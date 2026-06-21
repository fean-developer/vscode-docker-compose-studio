export interface WebviewMessage {
  command: string;
  payload?: unknown;
  requestId?: string;
}
