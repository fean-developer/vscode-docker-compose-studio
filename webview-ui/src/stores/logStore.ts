import { create } from 'zustand';
import type { LogEntry } from '../types';

interface LogStore {
  activeService: string | null;
  entries: LogEntry[];
  filter: string;
  setActiveService: (service: string | null) => void;
  addEntry: (entry: LogEntry) => void;
  setEntries: (entries: LogEntry[]) => void;
  setFilter: (filter: string) => void;
  clearEntries: () => void;
}

const MAX_ENTRIES = 5000;

export const useLogStore = create<LogStore>((set) => ({
  activeService: null,
  entries: [],
  filter: '',
  setActiveService: (activeService) => set({ activeService }),
  addEntry: (entry) =>
    set((state) => {
      const entries = [...state.entries, entry];
      if (entries.length > MAX_ENTRIES) {
        entries.splice(0, entries.length - MAX_ENTRIES);
      }
      return { entries };
    }),
  setEntries: (entries) => set({ entries }),
  setFilter: (filter) => set({ filter }),
  clearEntries: () => set({ entries: [] }),
}));
