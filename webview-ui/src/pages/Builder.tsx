import { useState } from 'react';
import { useComposeStore } from '../stores/composeStore';
import { useVsCode } from '../hooks/useVsCode';
import { ServiceForm } from '../components/ServiceForm';
import type { ServiceDefinition } from '../types';

interface ServiceFormData {
  name: string;
  image: string;
  ports: string[];
  volumes: string[];
  environment: { key: string; value: string }[];
}

export function Builder() {
  const document = useComposeStore((s) => s.document);
  const { postMessage } = useVsCode();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const services = document?.services ?? {};

  const handleAddService = (data: ServiceFormData) => {
    const definition: ServiceDefinition = {
      image: data.image,
    };
    if (data.ports.length > 0) {
      definition.ports = data.ports;
    }
    if (data.volumes.length > 0) {
      definition.volumes = data.volumes;
    }
    if (data.environment.length > 0) {
      definition.environment = Object.fromEntries(
        data.environment.map((e) => [e.key, e.value])
      );
    }
    postMessage('service:add', { name: data.name, ...definition });
    setAdding(false);
  };

  const handleUpdateService = (data: ServiceFormData) => {
    const definition: Partial<ServiceDefinition> = {
      image: data.image,
      ports: data.ports.length > 0 ? data.ports : undefined,
      volumes: data.volumes.length > 0 ? data.volumes : undefined,
      environment:
        data.environment.length > 0
          ? Object.fromEntries(data.environment.map((e) => [e.key, e.value]))
          : undefined,
    };
    postMessage('service:update', { name: data.name, changes: definition });
    setEditing(null);
  };

  const handleRemoveService = (name: string) => {
    postMessage('service:remove', { name });
  };

  const serviceToFormData = (name: string, def: ServiceDefinition): ServiceFormData => {
    let envEntries: { key: string; value: string }[] = [];
    if (Array.isArray(def.environment)) {
      envEntries = def.environment.map((e) => {
        const [key, ...rest] = String(e).split('=');
        return { key, value: rest.join('=') };
      });
    } else if (def.environment && typeof def.environment === 'object') {
      envEntries = Object.entries(def.environment).map(([key, value]) => ({ key, value }));
    }

    return {
      name,
      image: def.image ?? '',
      ports: def.ports?.length ? def.ports : [''],
      volumes: def.volumes?.length ? def.volumes : [''],
      environment: envEntries.length > 0 ? envEntries : [{ key: '', value: '' }],
    };
  };

  // Show form for adding
  if (adding) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4">Add New Service</h2>
        <ServiceForm onSave={handleAddService} onCancel={() => setAdding(false)} />
      </div>
    );
  }

  // Show form for editing
  if (editing && services[editing]) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4">Edit Service: {editing}</h2>
        <ServiceForm
          initial={serviceToFormData(editing, services[editing])}
          onSave={handleUpdateService}
          onCancel={() => setEditing(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Visual Builder</h2>
        <button
          onClick={() => setAdding(true)}
          className="px-3 py-1.5 text-sm rounded bg-vscode-button-bg text-vscode-button-fg hover:bg-vscode-button-hover"
        >
          + Add Service
        </button>
      </div>

      {Object.keys(services).length === 0 ? (
        <div className="text-center py-8 opacity-50">
          <p>No services defined yet.</p>
          <p className="text-sm mt-1">Click "Add Service" to create your first service.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {Object.entries(services).map(([name, def]) => (
            <div key={name} className="flex items-center justify-between px-3 py-2 border border-vscode-border rounded">
              <div>
                <span className="font-medium">{name}</span>
                <span className="ml-2 text-xs opacity-50">{def.image ?? 'build'}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(name)}
                  className="px-2 py-1 text-xs rounded bg-vscode-input-bg hover:bg-vscode-list-hover"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleRemoveService(name)}
                  className="px-2 py-1 text-xs rounded text-red-400 hover:bg-red-900/30"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* YAML Preview */}
      {Object.keys(services).length > 0 && (
        <div>
          <h3 className="text-sm font-medium opacity-80 mb-2">YAML Preview</h3>
          <pre className="p-3 text-xs bg-vscode-input-bg rounded overflow-auto max-h-64 font-mono">
            {generateYamlPreview(services)}
          </pre>
        </div>
      )}
    </div>
  );
}

function generateYamlPreview(services: Record<string, ServiceDefinition>): string {
  let yaml = 'services:\n';
  for (const [name, def] of Object.entries(services)) {
    yaml += `  ${name}:\n`;
    if (def.image) {
      yaml += `    image: ${def.image}\n`;
    }
    if (def.ports?.length) {
      yaml += '    ports:\n';
      for (const port of def.ports) {
        yaml += `      - "${port}"\n`;
      }
    }
    if (def.volumes?.length) {
      yaml += '    volumes:\n';
      for (const vol of def.volumes) {
        yaml += `      - "${vol}"\n`;
      }
    }
    if (def.environment) {
      yaml += '    environment:\n';
      if (Array.isArray(def.environment)) {
        for (const env of def.environment) {
          yaml += `      - ${env}\n`;
        }
      } else {
        for (const [key, val] of Object.entries(def.environment)) {
          yaml += `      ${key}: ${val}\n`;
        }
      }
    }
  }
  return yaml;
}
