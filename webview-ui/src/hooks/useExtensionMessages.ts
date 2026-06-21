import { useEffect } from 'react';
import { useVsCode } from './useVsCode';
import { useContainerStore } from '../stores/containerStore';
import { useComposeStore } from '../stores/composeStore';
import { useLogStore } from '../stores/logStore';

/**
 * Hook that listens to messages from the Extension Host
 * and updates the appropriate stores.
 */
export function useExtensionMessages() {
  const { onMessage } = useVsCode();
  const setContainers = useContainerStore((s) => s.setContainers);
  const setDocument = useComposeStore((s) => s.setDocument);
  const setOperationInProgress = useComposeStore((s) => s.setOperationInProgress);
  const addLogEntry = useLogStore((s) => s.addEntry);
  const setLogEntries = useLogStore((s) => s.setEntries);

  useEffect(() => {
    return onMessage((msg) => {
      switch (msg.command) {
        case 'containers:update':
          setContainers(msg.payload as any);
          break;
        case 'compose:update':
          setDocument(msg.payload as any);
          break;
        case 'log:line':
          addLogEntry(msg.payload as any);
          break;
        case 'log:history':
          setLogEntries(msg.payload as any);
          break;
        case 'operation:start':
          setOperationInProgress(msg.payload as string);
          break;
        case 'operation:end':
          setOperationInProgress(null);
          break;
      }
    });
  }, [onMessage, setContainers, setDocument, addLogEntry, setLogEntries, setOperationInProgress]);
}
