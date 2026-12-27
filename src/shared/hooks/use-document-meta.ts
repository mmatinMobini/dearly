import { useEffect } from 'react';

export interface DocumentMetaOptions {
  title: string;
  description?: string;
  noindex?: boolean;
}

function upsertMeta(selector: string, attrs: Record<string, string>): () => void {
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  const element = existing ?? document.createElement('meta');
  const previous = existing ? existing.getAttribute('content') : null;
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
  if (!existing) document.head.appendChild(element);
  return () => {
    if (!existing) element.remove();
    else if (previous !== null) element.setAttribute('content', previous);
  };
}

/** Set the document title and (optionally) a noindex robots directive for the lifetime of a screen. */
export function useDocumentMeta({ title, description, noindex }: DocumentMetaOptions): void {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    const cleanups: Array<() => void> = [];
    if (description) {
      cleanups.push(upsertMeta('meta[name="description"]', { name: 'description', content: description }));
    }
    if (noindex) {
      cleanups.push(upsertMeta('meta[name="robots"]', { name: 'robots', content: 'noindex, nofollow' }));
    }
    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [title, description, noindex]);
}
