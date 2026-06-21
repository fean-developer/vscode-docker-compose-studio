import { create } from 'zustand';
import type { ComposeDocument, ServiceDefinition } from '../types';

interface ComposeStore {
  document: ComposeDocument | null;
  activeFile: string | null;
  rawYaml: string;
  composeFiles: string[];
  selectedDirectory: string;
  imageResults: { name: string; description?: string; source: string }[];
  loading: boolean;
  operationInProgress: string | null;
  setDocument: (doc: ComposeDocument) => void;
  setActiveFile: (file: string | null) => void;
  setRawYaml: (rawYaml: string) => void;
  setComposeFiles: (files: string[]) => void;
  setSelectedDirectory: (directory: string) => void;
  setImageResults: (results: { name: string; description?: string; source: string }[]) => void;
  setLoading: (loading: boolean) => void;
  setOperationInProgress: (op: string | null) => void;
}

export const useComposeStore = create<ComposeStore>((set) => ({
  document: null,
  activeFile: null,
  rawYaml: '',
  composeFiles: [],
  selectedDirectory: '.',
  imageResults: [],
  loading: false,
  operationInProgress: null,
  setDocument: (document) => set({ document }),
  setActiveFile: (activeFile) => set({ activeFile }),
  setRawYaml: (rawYaml) => set({ rawYaml }),
  setComposeFiles: (composeFiles) => set({ composeFiles }),
  setSelectedDirectory: (selectedDirectory) => set({ selectedDirectory }),
  setImageResults: (imageResults) => set({ imageResults }),
  setLoading: (loading) => set({ loading }),
  setOperationInProgress: (operationInProgress) => set({ operationInProgress }),
}));
