import { describe, expect, it } from 'vitest';

import { parseApiUrl } from './apiUrl';

describe('parseApiUrl', () => {
  it.each(['http://localhost:4000', 'https://api.parkup.example'])('accepts %s', (value) => {
    expect(parseApiUrl(value)).toBe(value);
  });

  it.each([undefined, '', 'localhost:4000', 'http://localhost:4000/', 'http://a.b/api', 'ftp://a'])(
    'rejects %j and names the setting',
    (value) => {
      expect(() => parseApiUrl(value)).toThrow('VITE_API_URL');
    },
  );
});
