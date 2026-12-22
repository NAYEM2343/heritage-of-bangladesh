import { useId, useState } from "react";
import ImageAttribution from "../common/ImageAttribution.jsx";
import { getResponsiveImageProps } from "../../utils/responsiveImage.js";
import "./HeritageDetailContent.css";

// Extra single-value fields to show when present on the record.
// Add or remove [key, label] pairs here to match your data.
const EXTRA_FIELDS = [
  ["period", "Period"],
  ["address", "Address"],
  ["status", "Status"],
  ["source", "Source"],
];

const toText = (value) => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
};

// Returns the first value that is non-empty text, so API fields win over aliases.
const firstText = (...values) => {
  for (const value of values) {
    const text = toText(value);
    if (text) return text;
  }
  return "";
};

const toParagraphs = (value) => {
  if (Array.isArray(value)) return value.map(toText).filter(Boolean);
  return toText(value)
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
};

/**
 * Detail content for one heritage record.
 *
 * record: an object. All fields are optional and read defensively.
 *   API fields (preferred):
 *     title, summary, details, primary_image_url,
 *     category_name, district_name, division_name
 *   Generic fallbacks, used only when the API field is missing or empty:
 *     name, description, image (URL string or { src | url, alt, caption }),
 *     imageAlt, category, district, division
 *   Other optional fields:
 *     period, address, status, source, tags (array of strings)
 *
 * headingLevel: optional, 1 to 6 (default 1) for the record title.
 *
 * Requires React 18+ (uses useId).
 */
const toSafeHttpUrl = (value) => {
  const raw = toText(value);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : "";
  } catch {
    return "";
  }
};

const extractResearchSources = (record) => {
  let attrs = record?.attributes_json;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = null;
    }
  }
  const rawSources = Array.isArray(attrs?.sources) ? attrs.sources : [];
  return rawSources
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .map((item) => ({
      title: toText(item.title),
      organization: toText(item.organization),
      url: toSafeHttpUrl(item.url),
      supports: toText(item.supports),
    }))
    .filter((item) => Boolean(item.title || item.organization || item.url));
};

const extractTags = (record) => {
  const result = [];
  const seen = new Set();
  const pushTag = (value) => {
    const text = toText(value);
    if (!text) return;
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(text);
  };

  if (Array.isArray(record?.tags)) {
    record.tags.forEach(pushTag);
  }
  pushTag(record?.specialty_tag);

  let attrs = record?.attributes_json;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = null;
    }
  }
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    for (const key of ["tags", "themes", "keywords"]) {
      if (Array.isArray(attrs[key])) {
        attrs[key].forEach(pushTag);
      }
    }
  }
  return result;
};

