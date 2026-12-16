import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { replaceOldAddress } from './app/router';
import { LanguageProvider } from './i18n/LanguageProvider';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element.');

replaceOldAddress();
createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
