import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

describe('parseEnv', () => {
  it('defaults to the same-origin API', () => {
    expect(parseEnv({})).toEqual({ apiBaseUrl: '/api/v1' });
  });

  it('accepts root-relative paths and https URLs, without trailing slashes', () => {
    expect(parseEnv({ VITE_API_BASE_URL: '/api/v2/' }).apiBaseUrl).toBe('/api/v2');
    expect(parseEnv({ VITE_API_BASE_URL: 'https://api.example.com/v1' }).apiBaseUrl).toBe(
      'https://api.example.com/v1',
    );
  });

  it.each(['http://api.example.com', '//evil.example', 'api/v1', ''])('rejects %j', (value) => {
    expect(() => parseEnv({ VITE_API_BASE_URL: value })).toThrow(/VITE_API_BASE_URL/);
  });
});
