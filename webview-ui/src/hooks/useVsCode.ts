import { useCallback, useEffect, useRef } from 'react';

interface VsCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

let api: VsCodeApi | undefined;

function getVsCodeApi(): VsCodeApi {
  if (!api) {
    api = acquireVsCodeApi();
  }
  return api;
}

type MessageHandler = (message: { command: string; payload?: unknown; requestId?: string }) => void;

export function useVsCode() {
  const handlersRef = useRef<MessageHandler[]>([]);

  const postMessage = useCallback((command: string, payload?: unknown, requestId?: string) => {
    getVsCodeApi().postMessage({ command, payload, requestId });
  }, []);

  const onMessage = useCallback((handler: MessageHandler) => {
    handlersRef.current.push(handler);
    return () => {
      handlersRef.current = handlersRef.current.filter((h) => h !== handler);
    };
  }, []);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      const message = event.data;
      for (const handler of handlersRef.current) {
        handler(message);
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, []);

  return { postMessage, onMessage };
}
