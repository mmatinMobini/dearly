import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Stays false until `value` first becomes true, then stays true. Lets heavy 3D
 * stages defer their WebGL setup until they are first needed, while keeping
 * them mounted afterwards so scrolling back does not rebuild the context.
 */
export function useLatched(value: boolean): boolean {
  const [latched, setLatched] = useState(value);

  useEffect(() => {
    if (value) setLatched(true);
  }, [value]);

  return latched || value;
}

/** Reports whether the observed element is near the viewport. */
export function useInView<T extends Element>(
  rootMargin = '140px',
  once = false,
): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin, threshold: 0.02 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin, once]);

  return [ref, inView];
}
