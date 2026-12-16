import { QrCode } from '../../components/QrCode';
import { useLanguage } from '../../i18n/language';

export function BookingReference({ reference }: { reference: string }) {
  const { m } = useLanguage();
  return (
    <div className="flex flex-col gap-2">
      <p>
        {m.booking.reference}: <strong className="font-mono text-lg">{reference}</strong>
      </p>
      <QrCode text={reference} label={m.booking.qrLabel(reference)} />
      <p className="text-ink-muted text-sm">{m.booking.qrNote}</p>
    </div>
  );
}
