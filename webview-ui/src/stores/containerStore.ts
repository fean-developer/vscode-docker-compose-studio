import { create } from 'zustand';

export interface ContainerState {
  id: string;
  name: string;
  service: string;
  status: 'running' | 'stopped' | 'unhealthy' | 'restarting' | 'exited';
  ports: string[];
  image: string;
  uptime: string;
}

interface ContainerStore {
  containers: ContainerState[];
  loading: boolean;
  setContainers: (containers: ContainerState[]) => void;
  setLoading: (loading: boolean) => void;
}

export const useContainerStore = create<ContainerStore>((set) => ({
  containers: [],
  loading: false,
  setContainers: (containers) => set({ containers }),
  setLoading: (loading) => set({ loading }),
}));
