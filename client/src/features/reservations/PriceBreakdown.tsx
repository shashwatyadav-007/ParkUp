import { useLanguage } from '../../i18n/language';
import type { Price } from '../facilities/facilities';

export function PriceBreakdown({ price }: { price: Price }) {
  const { m, format } = useLanguage();
  return (
    <div>
      <h3 className="font-semibold">{m.price.heading}</h3>
      <dl>
        {price.lines.map(({ kind, minutes, ratePaise, amountPaise }) => (
          <div key={kind} className="flex justify-between gap-4 py-1">
            <dt>{m.price.kinds[kind](m.window.minutes(minutes), format.money(ratePaise))}</dt>
            <dd className="whitespace-nowrap">{format.money(amountPaise)}</dd>
          </div>
        ))}
        <div className="border-line flex justify-between gap-4 border-t py-2 font-bold">
          <dt>{m.price.total}</dt>
          <dd className="whitespace-nowrap">{format.money(price.totalPaise)}</dd>
        </div>
      </dl>
      <p className="text-ink-muted text-sm">{m.price.noPayment}</p>
    </div>
  );
}
