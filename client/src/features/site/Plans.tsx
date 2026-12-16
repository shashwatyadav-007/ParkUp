import { useLanguage } from '../../i18n/language';
import { Notice } from '../../components/Notice';
import { Section } from './parts';

/** Names only. Prices and limits are for the owner to decide. */
export function Plans() {
  const { m } = useLanguage();
  const { plans } = m.site;
  return (
    <Section heading={plans.heading}>
      <Notice tone="info">{plans.note}</Notice>
      <ul className="grid gap-4 sm:grid-cols-3">
        {plans.items.map(({ name, text }) => (
          <li key={name} className="border-brand bg-panel rounded-2xl border-t-4 p-6 shadow-sm">
            <h3 className="font-display text-2xl font-bold">{name}</h3>
            <p className="text-ink-muted mt-2">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
