import { useEffect } from 'react';
import { useVsCode } from './useVsCode';
import { useContainerStore } from '../stores/containerStore';
import { useComposeStore } from '../stores/composeStore';
import { useLogStore } from '../stores/logStore';
import { useDashboardStore } from '../stores/dashboardStore';

/**
 * Hook that listens to messages from the Extension Host
 * and updates the appropriate stores.
 */
export function useExtensionMessages() {
  const { onMessage } = useVsCode();
  const setContainers = useContainerStore((s) => s.setContainers);
  const setDocument = useComposeStore((s) => s.setDocument);
  const setActiveFile = useComposeStore((s) => s.setActiveFile);
  const setRawYaml = useComposeStore((s) => s.setRawYaml);
  const setSelectedDirectory = useComposeStore((s) => s.setSelectedDirectory);
  const setImageResults = useComposeStore((s) => s.setImageResults);
  const setOperationInProgress = useComposeStore((s) => s.setOperationInProgress);
  const addLogEntry = useLogStore((s) => s.addEntry);
  const setLogEntries = useLogStore((s) => s.setEntries);
  const setSystemInfo = useDashboardStore((s) => s.setSystemInfo);
  const setDashContainers = useDashboardStore((s) => s.setContainers);
  const setImages = useDashboardStore((s) => s.setImages);
  const setNetworks = useDashboardStore((s) => s.setNetworks);
  const setVolumes = useDashboardStore((s) => s.setVolumes);
  const setComposeFiles = useComposeStore((s) => s.setComposeFiles);

  useEffect(() => {
    return onMessage((msg) => {
      switch (msg.command) {
        case 'containers:update':
          setContainers(msg.payload as any);
          break;
        case 'compose:update':
          if ((msg.payload as any)?.document) {
            setDocument((msg.payload as any).document);
            setActiveFile((msg.payload as any).activeFile ?? null);
            setRawYaml((msg.payload as any).rawYaml ?? '');
          } else {
            setDocument(msg.payload as any);
          }
          break;
        case 'log:line':
          addLogEntry(msg.payload as any);
          break;
        case 'log:history':
          setLogEntries(Array.isArray(msg.payload) ? (msg.payload as any) : ((msg.payload as any)?.entries ?? []));
          break;
        case 'operation:start':
          setOperationInProgress(msg.payload as string);
          break;
        case 'operation:end':
          setOperationInProgress(null);
          break;
        case 'system:info:update':
          setSystemInfo(msg.payload as any);
          break;
        case 'all:containers:update':
          setDashContainers(msg.payload as any);
          break;
        case 'images:update':
          setImages(msg.payload as any);
          break;
        case 'networks:update':
          setNetworks(msg.payload as any);
          break;
        case 'volumes:update':
          setVolumes(msg.payload as any);
          break;
        case 'compose:files:update':
          setComposeFiles(msg.payload as any);
          break;
        case 'compose:directory:selected':
          setSelectedDirectory((msg.payload as any)?.directory ?? '.');
          break;
        case 'compose:image:results':
          setImageResults((msg.payload as any)?.results ?? []);
          break;
      }
    });
  }, [onMessage, setContainers, setDocument, addLogEntry, setLogEntries, setOperationInProgress,
      setSystemInfo, setDashContainers, setImages, setNetworks, setVolumes, setComposeFiles, setActiveFile,
      setRawYaml, setSelectedDirectory, setImageResults]);
}
