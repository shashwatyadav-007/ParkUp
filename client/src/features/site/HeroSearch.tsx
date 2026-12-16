import { useState } from 'react';

import { navigate } from '../../app/router';
import { Button } from '../../components/Button';
import { useLanguage } from '../../i18n/language';

const PLANS = ['HOURLY', 'MONTHLY'] as const;
type Plan = (typeof PLANS)[number];

/** Opens the marketplace, which does the searching. */
export function HeroSearch() {
  const { m } = useLanguage();
  const { hero } = m.site;
  const [plan, setPlan] = useState<Plan>('HOURLY');
  const [text, setText] = useState('');

  return (
    <form
      role="search"
      className="bg-panel text-ink flex w-full flex-col gap-4 rounded-2xl p-5 shadow-lg"
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams();
        if (text.trim()) query.set('q', text.trim());
        if (plan === 'MONTHLY') query.set('plan', plan);
        const suffix = query.size > 0 ? `?${query.toString()}` : '';
        navigate(`/parking${suffix}`);
      }}
    >
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 font-semibold">{hero.plan}</legend>
        {PLANS.map((each) => (
          <label
            key={each}
            className="has-checked:border-dark has-checked:bg-brand border-line has-focus-visible:outline-ink flex min-h-11 cursor-pointer items-center rounded-full border px-5 font-semibold has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="plan"
              className="sr-only"
              checked={plan === each}
              onChange={() => {
                setPlan(each);
              }}
            />
            {each === 'HOURLY' ? hero.hourly : hero.monthly}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1 font-semibold">
        {hero.where}
        <input
          type="search"
          className="border-line focus-visible:outline-ink min-h-12 rounded-full border px-5 font-normal focus-visible:outline-2"
          placeholder={hero.example}
          maxLength={80}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </label>
      <Button submits>{hero.submit}</Button>
    </form>
  );
}
