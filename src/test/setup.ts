import '@testing-library/jest-dom/vitest';
import { webcrypto } from 'node:crypto';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Web Crypto — jsdom's crypto lacks SubtleCrypto, which the local demo auth
// uses for PBKDF2 password hashing. Node exposes the same Web Crypto API.
// ---------------------------------------------------------------------------
if (typeof globalThis.crypto?.subtle === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}

// ---------------------------------------------------------------------------
// Object URLs — the local demo storage resolves blobs through object URLs.
// ---------------------------------------------------------------------------
let objectUrlCounter = 0;
if (typeof URL.createObjectURL !== 'function') {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: () => `blob:dearly-test-${(objectUrlCounter += 1)}`,
  });
}
if (typeof URL.revokeObjectURL !== 'function') {
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: () => undefined,
  });
}

// ---------------------------------------------------------------------------
// matchMedia (theme preference + responsive hooks). Tests can override with
// vi.spyOn(window, 'matchMedia') when they need a specific query to match.
// ---------------------------------------------------------------------------
function createMediaQueryList(query: string): MediaQueryList {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener: (listener) => {
      listeners.add(listener as (event: MediaQueryListEvent) => void);
    },
    removeListener: (listener) => {
      listeners.delete(listener as (event: MediaQueryListEvent) => void);
    },
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') listeners.add(listener as (event: MediaQueryListEvent) => void);
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') listeners.delete(listener as (event: MediaQueryListEvent) => void);
    },
    dispatchEvent: () => true,
  };
}

Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: (query: string) => createMediaQueryList(query),
});

// ---------------------------------------------------------------------------
// Layout / observer APIs not implemented by jsdom
// ---------------------------------------------------------------------------
class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ObserverStub as unknown as typeof ResizeObserver;
}
if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = ObserverStub as unknown as typeof IntersectionObserver;
}

if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
if (typeof Element.prototype.scrollTo !== 'function') {
  Element.prototype.scrollTo = function scrollTo() {};
}
if (typeof Element.prototype.hasPointerCapture !== 'function') {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
}
window.scrollTo = () => undefined;

// ---------------------------------------------------------------------------
// Media playback — jsdom throws "Not implemented" for play/pause. The stub
// fires the same events a browser would, without producing audio.
// ---------------------------------------------------------------------------
Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  configurable: true,
  writable: true,
  value: function play(this: HTMLMediaElement) {
    Object.defineProperty(this, 'paused', { configurable: true, value: false });
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  },
});
Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
  configurable: true,
  writable: true,
  value: function pause(this: HTMLMediaElement) {
    Object.defineProperty(this, 'paused', { configurable: true, value: true });
    this.dispatchEvent(new Event('pause'));
  },
});
Object.defineProperty(HTMLMediaElement.prototype, 'load', {
  configurable: true,
  writable: true,
  value: function load() {},
});

// ---------------------------------------------------------------------------
// Global cleanup
// ---------------------------------------------------------------------------
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // Storage can be unavailable in non-browser test environments.
  }
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-ui-theme');
  document.documentElement.style.colorScheme = '';
});
