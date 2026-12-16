import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { contentFor, type Language, LanguageContext } from './language';

const STORAGE_KEY = 'parkup.language';

function readChoice(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'kn' ? 'kn' : 'en';
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(readChoice);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // As above.
    }
  }, [language]);

  const content = useMemo(() => contentFor(language, setLanguage), [language]);
  return <LanguageContext value={content}>{children}</LanguageContext>;
}
