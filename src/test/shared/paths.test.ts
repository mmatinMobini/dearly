import { describe, expect, it } from 'vitest';
import { buildShareUrl } from '@/features/birthdays/utils/share';
import { getBasePath, getRouterBasename, toAbsoluteAppUrl, withBasePath } from '@/shared/lib/paths';

describe('deployment path helpers', () => {
  it('normalises the base path with a leading and trailing slash', () => {
    expect(getBasePath()).toBe('/');
    expect(getBasePath().endsWith('/')).toBe(true);
  });

  it('prefixes app-relative paths without doubling slashes', () => {
    expect(withBasePath('/b/token')).toBe('/b/token');
    expect(withBasePath('auth/sign-in')).toBe('/auth/sign-in');
  });

  it('derives a React Router basename', () => {
    expect(getRouterBasename()).toBe('/');
  });

  it('builds absolute URLs on the current origin', () => {
    expect(toAbsoluteAppUrl('/auth/reset-password')).toBe(
      `${window.location.origin}/auth/reset-password`,
    );
  });

  it('builds share URLs through the same base path', () => {
    expect(buildShareUrl('abc')).toBe(`${window.location.origin}/b/abc`);
  });
});
