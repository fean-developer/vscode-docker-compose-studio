import { useEffect, useState } from 'react';
import { KeyRound, LogOut, PlugZap, Save } from 'lucide-react';
import { useVsCode } from '../hooks/useVsCode';

type RegistryProvider = 'dockerhub' | 'acr' | 'ecr' | 'custom';
type RegistryAuthType = 'dockerCli' | 'basic' | 'bearer';

export function SettingsPage() {
  const { postMessage, onMessage } = useVsCode();
  const [composeCmd, setComposeCmd] = useState('docker compose');
  const [pollInterval, setPollInterval] = useState(2000);
  const [logBuffer, setLogBuffer] = useState(5000);
  const [autoDetect, setAutoDetect] = useState(true);
  const [registryUrl, setRegistryUrl] = useState('');
  const [registryProvider, setRegistryProvider] = useState<RegistryProvider>('dockerhub');
  const [registryAuthType, setRegistryAuthType] = useState<RegistryAuthType>('dockerCli');
  const [registryUsername, setRegistryUsername] = useState('');
  const [registrySecret, setRegistrySecret] = useState('');
  const [registryLoginWithDocker, setRegistryLoginWithDocker] = useState(true);
  const [hasRegistrySecret, setHasRegistrySecret] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

  useEffect(() => {
    postMessage('settings:get');
    return onMessage((message) => {
      if (message.command === 'settings:update') {
        const settings = message.payload as Partial<{
          composeCommand: string;
          pollingInterval: number;
          logBufferSize: number;
          autoDetectFiles: boolean;
          registryProvider: RegistryProvider;
          registryUrl: string;
          registryAuthType: RegistryAuthType;
          registryUsername: string;
          registryLoginWithDocker: boolean;
          hasRegistrySecret: boolean;
        }>;
        setComposeCmd(settings.composeCommand ?? 'docker compose');
        setPollInterval(settings.pollingInterval ?? 2000);
        setLogBuffer(settings.logBufferSize ?? 5000);
        setAutoDetect(settings.autoDetectFiles ?? true);
        setRegistryProvider(settings.registryProvider ?? 'dockerhub');
        setRegistryUrl(settings.registryUrl ?? '');
        setRegistryAuthType(settings.registryAuthType ?? 'dockerCli');
        setRegistryUsername(settings.registryUsername ?? '');
        setRegistryLoginWithDocker(settings.registryLoginWithDocker ?? true);
        setHasRegistrySecret(Boolean(settings.hasRegistrySecret));
        setRegistrySecret('');
      }
      if (message.command === 'settings:test:result') {
        setTesting(false);
        setTestResult(message.payload as { ok: boolean; message: string });
      }
    });
  }, [onMessage, postMessage]);

  const registryPayload = {
    registryProvider,
    registryUrl,
    registryAuthType,
    registryUsername,
    registrySecret,
    registryLoginWithDocker,
  };

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <h1 className="text-lg font-semibold text-text-primary">Configurações</h1>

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
              className="w-4 h-4 rounded"
            />
            <span className="text-sm text-text-secondary">Ativado</span>
          </label>
        </Field>
      </Section>

      <Section title="Registry">
        <Field label="Provider" hint="Escolha o tipo de registry privado que será usado nas buscas e pulls.">
          <select value={registryProvider} onChange={(e) => setRegistryProvider(e.target.value as RegistryProvider)} className="input-field">
            <option value="dockerhub">Docker Hub privado</option>
            <option value="acr">Azure Container Registry</option>
            <option value="ecr">Amazon ECR</option>
            <option value="custom">Registry custom</option>
          </select>
        </Field>
        <Field label="Registry URL" hint="Host do registry. Para Docker Hub pode ficar vazio; para ACR use myregistry.azurecr.io; para ECR use account.dkr.ecr.region.amazonaws.com.">
          <input
            type="text"
            value={registryUrl}
            onChange={(e) => setRegistryUrl(e.target.value)}
            placeholder="ex: myregistry.azurecr.io"
            className="input-field"
          />
        </Field>
        <Field label="Autenticação" hint="Docker CLI usa docker login; Basic/Bearer também adicionam credenciais nas consultas ao registry.">
          <select value={registryAuthType} onChange={(e) => setRegistryAuthType(e.target.value as RegistryAuthType)} className="input-field">
            <option value="dockerCli">Docker CLI / credencial local</option>
            <option value="basic">Usuário + senha/token</option>
            <option value="bearer">Bearer token</option>
          </select>
        </Field>
        {registryAuthType !== 'bearer' && (
          <Field label="Usuário" hint="Docker Hub: usuário. ACR: admin/SP username. ECR: AWS.">
            <input
              type="text"
              value={registryUsername}
              onChange={(e) => setRegistryUsername(e.target.value)}
              placeholder={registryProvider === 'ecr' ? 'AWS' : 'usuario'}
              className="input-field"
            />
          </Field>
        )}
        <Field label={registryAuthType === 'bearer' ? 'Bearer token' : 'Senha ou token'} hint="O segredo é salvo no SecretStorage do VS Code. Deixe vazio para manter o valor salvo anteriormente.">
          <input
            type="password"
            value={registrySecret}
            onChange={(e) => setRegistrySecret(e.target.value)}
            placeholder={registryProvider === 'ecr' ? 'token do aws ecr get-login-password' : 'token/senha'}
            autoComplete="current-password"
            className="input-field"
          />
          {hasRegistrySecret && !registrySecret && <div className="mt-1 text-[11px] text-accent-green">Segredo ja configurado no SecretStorage.</div>}
        </Field>
        <Field label="Docker login" hint="Executa docker login ao salvar para habilitar pull, compose up e build com imagens privadas.">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={registryLoginWithDocker}
              onChange={(e) => setRegistryLoginWithDocker(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm text-text-secondary">Autenticar também no Docker CLI</span>
          </label>
        </Field>
        <div className="rounded-md border border-panel-border bg-panel-bg px-3 py-2 text-xs text-text-secondary flex gap-2">
          <KeyRound className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
          <span>ACR pode usar usuário/senha admin ou service principal; ECR usa usuário AWS e token gerado por aws ecr get-login-password; Docker Hub privado usa usuário e access token.</span>
        </div>
        {testResult && (
          <div className={`rounded-md border px-3 py-2 text-xs ${testResult.ok ? 'border-accent-green text-accent-green' : 'border-accent-red text-accent-red'}`}>
            {testResult.message}
          </div>
        )}
      </Section>

      <div className="pt-2 flex flex-wrap gap-3">
        <button
          onClick={() => setShowDisconnectConfirm(true)}
          disabled={!hasRegistrySecret}
          className="px-4 py-2 rounded-md border border-accent-red text-accent-red hover:bg-panel-card-hover disabled:opacity-40 flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Desconectar registry
        </button>
        <button
          onClick={() => {
            setTesting(true);
            setTestResult(null);
            postMessage('settings:test', registryPayload);
          }}
          disabled={testing}
          className="px-4 py-2 rounded-md border border-panel-border hover:bg-panel-card-hover disabled:opacity-50 flex items-center gap-2"
        >
          <PlugZap className="w-4 h-4" />
          {testing ? 'Testando...' : 'Testar conexão'}
        </button>
        <button
          onClick={() => {
            postMessage('settings:save', {
              composeCommand: composeCmd,
              pollingInterval: pollInterval,
              logBufferSize: logBuffer,
              autoDetectFiles: autoDetect,
              ...registryPayload,
            });
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Salvar Configurações
        </button>
      </div>

      {showDisconnectConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4">
          <div className="w-full max-w-md rounded-md border border-panel-border bg-panel-card shadow-elevated">
            <div className="border-b border-panel-border px-5 py-4">
              <h2 className="text-base font-semibold text-text-primary">Desconectar registry?</h2>
              <p className="mt-2 text-sm text-text-secondary">
                Isso remove a autenticação salva. Ao desconectar, não será possível buscar imagens privadas relacionadas a esse registry até autenticar novamente.
              </p>
            </div>
            <div className="flex justify-end gap-3 px-5 py-4">
              <button onClick={() => setShowDisconnectConfirm(false)} className="px-4 py-2 rounded-md border border-panel-border hover:bg-panel-card-hover">
                Cancelar
              </button>
              <button
                onClick={() => {
                  setShowDisconnectConfirm(false);
                  setTestResult(null);
                  postMessage('settings:disconnect', registryPayload);
                }}
                className="px-4 py-2 rounded-md bg-accent-red text-white hover:opacity-90 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Desconectar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4">
      <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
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
