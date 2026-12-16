import type { ReactNode } from 'react';

import { useLanguage } from '../../i18n/language';

interface Item {
  title: string;
  text: string;
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <h2 className="text-3xl font-bold">{heading}</h2>
      {children}
    </section>
  );
}

export function Cards({ items }: { items: Item[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ title, text }) => (
        <li key={title} className="border-line bg-panel rounded-2xl border p-6 shadow-sm">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-ink-muted mt-2">{text}</p>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: Item[] }) {
  return (
    <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ title, text }, index) => (
        <li key={title}>
          <span
            aria-hidden="true"
            className="bg-brand text-on-brand font-display flex size-11 items-center justify-center rounded-full text-xl font-bold"
          >
            {index + 1}
          </span>
          <h3 className="mt-3 text-lg font-semibold">{title}</h3>
          <p className="text-ink-muted mt-1">{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map(({ q, a }) => (
        <details key={q} className="border-line bg-panel rounded-xl border p-4">
          <summary className="focus-visible:outline-ink cursor-pointer font-semibold focus-visible:outline-2">
            {q}
          </summary>
          <p className="text-ink-muted mt-2">{a}</p>
        </details>
      ))}
    </div>
  );
}

/** The dark band that opens every page but the tools. */
export function PageHeader({ title, text, children }: Item & { children?: ReactNode }) {
  return (
    <div className="bg-dark text-on-dark">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12">
        <h1 className="max-w-3xl text-4xl font-bold">{title}</h1>
        <p className="text-on-dark-muted max-w-2xl text-lg">{text}</p>
        {children}
      </div>
    </div>
  );
}

export function StateBadge({ isReady }: { isReady: boolean }) {
  const { m } = useLanguage();
  return (
    <span
      className={`rounded px-2 py-1 text-sm font-semibold ${isReady ? 'bg-ok-soft text-ok' : 'bg-muted-soft text-ink-muted'}`}
    >
      {isReady ? m.site.available : m.site.planned}
    </span>
  );
}