export default function HeritageDetailContent({ record, headingLevel = 1 }) {
  const titleId = `hb-heritage-detail-content-title-${useId()}`;
  const sourcesHeadingId = `hb-heritage-detail-content-sources-${useId()}`;
  const [failedImageSrc, setFailedImageSrc] = useState(null);

  if (!record || typeof record !== "object") return null;

  const title = firstText(record.title, record.name);
  const summary = toParagraphs(record.summary);
  const details = toParagraphs(record.details ?? record.description);
  const category = firstText(record.category_name, record.category);
  const district = firstText(record.district_name, record.district);
  const division = firstText(record.division_name, record.division);
  const location = [district, division].filter(Boolean).join(", ");

  const primaryImageMeta =
    Array.isArray(record.images) && record.images.length > 0
      ? record.images[0]
      : null;
  const imageObject =
    record.image && typeof record.image === "object" ? record.image : {};
  const imageSrc = firstText(
    record.primary_image_url,
    primaryImageMeta?.image_url,
    typeof record.image === "string" ? record.image : "",
    imageObject.src,
    imageObject.url
  );
  const imageCaption = firstText(primaryImageMeta?.caption, imageObject.caption);
  const imageAltRaw = firstText(
    primaryImageMeta?.alt_text,
    imageObject.alt,
    record.imageAlt
  );
  const imageAlt = imageAltRaw || title;
  // Track the failed URL (not a boolean) so a new record's image gets a fresh try.
  const showImage = Boolean(imageSrc) && failedImageSrc !== imageSrc;

  const facts = EXTRA_FIELDS.map(([key, label]) => [label, toText(record[key])]).filter(
    ([, value]) => value
  );
  const tags = extractTags(record);
  const sources = extractResearchSources(record);

  const level = Math.min(6, Math.max(1, Number(headingLevel) || 1));
  const Heading = `h${level}`;
  const hasHeader = Boolean(category || title || summary.length || location);
  const hasFacts = facts.length > 0 || tags.length > 0;

  if (!hasHeader && !showImage && !details.length && !hasFacts && !sources.length) return null;

  return (
    <article
      className="hb-heritage-detail-content"
      aria-labelledby={title ? titleId : undefined}
    >
      {hasHeader && (
        <header className="hb-heritage-detail-content__header">
          {category && (
            <p className="hb-heritage-detail-content__category">
              <span className="hb-heritage-detail-content__sr-only">Category: </span>
              {category}
            </p>
          )}

          {title && (
            <Heading id={titleId} className="hb-heritage-detail-content__title">
              {title}
            </Heading>
          )}

          {location && (
            <p className="hb-heritage-detail-content__location">
              <span className="hb-heritage-detail-content__sr-only">Location: </span>
              {location}
            </p>
          )}

          {summary.map((paragraph, index) => (
            <p className="hb-heritage-detail-content__summary" key={index}>
              {paragraph}
            </p>
          ))}
        </header>
      )}

      {showImage ? (
        <figure className="hb-heritage-detail-content__figure">
          <img
            className="hb-heritage-detail-content__image"
            src={imageSrc}
            {...getResponsiveImageProps(imageSrc, "(max-width: 768px) 100vw, 1200px")}
            alt={imageAlt}
            decoding="async"
            onError={() => setFailedImageSrc(imageSrc)}
          />
          <ImageAttribution
            caption={imageCaption}
            author={primaryImageMeta?.author}
            licenseName={primaryImageMeta?.license_name}
            licenseUrl={primaryImageMeta?.license_url}
            sourceUrl={primaryImageMeta?.original_source_url}
            sourceName={primaryImageMeta?.source_name}
          />
        </figure>
      ) : null}

      {details.length > 0 && (
        <div className="hb-heritage-detail-content__body">
          {details.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      )}

      {hasFacts && (
        <dl className="hb-heritage-detail-content__facts">
          {facts.map(([label, value]) => (
            <div className="hb-heritage-detail-content__fact" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}

          {tags.length > 0 && (
            <div className="hb-heritage-detail-content__fact">
              <dt>Tags</dt>
              <dd>
                <ul className="hb-heritage-detail-content__tags" role="list">
                  {tags.map((tag, index) => (
                    <li className="hb-heritage-detail-content__tag" key={`${tag}-${index}`}>
                      {tag}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      )}

      {sources.length > 0 && (
        <section
          className="hb-heritage-detail-content__sources"
          aria-labelledby={sourcesHeadingId}
        >
          <h2 id={sourcesHeadingId} className="hb-heritage-detail-content__sources-heading">
            Research Sources
          </h2>
          <ol className="hb-heritage-detail-content__sources-list">
            {sources.map((src, index) => (
              <li
                className="hb-heritage-detail-content__source"
                key={`${src.url || src.title || "source"}-${index}`}
              >
                <div className="hb-heritage-detail-content__source-title">
                  {src.url ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hb-heritage-detail-content__source-link"
                    >
                      {src.title || src.url}
                    </a>
                  ) : (
                    <span>{src.title || "Source"}</span>
                  )}
                  {src.organization ? (
                    <span className="hb-heritage-detail-content__source-org">
                      {" "}— {src.organization}
                    </span>
                  ) : null}
                </div>
                {src.supports ? (
                  <p className="hb-heritage-detail-content__source-supports">
                    {src.supports}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
