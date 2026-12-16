/** Stands in for `fetch` to a server that accepts the request but never answers. */
export function neverAnswer(_url: string, { signal }: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    signal?.addEventListener('abort', () => {
      reject(signal.reason as Error);
    });
  });
}
