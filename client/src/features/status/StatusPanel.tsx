import type { Messages } from '../../i18n/en';
import { useLanguage } from '../../i18n/language';
import type { ServerStatus } from './serverStatus';

type Tone = 'ok' | 'warning' | 'danger' | 'neutral';

interface Row {
  text: keyof Messages['status']['values'];
  tone: Tone;
}

const unknown: Row = { text: 'unknown', tone: 'neutral' };

// Typed by every status, so that adding one without its content fails to compile.
const contents: Record<ServerStatus | 'loading', { server: Row; database: Row }> = {
  loading: {
    server: { text: 'checking', tone: 'neutral' },
    database: { text: 'checking', tone: 'neutral' },
  },
  ready: {
    server: { text: 'running', tone: 'ok' },
    database: { text: 'connected', tone: 'ok' },
  },
  databaseUnavailable: {
    server: { text: 'running', tone: 'ok' },
    database: { text: 'unavailable', tone: 'danger' },
  },
  serverUnreachable: { server: { text: 'unreachable', tone: 'danger' }, database: unknown },
  unexpectedResponse: { server: { text: 'unexpected', tone: 'warning' }, database: unknown },
};

// The symbol repeats what the text says, so that nothing depends on colour alone.
const tones: Record<Tone, { className: string; symbol: string }> = {
  ok: { className: 'text-ok', symbol: '✓' },
  warning: { className: 'text-warning', symbol: '!' },
  danger: { className: 'text-danger', symbol: '✕' },
  neutral: { className: 'text-ink-muted', symbol: '…' },
};

function StatusRow({ label, row }: { label: string; row: Row }) {
  const { m } = useLanguage();
  const { className, symbol } = tones[row.tone];
  return (
    <div className="border-line flex justify-between gap-4 border-t py-3">
      <dt>{label}</dt>
      <dd className={`font-semibold ${className}`}>
        <span aria-hidden="true">{symbol} </span>
        {m.status.values[row.text]}
      </dd>
    </div>
  );
}

interface StatusPanelProps {
  status: ServerStatus | 'loading';
  onCheckNow: () => void;
}

export function StatusPanel({ status, onCheckNow }: StatusPanelProps) {
  const { m } = useLanguage();
  const { server, database } = contents[status];
  return (
    <section
      aria-labelledby="status-heading"
      className="border-line bg-panel rounded-lg border p-5 shadow-sm"
    >
      <h1 id="status-heading" className="text-3xl font-bold">
        {m.status.heading}
      </h1>
      <p role="status" className="text-ink-muted mt-1 mb-4">
        {m.status.summaries[status]}
      </p>
      <dl>
        <StatusRow label={m.status.server} row={server} />
        <StatusRow label={m.status.database} row={database} />
      </dl>
      {/* Never disabled: that would take keyboard focus away while checking. */}
      <button
        type="button"
        onClick={onCheckNow}
        className="bg-brand focus-visible:outline-ink mt-4 min-h-11 rounded-md px-4 font-semibold text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {m.status.checkAgain}
      </button>
    </section>
  );
}
