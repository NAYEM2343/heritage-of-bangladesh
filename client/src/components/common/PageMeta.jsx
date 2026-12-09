import { useEffect } from 'react';

const SITE_NAME = 'Heritage of Bangladesh';
const DEFAULT_DESCRIPTION =
  'A living digital heritage archive uniting Bangladesh’s historic monuments, regional traditions, 64-district atlas, artisan marketplace, verified guides, and community notes.';

function upsertMeta(selector, attributes) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attributes)) {
    el.setAttribute(key, value);
  }
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Synchronizes document title, meta description, canonical URL, Open Graph tags,
 * and robots directives for public, private, admin, and not-found routes.
 */
export default function PageMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  noIndex = false,
  ogType = 'website',
  canonicalPath,
}) {
  useEffect(() => {
    const resolvedTitle = title
      ? title.includes(SITE_NAME)
        ? title
        : `${title} | ${SITE_NAME}`
      : SITE_NAME;
    const resolvedDescription = description || DEFAULT_DESCRIPTION;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '';
    const path =
      canonicalPath ||
      (typeof window !== 'undefined' ? window.location.pathname : '/');
    const canonicalUrl = `${origin}${path}`;

    document.title = resolvedTitle;
    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: resolvedDescription,
    });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });
    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: SITE_NAME,
    });
    upsertMeta('meta[property="og:type"]', {
      property: 'og:type',
      content: ogType,
    });
    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: resolvedTitle,
    });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: resolvedDescription,
    });
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: canonicalUrl,
    });

    if (canonicalUrl) {
      upsertCanonical(canonicalUrl);
    }
  }, [title, description, noIndex, ogType, canonicalPath]);

  return null;
}
