import { useEffect } from 'react';
import { Box, Image, HardDrive, Network, Server, Cpu, MemoryStick, MonitorDot } from 'lucide-react';
import { useDashboardStore } from '../stores/dashboardStore';
import { useVsCode } from '../hooks/useVsCode';

export function Dashboard() {
  const { postMessage } = useVsCode();
  const systemInfo = useDashboardStore((s) => s.systemInfo);
  const containers = useDashboardStore((s) => s.containers);
  const images = useDashboardStore((s) => s.images);
  const networks = useDashboardStore((s) => s.networks);
  const volumes = useDashboardStore((s) => s.volumes);

  useEffect(() => {
    postMessage('dashboard:get');
  }, [postMessage]);

  const running = containers.filter((c) => c.state === 'running').length;
  const stopped = containers.length - running;
  const totalImageSize = images.reduce((acc, img) => {
    const match = img.size.match(/([\d.]+)\s*(GB|MB|KB)/i);
    if (match) {
      const val = parseFloat(match[1]);
      const unit = match[2].toUpperCase();
      if (unit === 'GB') { return acc + val * 1024; }
      if (unit === 'MB') { return acc + val; }
      if (unit === 'KB') { return acc + val / 1024; }
    }
    return acc;
  }, 0);
  const sizeLabel = totalImageSize >= 1024
    ? (totalImageSize / 1024).toFixed(2) + ' GB'
    : totalImageSize.toFixed(0) + ' MB';

  return (
    <div className="p-6 space-y-6">
      {/* Node Info */}
      <section className="card">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-4">
          <Server className="w-4 h-4 text-accent-blue" />
          Node Info
        </h2>
        {systemInfo ? (
          <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
            <InfoRow label="Hostname" value={systemInfo.hostname} />
            <InfoRow label="Docker Version" value={systemInfo.dockerVersion} />
            <InfoRow label="API Version" value={systemInfo.apiVersion} />
            <InfoRow label="OS" value={systemInfo.os} />
            <InfoRow label="Arquitetura" value={systemInfo.architecture} />
            <InfoRow label="CPUs" value={String(systemInfo.cpus)} icon={<Cpu className="w-3 h-3 text-accent-green inline mr-1" />} />
            <InfoRow label="Memória" value={systemInfo.memory} icon={<MemoryStick className="w-3 h-3 text-accent-purple inline mr-1" />} />
          </div>
        ) : (
          <div className="text-text-secondary text-sm animate-pulse">Carregando informações do Docker...</div>
        )}
      </section>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <SummaryCard
          icon={<Box className="w-7 h-7 text-accent-orange" />}
          count={containers.length}
          label="Containers"
          details={[
            { text: `${running} em execução`, color: 'text-accent-green', dot: true },
            ...(stopped > 0 ? [{ text: `${stopped} parados`, color: 'text-accent-red', dot: true }] : []),
          ]}
        />
        <SummaryCard
          icon={<Image className="w-7 h-7 text-accent-blue" />}
          count={images.length}
          label="Imagens"
          details={[{ text: sizeLabel, color: 'text-text-secondary' }]}
        />
        <SummaryCard
          icon={<HardDrive className="w-7 h-7 text-text-secondary" />}
          count={volumes.length}
          label="Volumes"
          details={[]}
        />
        <SummaryCard
          icon={<Network className="w-7 h-7 text-accent-purple" />}
          count={networks.length}
          label="Redes"
          details={[]}
        />
      </div>

      {/* Recent Containers */}
      {containers.length > 0 && (
        <section className="card">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-4">
            <MonitorDot className="w-4 h-4 text-accent-blue" />
            Containers Recentes
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-muted text-left text-xs uppercase tracking-wider">
                  <th className="pb-2 pr-4">Nome</th>
                  <th className="pb-2 pr-4">Imagem</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2">Ports</th>
                </tr>
              </thead>
              <tbody>
                {containers.slice(0, 8).map((c) => (
                  <tr key={c.id} className="border-t border-panel-border hover:bg-panel-card-hover transition-colors">
                    <td className="py-2 pr-4 text-text-primary">{c.name}</td>
                    <td className="py-2 pr-4 text-text-secondary font-mono text-xs">{c.image}</td>
                    <td className="py-2 pr-4">
                      <StatusDot state={c.state} label={c.status} />
                    </td>
                    <td className="py-2 text-text-muted text-xs font-mono">{c.ports || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex justify-between py-1">
      <span className="text-text-muted">{label}</span>
      <span className="text-text-primary font-mono text-xs">{icon}{value}</span>
    </div>
  );
}

interface SummaryCardProps {
  icon: React.ReactNode;
  count: number;
  label: string;
  details: { text: string; color: string; dot?: boolean }[];
}

function SummaryCard({ icon, count, label, details }: SummaryCardProps) {
  return (
    <div className="card flex items-start gap-4">
      <div className="mt-1">{icon}</div>
      <div>
        <div className="text-2xl font-bold text-text-primary">{count}</div>
        <div className="text-xs font-medium tracking-wider text-text-secondary uppercase mt-0.5">{label}</div>
        {details.map((d, i) => (
          <div key={i} className={`text-xs mt-1 ${d.color}`}>
            {d.dot && <span className="inline-block w-1.5 h-1.5 rounded-full bg-current mr-1.5 align-middle" />}
            {d.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusDot({ state, label }: { state: string; label: string }) {
  const colors: Record<string, string> = {
    running: 'bg-accent-green',
    stopped: 'bg-text-muted',
    exited: 'bg-accent-red',
    unhealthy: 'bg-accent-orange',
    starting: 'bg-accent-purple',
    stopping: 'bg-accent-purple',
    restarting: 'bg-accent-purple',
  };
  const dotColor = colors[state] || 'bg-text-muted';
  const truncated = label.length > 20 ? label.substring(0, 20) + '...' : label;
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block w-2 h-2 rounded-full ${dotColor}`} />
      <span className="text-text-secondary text-xs">{truncated}</span>
    </span>
  );
}
