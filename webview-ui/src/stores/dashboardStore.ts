import { create } from 'zustand';
import type { DockerSystemInfo, DockerContainer, DockerImage, DockerNetwork, DockerVolume } from '../types';

interface DashboardStore {
  systemInfo: DockerSystemInfo | null;
  containers: DockerContainer[];
  images: DockerImage[];
  networks: DockerNetwork[];
  volumes: DockerVolume[];
  loading: boolean;
  setSystemInfo: (info: DockerSystemInfo) => void;
  setContainers: (c: DockerContainer[]) => void;
  setImages: (i: DockerImage[]) => void;
  setNetworks: (n: DockerNetwork[]) => void;
  setVolumes: (v: DockerVolume[]) => void;
  setLoading: (l: boolean) => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  systemInfo: null,
  containers: [],
  images: [],
  networks: [],
  volumes: [],
  loading: false,
  setSystemInfo: (systemInfo) => set({ systemInfo }),
  setContainers: (containers) => set({ containers }),
  setImages: (images) => set({ images }),
  setNetworks: (networks) => set({ networks }),
  setVolumes: (volumes) => set({ volumes }),
  setLoading: (loading) => set({ loading }),
}));
