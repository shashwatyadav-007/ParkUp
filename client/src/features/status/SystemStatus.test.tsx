import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { neverAnswer } from '../../../tests/neverAnswer';
import { REQUEST_TIMEOUT_MS } from '../../services/http';
import { SystemStatus } from './SystemStatus';
import { RECHECK_AFTER_MS } from './useServerStatus';

const ready = () => Response.json({ data: { status: 'ready' } });
const unavailable = () =>
  Response.json(
    { error: { code: 'SERVICE_UNAVAILABLE', message: 'x', details: [], requestId: 'x' } },
    { status: 503 },
  );

type FetchStub = (url: string, options: RequestInit) => Promise<Response>;

function stubFetch(answer: FetchStub) {
  const stub = vi.fn<FetchStub>(answer);
  vi.stubGlobal('fetch', stub);
  return stub;
}

const summary = () => screen.getByRole('status').textContent;
const valueOf = (label: string) => {
  const row = screen.getByText(label).parentElement;
  if (!row) throw new Error(`No row for ${label}`);
  return within(row).getByRole('definition').textContent;
};

describe('SystemStatus', () => {
  it('shows that it is checking until the server answers', () => {
    stubFetch(() => new Promise(() => undefined));
    render(<SystemStatus />);
    expect(summary()).toBe('Checking the server…');
  });

  it('asks the configured server whether it is ready', async () => {
    const fetchStub = stubFetch(() => Promise.resolve(ready()));
    render(<SystemStatus />);
    expect(await screen.findByText('Everything is working.')).toBeTruthy();
    expect(valueOf('Server')).toContain('Running');
    expect(valueOf('Database')).toContain('Connected');
    expect(fetchStub.mock.calls[0]?.[0]).toBe('http://api.test/health/ready');
  });

  it('separates an unavailable database from an unreachable server', async () => {
    stubFetch(() => Promise.resolve(unavailable()));
    render(<SystemStatus />);
    await screen.findByText(/cannot use its database/);
    expect(valueOf('Server')).toContain('Running');
    expect(valueOf('Database')).toContain('Unavailable');
  });

  it('says when the server cannot be reached, and claims nothing about the database', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    render(<SystemStatus />);
    await screen.findByText(/did not answer/);
    expect(valueOf('Server')).toContain('Unreachable');
    expect(valueOf('Database')).toContain('Unknown');
  });

  it.each([
    ['a page that is not JSON', () => new Response('<html></html>')],
    ['JSON of another shape', () => Response.json({ ok: true })],
    ['JSON null', () => Response.json(null)],
    ['an internal error', () => Response.json({ error: { code: 'X' } }, { status: 500 })],
    ['a 503 from something else', () => new Response('Bad gateway', { status: 503 })],
  ])('does not mistake %s for a healthy server', async (_case, answer) => {
    stubFetch(() => Promise.resolve(answer()));
    render(<SystemStatus />);
    await screen.findByText(/not as the ParkUp server should/);
    expect(valueOf('Database')).toContain('Unknown');
  });

  it('checks again when asked', async () => {
    const fetchStub = stubFetch(() => Promise.resolve(unavailable()));
    render(<SystemStatus />);
    await screen.findByText(/cannot use its database/);
    fetchStub.mockImplementation(() => Promise.resolve(ready()));
    const button = screen.getByRole('button', { name: 'Check again' });
    button.focus();
    fireEvent.click(button);
    expect(summary()).toBe('Checking the server…');
    expect(document.activeElement).toBe(button);
    expect(button).toHaveProperty('disabled', false);
    expect(await screen.findByText('Everything is working.')).toBeTruthy();
  });

  it('checks again by itself, and notices a change', async () => {
    vi.useFakeTimers();
    const fetchStub = stubFetch(() => Promise.resolve(ready()));
    render(<SystemStatus />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(summary()).toBe('Everything is working.');

    fetchStub.mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    await act(() => vi.advanceTimersByTimeAsync(RECHECK_AFTER_MS - 1));
    expect(fetchStub).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(fetchStub).toHaveBeenCalledTimes(2);
    expect(summary()).toMatch(/did not answer/);
  });

  describe('when the server accepts a request but never answers', () => {
    const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

    function useFakeTimeouts() {
      vi.useFakeTimers();
      // Fake timers do not control the original. http.test.ts covers that one.
      vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
        const controller = new AbortController();
        setTimeout(() => {
          controller.abort(new DOMException('Timed out', 'TimeoutError'));
        }, ms);
        return controller.signal;
      });
    }

    it('stops showing that it is checking, says so, and recovers by itself', async () => {
      useFakeTimeouts();
      const fetchStub = stubFetch(neverAnswer);
      render(<SystemStatus />);
      await advance(REQUEST_TIMEOUT_MS - 1);
      expect(summary()).toBe('Checking the server…');
      await advance(1);
      expect(summary()).toMatch(/did not answer/);
      expect(valueOf('Server')).toContain('Unreachable');
      expect(valueOf('Database')).toContain('Unknown');
      expect(screen.queryByText(/Checking/)).toBeNull();

      fetchStub.mockImplementation(() => Promise.resolve(ready()));
      await advance(RECHECK_AFTER_MS);
      expect(summary()).toBe('Everything is working.');
      expect(valueOf('Server')).toContain('Running');
    });

    it('does not keep showing an earlier healthy state', async () => {
      useFakeTimeouts();
      const fetchStub = stubFetch(() => Promise.resolve(ready()));
      render(<SystemStatus />);
      await advance(0);
      expect(summary()).toBe('Everything is working.');
      fetchStub.mockImplementation(neverAnswer);
      await advance(RECHECK_AFTER_MS + REQUEST_TIMEOUT_MS);
      expect(summary()).toMatch(/did not answer/);
    });

    it('recovers when asked to check again', async () => {
      useFakeTimeouts();
      const fetchStub = stubFetch(neverAnswer);
      render(<SystemStatus />);
      await advance(REQUEST_TIMEOUT_MS);
      fetchStub.mockImplementation(() => Promise.resolve(ready()));
      fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
      expect(summary()).toBe('Checking the server…');
      await advance(0);
      expect(summary()).toBe('Everything is working.');
    });
  });

  it('cancels its request and stops checking when removed', async () => {
    vi.useFakeTimers();
    const fetchStub = stubFetch(() => Promise.resolve(ready()));
    const { unmount } = render(<SystemStatus />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    unmount();
    expect(fetchStub.mock.calls[0]?.[1].signal?.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(RECHECK_AFTER_MS * 3);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('keeps a single polling loop in strict mode', async () => {
    vi.useFakeTimers();
    const fetchStub = stubFetch(() => Promise.resolve(ready()));
    render(
      <StrictMode>
        <SystemStatus />
      </StrictMode>,
    );
    await act(() => vi.advanceTimersByTimeAsync(0));
    const afterMount = fetchStub.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(RECHECK_AFTER_MS));
    expect(fetchStub).toHaveBeenCalledTimes(afterMount + 1);
  });
});
