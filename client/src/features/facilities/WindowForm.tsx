import { control, Field } from '../../components/Field';
import { useLanguage } from '../../i18n/language';
import { DURATIONS, START_TIMES, type WindowChoice } from './windowChoice';

interface WindowFormProps {
  choice: WindowChoice;
  /** The earliest date to offer. */
  firstDate: string;
  onChange: (choice: WindowChoice) => void;
}

export function WindowForm({ choice, firstDate, onChange }: WindowFormProps) {
  const { m } = useLanguage();
  return (
    <fieldset>
      <legend className="sr-only">{m.window.legend}</legend>
      <div className="flex flex-wrap gap-4">
        <Field label={m.window.date}>
          <input
            type="date"
            className={control}
            value={choice.date}
            min={firstDate}
            onChange={(event) => {
              onChange({ ...choice, date: event.target.value });
            }}
          />
        </Field>
        <Field label={m.window.from}>
          <select
            className={control}
            value={choice.time}
            onChange={(event) => {
              onChange({ ...choice, time: event.target.value });
            }}
          >
            {START_TIMES.map((time) => (
              <option key={time}>{time}</option>
            ))}
          </select>
        </Field>
        <Field label={m.window.for}>
          <select
            className={control}
            value={choice.minutes}
            onChange={(event) => {
              onChange({ ...choice, minutes: Number(event.target.value) });
            }}
          >
            {DURATIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {m.window.minutes(minutes)}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </fieldset>
  );
}
