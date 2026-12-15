import type { ServerStatus } from './serverStatus';

type Tone = 'ok' | 'warning' | 'danger' | 'neutral';

interface Row {
  text: string;
  tone: Tone;
}

interface Content {
  summary: string;
  server: Row;
  database: Row;
}

const unknown: Row = { text: 'Unknown', tone: 'neutral' };

// Typed by every status, so that adding one without its wording fails to compile.
const contents: Record<ServerStatus | 'loading', Content> = {
  loading: {
    summary: 'Checking the server…',
    server: { text: 'Checking', tone: 'neutral' },
    database: { text: 'Checking', tone: 'neutral' },
  },
  ready: {
    summary: 'Everything is working.',
    server: { text: 'Running', tone: 'ok' },
    database: { text: 'Connected', tone: 'ok' },
  },
  databaseUnavailable: {
    summary: 'The server is running but cannot use its database.',
    server: { text: 'Running', tone: 'ok' },
    database: { text: 'Unavailable', tone: 'danger' },
  },
  serverUnreachable: {
    summary: 'The server did not answer. Check that it is running.',
    server: { text: 'Unreachable', tone: 'danger' },
    database: unknown,
  },
  unexpectedResponse: {
    summary: 'Something answered, but not as the ParkUp server should.',
    server: { text: 'Unexpected answer', tone: 'warning' },
    database: unknown,
  },
};

// The symbol repeats what the text says, so that nothing depends on colour alone.
const tones: Record<Tone, { className: string; symbol: string }> = {
  ok: { className: 'text-ok', symbol: '✓' },
  warning: { className: 'text-warning', symbol: '!' },
  danger: { className: 'text-danger', symbol: '✕' },
  neutral: { className: 'text-ink-muted', symbol: '…' },
};

function StatusRow({ label, row }: { label: string; row: Row }) {
  const { className, symbol } = tones[row.tone];
  return (
    <div className="border-line flex justify-between gap-4 border-t py-3">
      <dt>{label}</dt>
      <dd className={`font-semibold ${className}`}>
        <span aria-hidden="true">{symbol} </span>
        {row.text}
      </dd>
    </div>
  );
}

interface StatusPanelProps {
  status: ServerStatus | 'loading';
  onCheckNow: () => void;
}

export function StatusPanel({ status, onCheckNow }: StatusPanelProps) {
  const { summary, server, database } = contents[status];
  return (
    <section
      aria-labelledby="status-heading"
      className="border-line bg-panel rounded-lg border p-5 shadow-sm"
    >
      <h2 id="status-heading" className="text-xl font-semibold">
        System status
      </h2>
      <p role="status" className="text-ink-muted mt-1 mb-4">
        {summary}
      </p>
      <dl>
        <StatusRow label="Server" row={server} />
        <StatusRow label="Database" row={database} />
      </dl>
      {/* Never disabled: that would take keyboard focus away while checking. */}
      <button
        type="button"
        onClick={onCheckNow}
        className="bg-brand focus-visible:outline-brand mt-4 min-h-11 rounded-md px-4 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Check again
      </button>
    </section>
  );
}
