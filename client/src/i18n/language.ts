import { createContext, useContext } from 'react';

import type { ApiError } from '../services/api';
import { en, type Messages } from './en';
import { kn } from './kn';

export type Language = 'en' | 'kn';

const TIME_ZONE = 'Asia/Kolkata';
const texts: Record<Language, Messages> = { en, kn };

function createFormats(language: Language) {
  // English (India) writes times with am and pm; these are 24-hour times everywhere.
  const locale = language === 'kn' ? 'kn-IN' : 'en-GB';
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: TIME_ZONE });
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
  });
  const distance = (value: number, unit: 'meter' | 'kilometer') =>
    new Intl.NumberFormat(language === 'kn' ? 'kn-IN' : 'en-IN', {
      style: 'unit',
      unit,
      maximumFractionDigits: 1,
    }).format(value);

  const window = ({ startAt, endAt }: { startAt: Date; endAt: Date }) => {
    const isSameDay = day.format(startAt) === day.format(endAt);
    const end = isSameDay ? time.format(endAt) : `${day.format(endAt)}, ${time.format(endAt)}`;
    return `${day.format(startAt)}, ${time.format(startAt)} – ${end}`;
  };
  return {
    window,
    moment: (date: Date) => `${day.format(date)}, ${time.format(date)}`,
    /** Amounts are paise, so that they are never rounded by accident. */
    money: (paise: number) =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
      }).format(paise / 100),
    distance: (meters: number) =>
      meters < 1_000
        ? distance(Math.round(meters / 50) * 50, 'meter')
        : distance(meters / 1_000, 'kilometer'),
  };
}

const formats = { en: createFormats('en'), kn: createFormats('kn') };

export interface LanguageContent {
  language: Language;
  /** The texts. */
  m: Messages;
  format: (typeof formats)['en'];
  errorText: (error: ApiError) => string;
  setLanguage: (language: Language) => void;
}

export function contentFor(
  language: Language,
  setLanguage: LanguageContent['setLanguage'],
): LanguageContent {
  const m = texts[language];
  return {
    language,
    m,
    format: formats[language],
    errorText: (error) => m.errors[error.code] ?? error.message,
    setLanguage,
  };
}

export const LanguageContext = createContext(contentFor('en', () => undefined));

export const useLanguage = () => useContext(LanguageContext);
