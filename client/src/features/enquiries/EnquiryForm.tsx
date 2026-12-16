import { useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useLanguage } from '../../i18n/language';
import { sendEnquiry, type Topic } from './enquiries';

interface EnquiryFormProps {
  topic: Topic;
  heading: string;
  /** The question that the message should answer. */
  messageLabel: string;
}

export function EnquiryForm({ topic, heading, messageLabel }: EnquiryFormProps) {
  const { m, errorText } = useLanguage();
  const labels = m.site.enquiry;
  const [values, setValues] = useState({ name: '', email: '', phone: '', message: '' });
  const [isSent, setIsSent] = useState(false);
  const { isBusy, error, run } = useAction();

  async function send() {
    const { phone, ...required } = values;
    const enquiry = { topic, ...required, ...(phone.trim() && { phone }) };
    setIsSent(await run(() => sendEnquiry(enquiry)));
  }
  const inputs = [
    { key: 'name', type: 'text', autoComplete: 'name', maxLength: 80 },
    { key: 'email', type: 'email', autoComplete: 'email', maxLength: 200 },
    { key: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 20 },
  ] as const;

  if (isSent) return <Notice tone="success">{labels.sent}</Notice>;
  return (
    <form
      aria-label={heading}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      {inputs.map(({ key, ...props }) => (
        <Field key={key} label={labels[key]}>
          <input
            {...props}
            required={key !== 'phone'}
            className={control}
            value={values[key]}
            onChange={(event) => {
              setValues({ ...values, [key]: event.target.value });
            }}
          />
        </Field>
      ))}
      <Field label={messageLabel}>
        <textarea
          required
          rows={5}
          maxLength={2_000}
          className={`${control} py-2`}
          value={values.message}
          onChange={(event) => {
            setValues({ ...values, message: event.target.value });
          }}
        />
      </Field>
      {error && (
        <Notice tone="error">
          {errorText(error)}
          {error.details.map(({ field, message }) => (
            <span key={field} className="block">
              {field === 'name' || field === 'email' || field === 'phone'
                ? labels[field]
                : messageLabel}
              : {message}
            </span>
          ))}
        </Notice>
      )}
      <p className="text-ink-muted text-sm">{labels.privacy}</p>
      <div>
        <Button submits disabled={isBusy}>
          {isBusy ? labels.sending : labels.submit}
        </Button>
      </div>
    </form>
  );
}
