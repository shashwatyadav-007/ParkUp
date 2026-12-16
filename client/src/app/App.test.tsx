import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { fakeApi, listOf, refusal } from '../../tests/fakeApi';
import { en } from '../i18n/en';
import { kn } from '../i18n/kn';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { App } from './App';

const renderApp = () =>
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
const goTo = (hash: string) => {
  act(() => {
    location.hash = hash;
    dispatchEvent(new HashChangeEvent('hashchange'));
  });
};

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  location.hash = '';
});

describe('App', () => {
  it('changes everything to Kannada, and remembers it', async () => {
    fakeApi({
      'GET /facilities': () => listOf([]),
      'GET /localities': () => listOf([{ name: 'Hebbal', facilityCount: 1 }]),
      'GET /reservations': () => refusal(503, 'RETRY_LATER', 'English only.'),
    });
    const { unmount } = renderApp();
    expect(await screen.findByRole('button', { name: 'Hebbal' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'ಕನ್ನಡ' }));
    expect(screen.getByRole('heading', { name: kn.search.heading })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'ಹೆಬ್ಬಾಳ' })).toBeTruthy();
    expect(document.documentElement.lang).toBe('kn');

    goTo('#/bookings');
    expect((await screen.findByRole('alert')).textContent).toBe(kn.errors.RETRY_LATER);

    unmount();
    renderApp();
    expect(screen.getByRole('link', { name: kn.app.nav.bookings })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('link', { name: en.app.nav.bookings })).toBeTruthy();
  });

  it('marks the current page, and opens the search for an unknown address', async () => {
    fakeApi({ 'GET /facilities': () => listOf([]), 'GET /localities': () => listOf([]) });
    location.hash = '#/nowhere';
    renderApp();
    expect(await screen.findByText(/No parking matches/)).toBeTruthy();
    const current = screen.getByRole('link', { current: 'page' });
    expect(current.textContent).toBe('Find parking');
  });
});
