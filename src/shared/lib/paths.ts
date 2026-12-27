/**
 * Helpers for deployments served from a sub-path (for example a GitHub Pages
 * project site at `https://<user>.github.io/dearly/`, built with
 * `VITE_BASE_PATH=/dearly/`). `import.meta.env.BASE_URL` is always `/` in
 * local dev and `/<repo>/` when built for a project site.
 */

/** Deployment base path, always starting and ending with `/`. */
export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

/** Prefix an app-relative path (e.g. `/b/token`) with the deployment base path. */
export function withBasePath(path: string): string {
  return `${getBasePath()}${path.replace(/^\/+/, '')}`;
}

/** Absolute URL for an app-relative path on the current origin. */
export function toAbsoluteAppUrl(path: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${withBasePath(path)}`;
}

/** Basename for React Router (`/dearly` for a project site, `/` at the root). */
export function getRouterBasename(): string {
  const base = getBasePath();
  return base === '/' ? '/' : base.slice(0, -1);
}
