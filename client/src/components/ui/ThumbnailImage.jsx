import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

/**
 * Product/order thumbnail with automatic fallback to an icon placeholder on missing or broken URLs.
 */
export default function ThumbnailImage({
  src,
  alt,
  className,
  iconSize = 20,
  loading = 'lazy',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <Package size={iconSize} strokeWidth={1.5} aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
}
