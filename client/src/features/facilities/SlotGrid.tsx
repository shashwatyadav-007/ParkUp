import { useLanguage } from '../../i18n/language';
import type { Slot } from './facilities';

// Each state has its own word and border as well as its colour.
const looks: Record<Slot['availability'], string> = {
  AVAILABLE: 'border-ok bg-ok-soft text-ok border-2',
  RESERVED: 'border-warning bg-warning-soft text-warning border-2 border-dashed',
  UNAVAILABLE: 'border-line bg-muted-soft text-ink-muted border-2 border-dotted',
};
const ORDER = ['AVAILABLE', 'RESERVED', 'UNAVAILABLE'] as const;

interface SlotGridProps {
  slots: Slot[];
  selectedId: string | undefined;
  onSelect: (slot: Slot) => void;
}

export function SlotGrid({ slots, selectedId, onSelect }: SlotGridProps) {
  const { m } = useLanguage();
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label={m.slots.legend} className="flex flex-wrap gap-2 text-sm">
        {ORDER.map((availability) => (
          <li
            key={availability}
            className={`rounded px-2 py-1 font-semibold ${looks[availability]}`}
          >
            {m.slots.availability[availability]}:{' '}
            {slots.filter((slot) => slot.availability === availability).length}
          </li>
        ))}
      </ul>
      <ul aria-label={m.slots.list} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {slots.map((slot) => {
          const isSelected = slot.id === selectedId;
          return (
            <li key={slot.id}>
              <button
                type="button"
                disabled={slot.availability !== 'AVAILABLE'}
                aria-pressed={isSelected}
                onClick={() => {
                  onSelect(slot);
                }}
                className={`focus-visible:outline-ink flex min-h-20 w-full flex-col items-center justify-center rounded-md p-2 focus-visible:outline-2 focus-visible:outline-offset-2 enabled:cursor-pointer disabled:cursor-not-allowed ${
                  isSelected
                    ? 'border-dark bg-brand border-2 text-on-brand'
                    : looks[slot.availability]
                }`}
              >
                <span className="text-lg font-bold">{slot.code}</span>
                <span className="text-sm">
                  {isSelected ? m.slots.selected : m.slots.availability[slot.availability]}
                </span>
                {slot.type !== 'STANDARD' && (
                  <span className="text-sm">{m.slots.types[slot.type]}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
