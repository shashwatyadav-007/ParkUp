import type { Language } from '../../i18n/language';

interface KnownLocality {
  kn: string;
  /** Roughly the middle of the locality, for measuring distances from it. */
  latitude: number;
  longitude: number;
}

const known: Record<string, KnownLocality> = {
  Koramangala: { kn: 'ಕೋರಮಂಗಲ', latitude: 12.9352, longitude: 77.6245 },
  Indiranagar: { kn: 'ಇಂದಿರಾನಗರ', latitude: 12.9784, longitude: 77.6408 },
  Whitefield: { kn: 'ವೈಟ್‌ಫೀಲ್ಡ್', latitude: 12.9698, longitude: 77.75 },
  'Electronic City': { kn: 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ', latitude: 12.8452, longitude: 77.6602 },
  'MG Road': { kn: 'ಎಂ.ಜಿ. ರಸ್ತೆ', latitude: 12.9755, longitude: 77.6068 },
  Hebbal: { kn: 'ಹೆಬ್ಬಾಳ', latitude: 13.0358, longitude: 77.597 },
  Jayanagar: { kn: 'ಜಯನಗರ', latitude: 12.9299, longitude: 77.5824 },
  Marathahalli: { kn: 'ಮಾರತಹಳ್ಳಿ', latitude: 12.9569, longitude: 77.7011 },
  'HSR Layout': { kn: 'ಎಚ್.ಎಸ್.ಆರ್. ಲೇಔಟ್', latitude: 12.9116, longitude: 77.6474 },
  Bellandur: { kn: 'ಬೆಳ್ಳಂದೂರು', latitude: 12.9304, longitude: 77.6784 },
  Yeshwanthpur: { kn: 'ಯಶವಂತಪುರ', latitude: 13.0238, longitude: 77.5529 },
  Majestic: { kn: 'ಮೆಜೆಸ್ಟಿಕ್', latitude: 12.9767, longitude: 77.5713 },
};

export const PLACES = Object.entries(known).map(([name, { latitude, longitude }]) => ({
  name,
  latitude,
  longitude,
}));

/** Localities that administrators add later have no translation, and keep their name. */
export const localityName = (name: string, language: Language) =>
  language === 'kn' ? (known[name]?.kn ?? name) : name;
