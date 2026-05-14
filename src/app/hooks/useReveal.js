import { useEffect, useRef } from 'react';

/**
 * Toggles `data-reveal="in"` on the target element when it scrolls into view.
 * Pair with the `[data-reveal]` styles in `animations.css`.
 */
export function useReveal({ threshold = 0.18, rootMargin = '0px 0px -10% 0px', once = true } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      node.setAttribute('data-reveal', 'in');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'in');
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            entry.target.setAttribute('data-reveal', '');
          }
        });
      },
      { threshold, rootMargin }
    );

    node.setAttribute('data-reveal', '');
    observer.observe(node);

    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return ref;
}
