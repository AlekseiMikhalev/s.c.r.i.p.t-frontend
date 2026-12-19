import { describe, expect, it } from 'vitest';
import { isAllowedExternalUrl, safeRedirect } from './safeRedirect';

describe('safeRedirect', () => {
  it.each(['/explore', '/shows/la-nueva-vida?tab=episodes#s1', '/home'])(
    'keeps the same-origin path %s',
    (target) => {
      expect(safeRedirect(target, '/home')).toBe(target);
    },
  );

  it.each([
    null,
    undefined,
    '',
    'explore',
    '//evil.example',
    '/\\evil.example',
    'https://evil.example/home',
    'javascript:alert(1)',
  ])('falls back for %s', (target) => {
    expect(safeRedirect(target, '/home')).toBe('/home');
  });
});

describe('isAllowedExternalUrl', () => {
  const origins = ['https://accounts.google.com'];

  it('allows same-origin paths and listed https origins', () => {
    expect(isAllowedExternalUrl('/home', origins)).toBe(true);
    expect(isAllowedExternalUrl('https://accounts.google.com/o/oauth2/auth?x=1', origins)).toBe(
      true,
    );
  });

  it.each([
    'https://evil.example/',
    'http://accounts.google.com/',
    'https://accounts.google.com.evil.example/',
    'javascript:alert(1)',
    'not a url',
  ])('refuses %s', (target) => {
    expect(isAllowedExternalUrl(target, origins)).toBe(false);
  });
});
