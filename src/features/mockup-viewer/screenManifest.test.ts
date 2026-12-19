import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatScreenNumber, mockupUrl, screenManifest } from './screenManifest';

const publicDir = join(process.cwd(), 'public');

describe('screenManifest', () => {
  it('lists all 19 approved screens in flow order', () => {
    expect(screenManifest).toHaveLength(19);
    expect(screenManifest.map((screen) => screen.id)).toEqual(
      Array.from({ length: 19 }, (_, index) => index + 1),
    );
  });

  it('gives every screen a unique route and a unique image', () => {
    expect(new Set(screenManifest.map((screen) => screen.path)).size).toBe(screenManifest.length);
    expect(new Set(screenManifest.map((screen) => screen.image)).size).toBe(screenManifest.length);
  });

  it.each(screenManifest)('ships the mockup asset for $title', ({ image }) => {
    expect(image).toMatch(/^\/images\/mockups\/\d{2}-[a-z0-9-]+\.webp$/);
    expect(existsSync(join(publicDir, image))).toBe(true);
  });

  it('maps screens to viewer URLs under /mockups', () => {
    expect(mockupUrl('/')).toBe('/mockups');
    expect(mockupUrl('/home')).toBe('/mockups/home');
  });

  it('formats screen numbers with two digits', () => {
    expect(formatScreenNumber(3)).toBe('03');
    expect(formatScreenNumber(19)).toBe('19');
  });
});
