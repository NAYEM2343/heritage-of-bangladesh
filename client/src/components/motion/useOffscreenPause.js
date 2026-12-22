import { useEffect, useState } from 'react';

export default function useOffscreenPause(options = {}) {
  const { rootMargin = '120px 0px', threshold = 0 } = options;
  const [node, setNode] = useState(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!node || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { rootMargin, threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, rootMargin, threshold]);

  return { ref: setNode, isVisible };
}
