import { useState, useEffect } from 'react';
import { useExtensionMessages } from './hooks/useExtensionMessages';
import { useVsCode } from './hooks/useVsCode';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { ContainersPage } from './pages/ContainersPage';
import { ImagesPage } from './pages/ImagesPage';
import { NetworksPage } from './pages/NetworksPage';
import { VolumesPage } from './pages/VolumesPage';
import { ComposePage } from './pages/ComposePage';
import { SettingsPage } from './pages/SettingsPage';

export type Page = 'dashboard' | 'containers' | 'images' | 'networks' | 'volumes' | 'compose' | 'settings';

function App() {
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const { postMessage } = useVsCode();
  useExtensionMessages();

  // Request dashboard data on mount with a small delay to ensure message handlers are registered
  useEffect(() => {
    const timer = setTimeout(() => {
      postMessage('dashboard:get');
    }, 100);
    return () => clearTimeout(timer);
  }, [postMessage]);

  return (
    <div className="flex h-screen bg-panel-bg text-text-primary overflow-hidden">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 overflow-auto">
        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'containers' && <ContainersPage />}
        {activePage === 'images' && <ImagesPage />}
        {activePage === 'networks' && <NetworksPage />}
        {activePage === 'volumes' && <VolumesPage />}
        {activePage === 'compose' && <ComposePage />}
        {activePage === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default App;
