import { useEffect, useMemo, useState } from 'react';
import './PlateBand.css';

function probeImage(candidate) {
  return new Promise((resolve) => {
    if (!candidate?.src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth >= 700 && img.naturalWidth > img.naturalHeight) {
        resolve(candidate);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = candidate.src;
  });
}

/**
 * Conditional full-width archival photograph band rendered between ArchiveIndex
 * and RegionsIndex only when a verified landscape image from existing record data loads.
 */
export default function PlateBand({ heritageRecords = [], destinationRecords = [] }) {
  const candidates = useMemo(() => {
    const list = [];
    for (const r of heritageRecords) {
      if (r?.primaryImageUrl) {
        list.push({
          src: r.primaryImageUrl,
          title: r.title,
          location: [r.districtName, r.divisionName].filter(Boolean).join(', '),
        });
      }
    }
    for (const d of destinationRecords) {
      if (d?.primaryImageUrl) {
        list.push({
          src: d.primaryImageUrl,
          title: d.name,
          location: [d.districtName, d.divisionName].filter(Boolean).join(', '),
        });
      }
    }
    return list;
  }, [heritageRecords, destinationRecords]);

  const [verifiedPlate, setVerifiedPlate] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function findFirstValidPlate() {
      for (const candidate of candidates) {
        if (cancelled) return;
        const match = await probeImage(candidate);
        if (match && !cancelled) {
          setVerifiedPlate(match);
          return;
        }
      }
      if (!cancelled) {
        setVerifiedPlate(null);
      }
    }

    if (candidates.length === 0) {
      setVerifiedPlate(null);
      return undefined;
    }

    findFirstValidPlate();
    return () => {
      cancelled = true;
    };
  }, [candidates]);

  if (!verifiedPlate) {
    return null;
  }

  const caption = verifiedPlate.location
    ? `${verifiedPlate.title} — ${verifiedPlate.location}`
    : verifiedPlate.title;

  return (
    <section className="hb-plate-band" aria-label={caption}>
      <div className="hb-plate-band__container">
        <figure className="hb-plate-band__figure">
          <img
            className="hb-plate-band__img"
            src={verifiedPlate.src}
            alt={caption}
            loading="lazy"
          />
          <figcaption className="hb-plate-band__caption hb-mono">
            {caption}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
