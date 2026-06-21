import {
  LayoutDashboard, Box, Image, Network, HardDrive, Layers, Settings,
} from 'lucide-react';
import type { Page } from '../App';

interface SidebarProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

const NAV_ITEMS: { id: Page; label: string; icon: typeof LayoutDashboard; section?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'containers', label: 'Containers', icon: Box },
  { id: 'images', label: 'Imagens', icon: Image },
  { id: 'networks', label: 'Redes', icon: Network },
  { id: 'volumes', label: 'Volumes', icon: HardDrive },
  { id: 'compose', label: 'Compose', icon: Layers, section: 'COMPOSE MANAGER' },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  let lastSection: string | undefined;

  return (
    <aside className="w-52 flex-shrink-0 bg-sidebar-bg border-r border-panel-border flex flex-col">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-panel-border">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-accent-cyan" />
          <span className="text-sm font-bold tracking-wide text-accent-cyan">
            DOCKER STUDIO
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2">
        {NAV_ITEMS.map((item) => {
          const showSection = item.section && item.section !== lastSection;
          if (item.section) {
            lastSection = item.section;
          }
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <div key={item.id}>
              {showSection && (
                <div className="px-4 pt-5 pb-1">
                  <span className="text-[10px] font-bold tracking-widest text-accent-purple uppercase">
                    {item.section}
                  </span>
                </div>
              )}
              <button
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-sidebar-active text-accent-cyan border-l-2 border-accent-cyan'
                    : 'text-text-secondary hover:bg-sidebar-hover hover:text-text-primary border-l-2 border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-accent-cyan' : ''}`} />
                {item.label}
              </button>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-panel-border">
        <span className="text-[10px] text-text-muted">Docker Compose Studio v0.2.0</span>
      </div>
    </aside>
  );
}
