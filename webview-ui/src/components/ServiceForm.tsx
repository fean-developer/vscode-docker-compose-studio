import { useState } from 'react';

interface ServiceFormData {
  name: string;
  image: string;
  ports: string[];
  volumes: string[];
  environment: { key: string; value: string }[];
}

export function ServiceForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: ServiceFormData;
  onSave: (data: ServiceFormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<ServiceFormData>(
    initial ?? {
      name: '',
      image: '',
      ports: [''],
      volumes: [''],
      environment: [{ key: '', value: '' }],
    }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) {
      errs.name = 'Service name is required';
    }
    if (!form.image.trim()) {
      errs.image = 'Image is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = () => {
    if (!validate()) {
      return;
    }
    // Clean empty entries
    const cleaned: ServiceFormData = {
      ...form,
      ports: form.ports.filter((p) => p.trim()),
      volumes: form.volumes.filter((v) => v.trim()),
      environment: form.environment.filter((e) => e.key.trim()),
    };
    onSave(cleaned);
  };

  const addPort = () => setForm({ ...form, ports: [...form.ports, ''] });
  const removePort = (i: number) => setForm({ ...form, ports: form.ports.filter((_, idx) => idx !== i) });
  const updatePort = (i: number, val: string) => {
    const ports = [...form.ports];
    ports[i] = val;
    setForm({ ...form, ports });
  };

  const addVolume = () => setForm({ ...form, volumes: [...form.volumes, ''] });
  const removeVolume = (i: number) => setForm({ ...form, volumes: form.volumes.filter((_, idx) => idx !== i) });
  const updateVolume = (i: number, val: string) => {
    const volumes = [...form.volumes];
    volumes[i] = val;
    setForm({ ...form, volumes });
  };

  const addEnv = () => setForm({ ...form, environment: [...form.environment, { key: '', value: '' }] });
  const removeEnv = (i: number) =>
    setForm({ ...form, environment: form.environment.filter((_, idx) => idx !== i) });
  const updateEnv = (i: number, field: 'key' | 'value', val: string) => {
    const environment = [...form.environment];
    environment[i] = { ...environment[i], [field]: val };
    setForm({ ...form, environment });
  };

  return (
    <div className="space-y-4">
      {/* Name */}
      <Field label="Service Name" error={errors.name}>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. web"
          className="input-field"
        />
      </Field>

      {/* Image */}
      <Field label="Image" error={errors.image}>
        <input
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
          placeholder="e.g. nginx:latest"
          className="input-field"
        />
      </Field>

      {/* Ports */}
      <Field label="Ports">
        {form.ports.map((port, i) => (
          <div key={i} className="flex gap-2 mb-1">
            <input
              value={port}
              onChange={(e) => updatePort(i, e.target.value)}
              placeholder="8080:80"
              className="input-field flex-1"
            />
            <button onClick={() => removePort(i)} className="text-xs opacity-50 hover:opacity-100">
              ✕
            </button>
          </div>
        ))}
        <button onClick={addPort} className="text-xs text-vscode-button-bg hover:underline">
          + Add port
        </button>
      </Field>

      {/* Volumes */}
      <Field label="Volumes">
        {form.volumes.map((vol, i) => (
          <div key={i} className="flex gap-2 mb-1">
            <input
              value={vol}
              onChange={(e) => updateVolume(i, e.target.value)}
              placeholder="./data:/app/data"
              className="input-field flex-1"
            />
            <button onClick={() => removeVolume(i)} className="text-xs opacity-50 hover:opacity-100">
              ✕
            </button>
          </div>
        ))}
        <button onClick={addVolume} className="text-xs text-vscode-button-bg hover:underline">
          + Add volume
        </button>
      </Field>

      {/* Environment */}
      <Field label="Environment Variables">
        {form.environment.map((env, i) => (
          <div key={i} className="flex gap-2 mb-1">
            <input
              value={env.key}
              onChange={(e) => updateEnv(i, 'key', e.target.value)}
              placeholder="KEY"
              className="input-field w-1/3"
            />
            <input
              value={env.value}
              onChange={(e) => updateEnv(i, 'value', e.target.value)}
              placeholder="value"
              className="input-field flex-1"
            />
            <button onClick={() => removeEnv(i)} className="text-xs opacity-50 hover:opacity-100">
              ✕
            </button>
          </div>
        ))}
        <button onClick={addEnv} className="text-xs text-vscode-button-bg hover:underline">
          + Add variable
        </button>
      </Field>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={handleSave}
          className="px-4 py-1.5 text-sm rounded bg-vscode-button-bg text-vscode-button-fg hover:bg-vscode-button-hover"
        >
          Save Service
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-1.5 text-sm rounded bg-vscode-input-bg hover:bg-vscode-list-hover"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-0.5">{error}</p>}
    </div>
  );
}
