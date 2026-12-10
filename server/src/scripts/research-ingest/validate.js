const RESEARCH_ID_PATTERN = /^BD-HER-(BAR|CTG|DHA|KHL|MYM|RAJ|RNG|SYL)-\d{2}-\d{3}$/;
const VALID_CONFIDENCE = new Set(['high', 'medium', 'low']);
const VALID_VERIFICATION = new Set(['needs_review', 'verified', 'rejected']);

const REQUIRED_NON_EMPTY_STRINGS = [
  'research_id',
  'record_type',
  'title',
  'division',
  'district',
  'category_suggestion',
  'summary',
  'historical_background',
  'cultural_significance',
];

const EXPECTED_ARRAY_FIELDS = [
  'alternative_names',
  'associated_people',
  'associated_events',
  'image_references',
  'sources',
  'uncertainties',
  'duplicate_search_terms',
];

/**
 * Normalize text for case- and punctuation-insensitive matching.
 *
 * @param {string | null | undefined} value
 * @returns {string}
 */
function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function isValidHttpUrl(str) {
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function collectCandidateTerms(rec) {
  return [
    rec.title,
    ...(Array.isArray(rec.alternative_names) ? rec.alternative_names : []),
    ...(Array.isArray(rec.duplicate_search_terms) ? rec.duplicate_search_terms : []),
  ]
    .map(normalizeText)
    .filter(Boolean);
}

function checkRecordSchemaAndSources(rec) {
  const errors = [];
  const reviewReasons = [];
  const warnings = [];

  for (const field of REQUIRED_NON_EMPTY_STRINGS) {
    if (typeof rec[field] !== 'string' || rec[field].trim().length === 0) {
      errors.push(`Missing or empty required string field: ${field}`);
    }
  }

  if (typeof rec.title === 'string' && rec.title.trim().length > 180) {
    errors.push(`Title exceeds 180-character database limit (${rec.title.trim().length} chars).`);
  }

  if (typeof rec.summary === 'string' && rec.summary.trim().length > 500) {
    warnings.push(
      `Summary is ${rec.summary.trim().length} chars; will be word-boundary truncated to <=500 for heritage_records.summary and preserved in attributes_json.full_summary.`
    );
  }

  if (rec.research_id && !RESEARCH_ID_PATTERN.test(rec.research_id)) {
    errors.push(
      `Invalid research_id format: "${rec.research_id}" (expected BD-HER-[DIV]-[PP]-[NNN])`
    );
  }

  if (rec.record_type && rec.record_type !== 'heritage') {
    errors.push(`Invalid record_type: "${rec.record_type}" (expected "heritage")`);
  }

  if (!VALID_CONFIDENCE.has(rec.confidence)) {
    errors.push(`Invalid confidence: "${rec.confidence}" (expected high | medium | low)`);
  } else if (rec.confidence === 'low') {
    reviewReasons.push('Low research confidence requires manual review before import.');
  }

  if (!VALID_VERIFICATION.has(rec.verification_status)) {
    errors.push(`Invalid verification_status: "${rec.verification_status}"`);
  } else if (rec.verification_status === 'rejected') {
    reviewReasons.push('verification_status is "rejected"; quarantined for manual review.');
  }

  for (const field of EXPECTED_ARRAY_FIELDS) {
    if (!Array.isArray(rec[field])) {
      errors.push(`Field "${field}" must be an array.`);
    }
  }

  if (Array.isArray(rec.sources)) {
    if (rec.sources.length === 0) {
      errors.push('At least one verified source is required.');
    } else if (rec.sources.length < 2) {
      reviewReasons.push('Only 1 source provided; dual-source standard requires manual review.');
    }

    let nonWikiCount = 0;
    rec.sources.forEach((src, idx) => {
      if (!src || typeof src !== 'object' || Array.isArray(src)) {
        errors.push(`sources[${idx}] must be an object.`);
        return;
      }
      if (!src.title || !src.organization) {
        errors.push(`sources[${idx}] missing title or organization.`);
      }
      if (!src.url || !isValidHttpUrl(src.url)) {
        errors.push(`sources[${idx}] has missing or invalid URL: "${src.url}"`);
      } else if (!src.url.toLowerCase().includes('wikipedia.org')) {
        nonWikiCount += 1;
      }
      if (!src.supports || typeof src.supports !== 'string' || !src.supports.trim()) {
        errors.push(`sources[${idx}] missing "supports" explanation.`);
      }
    });

    if (rec.sources.length > 0 && nonWikiCount === 0) {
      errors.push('Record relies solely on Wikipedia, violating independent sourcing rules.');
    }
  }

  const hasLat = rec.latitude !== null && rec.latitude !== undefined;
  const hasLng = rec.longitude !== null && rec.longitude !== undefined;
  if (hasLat !== hasLng) {
    errors.push('Latitude and longitude must either both be null or both be numeric.');
  } else if (hasLat && hasLng) {
    if (typeof rec.latitude !== 'number' || typeof rec.longitude !== 'number') {
      errors.push('Latitude and longitude must be numbers when non-null.');
    } else if (
      rec.latitude < 20.5 ||
      rec.latitude > 26.8 ||
      rec.longitude < 88.0 ||
      rec.longitude > 92.8
    ) {
      reviewReasons.push(
        `Coordinates (${rec.latitude}, ${rec.longitude}) fall outside Bangladesh bounding box.`
      );
    }
    if (!rec.coordinate_source) {
      errors.push('Non-null coordinates require a non-null coordinate_source.');
    }
  }

  return { errors, reviewReasons, warnings };
}

function detectDuplicatesAndOverlaps(rec, indices) {
  const duplicateReasons = [];
  const aliasOverlapReasons = [];

  const idKey = rec.research_id.trim();
  const normDist = normalizeText(rec.district);
  const titleDistrictKey = `${normDist}::${normalizeText(rec.title)}`;

  if (indices.seenIds.has(idKey)) {
    duplicateReasons.push(`Duplicate research_id in batch (matches ${indices.seenIds.get(idKey)})`);
  }
  if (indices.seenTitleDistrict.has(titleDistrictKey)) {
    duplicateReasons.push(
      `Duplicate title+district in batch (matches ${indices.seenTitleDistrict.get(titleDistrictKey)})`
    );
  }

  if (indices.priorBatchIndex) {
    if (indices.priorBatchIndex.researchIds.has(idKey)) {
      const priorBatch = indices.priorBatchIndex.researchIds.get(idKey);
      duplicateReasons.push(
        `Already exists in previously imported research batch (${priorBatch})`
      );
    }
    if (indices.priorBatchIndex.titleDistricts.has(titleDistrictKey)) {
      const priorRef = indices.priorBatchIndex.titleDistricts.get(titleDistrictKey);
      duplicateReasons.push(
        `Already exists in previously imported research batch by title+district (${priorRef})`
      );
    }
  }

  if (indices.existingDbIndex) {
    if (indices.existingDbIndex.researchIds.has(idKey)) {
      duplicateReasons.push(`Already exists in heritage_records by research_id (${idKey})`);
    }
    if (indices.existingDbIndex.titleDistricts.has(titleDistrictKey)) {
      duplicateReasons.push(
        `Already exists in heritage_records by title+district (${rec.title}, ${rec.district})`
      );
    }
  }

  const candidateTerms = collectCandidateTerms(rec);
  for (const term of candidateTerms) {
    const scopedTerm = `${normDist}::${term}`;
    if (indices.seenSearchTerms.has(scopedTerm) && indices.seenSearchTerms.get(scopedTerm) !== idKey) {
      aliasOverlapReasons.push(
        `Potential alias/term overlap in batch with ${indices.seenSearchTerms.get(scopedTerm)} on "${term}"`
      );
    }
    if (
      indices.priorBatchIndex?.searchTerms?.has(scopedTerm) &&
      indices.priorBatchIndex.searchTerms.get(scopedTerm) !== idKey
    ) {
      aliasOverlapReasons.push(
        `Potential alias/term overlap with prior research batch (${indices.priorBatchIndex.searchTerms.get(scopedTerm)}) on "${term}"`
      );
    }
    if (
      indices.existingDbIndex?.searchTerms?.has(scopedTerm) &&
      indices.existingDbIndex.searchTerms.get(scopedTerm) !== idKey
    ) {
      aliasOverlapReasons.push(
        `Potential alias/term overlap with existing DB record (${indices.existingDbIndex.searchTerms.get(scopedTerm)}) on "${term}"`
      );
    }
  }

  return { idKey, normDist, titleDistrictKey, candidateTerms, duplicateReasons, aliasOverlapReasons };
}

/**
 * Validate extracted records without mutating or inventing missing fields.
 * Guarantees strict 4-way zero-drop accounting:
 *   total_extracted === valid.length + duplicates.length + invalid.length + manualReview.length
 *
 * @param {Array<{ _provenance?: object, data: object }>} extractedRecords
 * @param {{
 *   existingDbIndex?: { researchIds: Set<string>, titleDistricts: Set<string>, searchTerms?: Map<string, string> } | null,
 *   priorBatchIndex?: { researchIds: Map<string, string>, titleDistricts: Map<string, string>, searchTerms?: Map<string, string> } | null,
 * }} [context]
 */
function validateRecords(extractedRecords, context = {}) {
  const valid = [];
  const duplicates = [];
  const invalid = [];
  const manualReview = [];

  const indices = {
    seenIds: new Map(),
    seenTitleDistrict: new Map(),
    seenSearchTerms: new Map(),
    existingDbIndex: context?.existingDbIndex || null,
    priorBatchIndex: context?.priorBatchIndex || null,
  };

  for (const entry of extractedRecords) {
    const rec = entry.data;
    const { errors, reviewReasons, warnings } = checkRecordSchemaAndSources(rec);

    if (errors.length > 0) {
      invalid.push({
        research_id: rec.research_id ?? null,
        title: rec.title ?? null,
        provenance: entry._provenance || null,
        errors,
        warnings,
        raw_record: rec,
      });
      continue;
    }

    const dup = detectDuplicatesAndOverlaps(rec, indices);

    if (dup.duplicateReasons.length > 0) {
      duplicates.push({
        research_id: dup.idKey,
        title: rec.title,
        district: rec.district,
        provenance: entry._provenance || null,
        duplicate_reasons: dup.duplicateReasons,
        warnings,
        raw_record: rec,
      });
      continue;
    }

    const allReviewReasons = [...reviewReasons, ...dup.aliasOverlapReasons];
    if (allReviewReasons.length > 0) {
      manualReview.push({
        research_id: dup.idKey,
        title: rec.title,
        district: rec.district,
        provenance: entry._provenance || null,
        review_reasons: allReviewReasons,
        warnings,
        raw_record: rec,
      });
      // Register terms so subsequent records in the same batch see this entry too
      indices.seenIds.set(dup.idKey, dup.idKey);
      indices.seenTitleDistrict.set(dup.titleDistrictKey, dup.idKey);
      for (const term of dup.candidateTerms) {
        indices.seenSearchTerms.set(`${dup.normDist}::${term}`, dup.idKey);
      }
      continue;
    }

    indices.seenIds.set(dup.idKey, dup.idKey);
    indices.seenTitleDistrict.set(dup.titleDistrictKey, dup.idKey);
    for (const term of dup.candidateTerms) {
      indices.seenSearchTerms.set(`${dup.normDist}::${term}`, dup.idKey);
    }

    valid.push({
      provenance: entry._provenance || null,
      warnings,
      record: rec,
    });
  }

  const total = extractedRecords.length;
  const classified = valid.length + duplicates.length + invalid.length + manualReview.length;

  return {
    valid,
    duplicates,
    invalid,
    manualReview,
    accounting: {
      total_extracted: total,
      valid_count: valid.length,
      duplicate_count: duplicates.length,
      invalid_count: invalid.length,
      manual_review_count: manualReview.length,
      zero_drop_verified: total === classified,
    },
  };
}

module.exports = {
  RESEARCH_ID_PATTERN,
  VALID_CONFIDENCE,
  VALID_VERIFICATION,
  normalizeText,
  isValidHttpUrl,
  validateRecords,
};
