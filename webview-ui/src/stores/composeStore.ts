import { create } from 'zustand';
import type { ComposeDocument, ServiceDefinition } from '../types';

interface ComposeStore {
  document: ComposeDocument | null;
  activeFile: string | null;
  rawYaml: string;
  composeFiles: string[];
  loading: boolean;
  operationInProgress: string | null;
  setDocument: (doc: ComposeDocument) => void;
  setActiveFile: (file: string | null) => void;
  setRawYaml: (rawYaml: string) => void;
  setComposeFiles: (files: string[]) => void;
  setLoading: (loading: boolean) => void;
  setOperationInProgress: (op: string | null) => void;
}

export const useComposeStore = create<ComposeStore>((set) => ({
  document: null,
  activeFile: null,
  rawYaml: '',
  composeFiles: [],
  loading: false,
  operationInProgress: null,
  setDocument: (document) => set({ document }),
  setActiveFile: (activeFile) => set({ activeFile }),
  setRawYaml: (rawYaml) => set({ rawYaml }),
  setComposeFiles: (composeFiles) => set({ composeFiles }),
  setLoading: (loading) => set({ loading }),
  setOperationInProgress: (operationInProgress) => set({ operationInProgress }),
}));
