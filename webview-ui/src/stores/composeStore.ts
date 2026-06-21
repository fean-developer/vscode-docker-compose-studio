import { create } from 'zustand';
import type { ComposeDocument, ServiceDefinition } from '../types';

interface ComposeStore {
  document: ComposeDocument | null;
  activeFile: string | null;
  loading: boolean;
  operationInProgress: string | null;
  setDocument: (doc: ComposeDocument) => void;
  setActiveFile: (file: string | null) => void;
  setLoading: (loading: boolean) => void;
  setOperationInProgress: (op: string | null) => void;
}

export const useComposeStore = create<ComposeStore>((set) => ({
  document: null,
  activeFile: null,
  loading: false,
  operationInProgress: null,
  setDocument: (document) => set({ document }),
  setActiveFile: (activeFile) => set({ activeFile }),
  setLoading: (loading) => set({ loading }),
  setOperationInProgress: (operationInProgress) => set({ operationInProgress }),
}));
