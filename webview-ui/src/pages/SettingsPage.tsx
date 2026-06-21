import { useState } from 'react';
import { Save } from 'lucide-react';
import { useVsCode } from '../hooks/useVsCode';

export function SettingsPage() {
  const { postMessage } = useVsCode();
  const [composeCmd, setComposeCmd] = useState('docker compose');
  const [pollInterval, setPollInterval] = useState(2000);
  const [logBuffer, setLogBuffer] = useState(5000);
  const [autoDetect, setAutoDetect] = useState(true);
  const [registryUrl, setRegistryUrl] = useState('');

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <h1 className="text-lg font-bold text-text-primary">Configurações</h1>

      <Section title="Docker">
        <Field label="Compose Command" hint="Comando para executar Docker Compose">
          <input
            type="text"
            value={composeCmd}
            onChange={(e) => setComposeCmd(e.target.value)}
            className="input-field"
          />
        </Field>
        <Field label="Polling Interval (ms)" hint="Intervalo de atualização de status">
          <input
            type="number"
            value={pollInterval}
            onChange={(e) => setPollInterval(Number(e.target.value))}
            min={500}
            step={500}
            className="input-field w-32"
          />
        </Field>
        <Field label="Log Buffer Size" hint="Máximo de entradas de log por serviço">
          <input
            type="number"
            value={logBuffer}
            onChange={(e) => setLogBuffer(Number(e.target.value))}
            min={100}
            step={100}
            className="input-field w-32"
          />
        </Field>
        <Field label="Auto-detect Compose Files" hint="Detectar automaticamente arquivos compose no workspace">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoDetect}
              onChange={(e) => setAutoDetect(e.target.checked)}
              className="w-4 h-4 rounded accent-accent-cyan"
            />
            <span className="text-sm text-text-secondary">Ativado</span>
          </label>
        </Field>
      </Section>

      <Section title="Registry">
        <Field label="Registry URL" hint="URL do registry privado (deixe vazio para Docker Hub)">
          <input
            type="text"
            value={registryUrl}
            onChange={(e) => setRegistryUrl(e.target.value)}
            placeholder="ex: myregistry.azurecr.io"
            className="input-field"
          />
        </Field>
      </Section>

      <div className="pt-2">
        <button
          onClick={() => {
            postMessage('settings:save', {
              composeCommand: composeCmd,
              pollingInterval: pollInterval,
              logBufferSize: logBuffer,
              autoDetectFiles: autoDetect,
              registryUrl,
            });
          }}
          className="px-4 py-2 text-sm rounded-md bg-accent-cyan text-panel-bg font-medium hover:bg-accent-cyan/90 transition-colors flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Salvar Configurações
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-panel-border bg-panel-card p-5 space-y-4">
      <h2 className="text-sm font-bold text-accent-cyan uppercase tracking-wider">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-text-primary">{label}</label>
      <p className="text-xs text-text-muted">{hint}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}
