import { useState } from 'react';
import { useExtensionMessages } from './hooks/useExtensionMessages';
import { Sidebar } from './components/Sidebar';
import { ComposePage } from './pages/ComposePage';
import { SettingsPage } from './pages/SettingsPage';

export type Page = 'compose' | 'settings';

function App() {
  const [activePage, setActivePage] = useState<Page>('compose');
  useExtensionMessages();

  return (
    <div className="flex h-screen bg-panel-bg text-text-primary overflow-hidden">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 overflow-auto">
        {activePage === 'compose' && <ComposePage />}
        {activePage === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default App;
