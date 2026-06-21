import { useRef, useEffect, useMemo, useState } from 'react';

export function LogViewer({
  entries,
  filter,
}: {
  entries: { service: string; timestamp: string; message: string; level: string }[];
  filter: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const filtered = useMemo(() => {
    if (!filter) {
      return entries;
    }
    const lower = filter.toLowerCase();
    return entries.filter((e) => e.message.toLowerCase().includes(lower));
  }, [entries, filter]);

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [filtered.length, autoScroll]);

  const handleScroll = () => {
    if (!containerRef.current) {
      return;
    }
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    setAutoScroll(scrollHeight - scrollTop - clientHeight < 50);
  };

  if (filtered.length === 0) {
    return (
      <div className="flex items-center justify-center h-full opacity-50 text-sm">
        {entries.length === 0 ? 'No logs yet. Select a service to start streaming.' : 'No matching logs.'}
      </div>
    );
  }

  return (
    <div className="relative h-full">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-auto font-mono text-xs leading-5"
      >
        {filtered.map((entry, i) => (
          <div key={i} className={`px-2 py-0.5 hover:bg-vscode-list-hover ${getLevelClass(entry.level)}`}>
            <span className="opacity-40 mr-2">
              {formatTimestamp(entry.timestamp)}
            </span>
            <span>{entry.message}</span>
          </div>
        ))}
      </div>

      {!autoScroll && (
        <button
          onClick={() => {
            setAutoScroll(true);
            if (containerRef.current) {
              containerRef.current.scrollTop = containerRef.current.scrollHeight;
            }
          }}
          className="absolute bottom-4 right-4 px-3 py-1 text-xs rounded bg-vscode-button-bg text-vscode-button-fg shadow"
        >
          ↓ Scroll to bottom
        </button>
      )}
    </div>
  );
}

function getLevelClass(level: string): string {
  switch (level) {
    case 'error':
      return 'text-red-400';
    case 'warn':
      return 'text-yellow-400';
    case 'debug':
      return 'opacity-60';
    default:
      return '';
  }
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString();
  } catch {
    return ts;
  }
}
