import { useState } from 'react';
import { useExtensionMessages } from './hooks/useExtensionMessages';

type Tab = 'overview' | 'services' | 'logs' | 'builder';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'services', label: 'Services', icon: '🧱' },
  { id: 'logs', label: 'Logs', icon: '📜' },
  { id: 'builder', label: 'Builder', icon: '🔧' },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  useExtensionMessages();

  return (
    <div className="flex flex-col h-screen bg-vscode-bg text-vscode-fg">
      {/* Tab Bar */}
      <div className="flex border-b border-vscode-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-vscode-button-bg text-vscode-fg'
                : 'text-vscode-fg opacity-60 hover:opacity-100'
            }`}
          >
            <span className="mr-1.5">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'overview' && <PlaceholderPage name="Overview" />}
        {activeTab === 'services' && <PlaceholderPage name="Services" />}
        {activeTab === 'logs' && <PlaceholderPage name="Logs" />}
        {activeTab === 'builder' && <PlaceholderPage name="Builder" />}
      </div>
    </div>
  );
}

function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-center h-full opacity-50">
      <p>{name} — coming soon</p>
    </div>
  );
}

export default App;
