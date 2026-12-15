/**
 * Responsive WebP `srcSet` and `sizes` mapping for the 5 converted
 * destination images. Unlisted image URLs return `{}` so all other
 * assets remain untouched.
 */
const OPTIMIZED_DESTINATION_IMAGES = {
  '/images/destinations/mithapukur-bara-mosque.png': {
    w480: '/images/destinations/mithapukur-bara-mosque-480w.webp',
    w1200: '/images/destinations/mithapukur-bara-mosque-1200w.webp',
    maxWidth: 960,
  },
  '/images/destinations/lalakhal.png': {
    w480: '/images/destinations/lalakhal-480w.webp',
    w1200: '/images/destinations/lalakhal-1200w.webp',
    maxWidth: 960,
  },
  '/images/destinations/hamiduzzaman-sculpture-park.jpg': {
    w480: '/images/destinations/hamiduzzaman-sculpture-park-480w.webp',
    w1200: '/images/destinations/hamiduzzaman-sculpture-park-1200w.webp',
    maxWidth: 1200,
  },
  '/images/destinations/folk-arts-and-crafts-museum-sonargaon.jpg': {
    w480: '/images/destinations/folk-arts-and-crafts-museum-sonargaon-480w.webp',
    w1200: '/images/destinations/folk-arts-and-crafts-museum-sonargaon-1200w.webp',
    maxWidth: 1200,
  },
  '/images/destinations/sonarang-twin-temples.jpg': {
    w480: '/images/destinations/sonarang-twin-temples-480w.webp',
    w1200: '/images/destinations/sonarang-twin-temples-1200w.webp',
    maxWidth: 1200,
  },
};

const WIKIMEDIA_THUMB_RE =
  /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/.+\/)(\d+)px-([^/?#]+)$/;

export function getResponsiveImageProps(
  src,
  sizes = '(max-width: 640px) 100vw, 480px'
) {
  if (typeof src !== 'string') return {};
  const entry = OPTIMIZED_DESTINATION_IMAGES[src];
  if (entry) {
    return {
      srcSet: `${entry.w480} 480w, ${entry.w1200} ${entry.maxWidth}w`,
      sizes,
    };
  }

  const wikiMatch = src.match(WIKIMEDIA_THUMB_RE);
  if (wikiMatch) {
    const [, prefix, widthStr, filename] = wikiMatch;
    const maxWidth = Number(widthStr);
    if (maxWidth >= 960) {
      return {
        srcSet: `${prefix}500px-${filename} 500w, ${prefix}${maxWidth}px-${filename} ${maxWidth}w`,
        sizes,
      };
    }
  }

  return {};
}
