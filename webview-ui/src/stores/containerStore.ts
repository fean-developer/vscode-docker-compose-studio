import { create } from 'zustand';
import type { ContainerInfo } from '../types';

interface ContainerStore {
  containers: ContainerInfo[];
  loading: boolean;
  setContainers: (containers: ContainerInfo[]) => void;
  setLoading: (loading: boolean) => void;
}

export const useContainerStore = create<ContainerStore>((set) => ({
  containers: [],
  loading: false,
  setContainers: (containers) => set({ containers }),
  setLoading: (loading) => set({ loading }),
}));
