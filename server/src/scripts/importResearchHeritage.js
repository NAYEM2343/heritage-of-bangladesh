#!/usr/bin/env node
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');
const { extractFromParts, splitPastedParts } = require('./research-ingest/extract');
const { normalizeText, validateRecords } = require('./research-ingest/validate');
const { buildValidationMarkdownReport } = require('./research-ingest/report');

const REPO_ROOT = path.resolve(__dirname, '../../..');
const DEFAULT_DATASET_PATH = path.resolve(
  REPO_ROOT,
  'database/seed/heritage_dhaka_part01.json'
);
const DEFAULT_RESEARCH_DIR = path.resolve(REPO_ROOT, 'research');

const VALID_STATUSES = ['Draft', 'Published', 'Archived'];
const REQUIRED_HERITAGE_COLUMNS = [
  'district_id',
  'category_id',
  'title',
  'summary',
  'details',
  'specialty_tag',
  'attributes_json',
  'status',
  'created_by',
];

const CATEGORY_KEYWORD_RULES = [
  { pattern: /\b(food|cuisine|culinary|sweet|dish)\b/i, slug: 'traditional-food' },
  { pattern: /\b(folk\s*music|song|baul|music|ballad)\b/i, slug: 'folk-music' },
  { pattern: /\b(craft|weaving|jamdani|pottery|handloom|artisan)\b/i, slug: 'arts-and-crafts' },
  { pattern: /\b(agriculture|crop|farming|rice|jute)\b/i, slug: 'agriculture' },
  { pattern: /\b(fruit|mango|jackfruit|lychee)\b/i, slug: 'fruits' },
  { pattern: /\b(flower|floral)\b/i, slug: 'flowers' },
  {
    pattern: /\b(geograph|river|hill|wetland|forest|delta|island)\b/i,
    exclude: /\b(port|bridge|ghat|transport|historic)\b/i,
    slug: 'geography',
  },
  {
    pattern:
      /\b(architectural monument|architectural heritage|military fortification|shikhara|temple|mosque|religious monument|zamindar|rajbari)\b/i,
    exclude: /\b(landscape|settlement|excavat)\b/i,
    slug: 'landmarks',
  },
  {
    pattern:
      /\b(archaeological|fortified|excavat|epigraphic|collection|repository|monastic|historic)\b/i,
    slug: 'history',
  },
  { pattern: /\b(culture|festival|tradition|intangible)\b/i, slug: 'culture' },
];

/**
 * Verified exact destination name aliases (no broad fuzzy matching) for same-site records
 * whose tourist_destinations.name differs from the research title.
 */
const VERIFIED_DESTINATION_ALIASES = {
  'BD-HER-DHA-02-003': ["Baba Adam's Mosque"],
  'BD-HER-DHA-02-010': ['Armenian Church of the Holy Resurrection'],
};

/**
 * Known editorial citation flags surfaced during Draft review without altering raw research.
 */
const EDITORIAL_REVIEW_FLAGS = {
  'BD-HER-DHA-02-013': [
    'Unsupported prose claims (1904 earthquake, Murshid Quli Khan kinship, Isa Khan descent, and adjacent single-domed mausoleum details are not listed in sources[].supports) flagged for subsequent editorial citation correction before publishing.',
  ],
};

/**
 * Truncate text cleanly at a word boundary so it fits within a VARCHAR limit.
 *
 * @param {string | null | undefined} value
 * @param {number} maxLength
 * @returns {{ text: string | null, truncated: boolean }}
 */
function truncateAtWordBoundary(value, maxLength) {
  if (typeof value !== 'string') {
    return { text: null, truncated: false };
  }
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return { text: null, truncated: false };
  }
  if (normalized.length <= maxLength) {
    return { text: normalized, truncated: false };
  }

  const sliceLimit = Math.max(1, maxLength - 3);
  const candidate = normalized.slice(0, sliceLimit);
  const lastSpace = candidate.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(sliceLimit * 0.6) ? candidate.slice(0, lastSpace) : candidate;
  return {
    text: `${cut.replace(/[,;:\-–—\s]+$/, '')}...`,
    truncated: true,
  };
}

/**
 * Resolve a research record's category_suggestion to a canonical heritage_categories.slug.
 *
 * @param {object} record
 * @returns {string}
 */
function resolveHeritageCategorySlug(record) {
  if (typeof record.category_slug === 'string' && record.category_slug.trim()) {
    return record.category_slug.trim().toLowerCase();
  }

  const hint = `${record.category_suggestion || ''} ${record.title || ''}`;
  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (rule.pattern.test(hint) && (!rule.exclude || !rule.exclude.test(hint))) {
      return rule.slug;
    }
  }

  return 'history';
}

/**
 * Build structured multi-paragraph prose for heritage_records.details.
 *
 * @param {object} record
 * @returns {string}
 */
function buildHeritageDetails(record) {
  const sections = [
    record.historical_background,
    record.architectural_description
      ? `Architectural Description: ${record.architectural_description}`
      : null,
    record.archaeological_significance
      ? `Archaeological Significance: ${record.archaeological_significance}`
      : null,
    record.cultural_significance
      ? `Cultural Significance: ${record.cultural_significance}`
      : null,
    record.current_condition ? `Current Condition: ${record.current_condition}` : null,
    record.conservation_status ? `Conservation Status: ${record.conservation_status}` : null,
  ]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);

  return sections.join('\n\n');
}

/**
 * Build the structured attributes_json payload preserving all original research metadata.
 *
 * @param {object} record
 * @param {{ summaryTruncated?: boolean, provenance?: object | null, editorialFlags?: string[] }} [options]
 * @returns {object}
 */
function buildAttributesJson(
  record,
  { summaryTruncated = false, provenance = null, editorialFlags = [] } = {}
) {
  const attrs = {
    research_id: record.research_id || null,
    record_type: record.record_type || 'heritage',
    local_name: record.local_name ?? null,
    alternative_names: Array.isArray(record.alternative_names) ? record.alternative_names : [],
    category_suggestion: record.category_suggestion || null,
    historical_period: record.historical_period ?? null,
    establishment_date: record.establishment_date ?? null,
    associated_people: Array.isArray(record.associated_people) ? record.associated_people : [],
    associated_events: Array.isArray(record.associated_events) ? record.associated_events : [],
    current_condition: record.current_condition ?? null,
    conservation_status: record.conservation_status ?? null,
    visitor_information: record.visitor_information ?? null,
    latitude: record.latitude ?? null,
    longitude: record.longitude ?? null,
    coordinate_source: record.coordinate_source ?? null,
    image_references: Array.isArray(record.image_references) ? record.image_references : [],
    sources: Array.isArray(record.sources) ? record.sources : [],
    confidence: record.confidence || null,
    verification_status: record.verification_status || null,
    uncertainties: Array.isArray(record.uncertainties) ? record.uncertainties : [],
    duplicate_search_terms: Array.isArray(record.duplicate_search_terms)
      ? record.duplicate_search_terms
      : [],
  };

  if (provenance) {
    attrs.provenance = provenance;
  }

  if (Array.isArray(editorialFlags) && editorialFlags.length > 0) {
    attrs.editorial_review_flags = editorialFlags;
  }

  if (summaryTruncated && typeof record.summary === 'string' && record.summary.trim()) {
    attrs.full_summary = record.summary.trim();
  }

  return attrs;
}

/**
 * Resolve the target heritage_records.status value aligned with heritage.service.js.
 *
 * @param {object} record
 * @param {string | undefined} overrideStatus
 * @returns {'Draft' | 'Published' | 'Archived'}
 */
function resolveRecordStatus(record, overrideStatus) {
  if (overrideStatus) {
    const match = VALID_STATUSES.find(
      (s) => s.toLowerCase() === String(overrideStatus).trim().toLowerCase()
    );
    if (!match) {
      throw new Error(
        `Invalid status override "${overrideStatus}"; expected ${VALID_STATUSES.join(', ')}`
      );
    }
    return match;
  }

  if (record.verification_status === 'verified') {
    return 'Published';
  }
  return 'Draft';
}

/**
 * Map a validated research record into live `heritage_records` columns.
 * Validates district/division/category mappings when dbContext is provided.
 *
 * @param {object} record
 * @param {{
 *   dbContext?: object | null,
 *   districtId?: number | null,
 *   categoryId?: number | null,
 *   createdBy?: number | null,
 *   statusOverride?: string,
 *   provenance?: object | null,
 *   editorialFlags?: string[],
 * }} [options]
 * @returns {{ row: object, categorySlug: string, mappingErrors: string[] }}
 */
function mapResearchRecordToRow(
  record,
  {
    dbContext = null,
    districtId = null,
    categoryId = null,
    createdBy = null,
    statusOverride,
    provenance = null,
    editorialFlags = [],
  } = {}
) {
  const mappingErrors = [];
  const categorySlug = resolveHeritageCategorySlug(record);
  let resolvedDistrictId = districtId;
  let resolvedCategoryId = categoryId;
  const resolvedCreatedBy = dbContext ? dbContext.createdBy : createdBy;

  if (dbContext) {
    const distKey = String(record.district || '').trim().toLowerCase();
    const districtRow =
      dbContext.districtByName.get(distKey) || dbContext.districtBySlug.get(distKey);

    if (!districtRow) {
      mappingErrors.push(`District "${record.district}" not found in districts table.`);
    } else {
      if (
        typeof record.division === 'string' &&
        record.division.trim() &&
        districtRow.division_name.trim().toLowerCase() !== record.division.trim().toLowerCase()
      ) {
        mappingErrors.push(
          `Division mismatch: "${record.district}" belongs to "${districtRow.division_name}", not "${record.division}".`
        );
      }
      resolvedDistrictId = districtRow.id;
    }

    const mappedCatId = dbContext.categoryIdBySlug.get(categorySlug);
    if (!mappedCatId) {
      mappingErrors.push(
        `Resolved heritage category slug "${categorySlug}" not found in heritage_categories table.`
      );
    } else {
      resolvedCategoryId = mappedCatId;
    }

    for (const col of REQUIRED_HERITAGE_COLUMNS) {
      if (!dbContext.existingColumns.has(col)) {
        mappingErrors.push(`Live heritage_records table is missing expected column "${col}".`);
      }
    }
  }

  const { text: summary, truncated: summaryTruncated } = truncateAtWordBoundary(
    record.summary,
    500
  );
  const { text: specialtyTag } = truncateAtWordBoundary(record.category_suggestion, 120);
  const details = buildHeritageDetails(record);
  if (!details) {
    mappingErrors.push('Constructed details narrative is empty.');
  }

  const attributesJson = buildAttributesJson(record, {
    summaryTruncated,
    provenance,
    editorialFlags,
  });
  const status = resolveRecordStatus(record, statusOverride);

  const row = {
    district_id: resolvedDistrictId,
    category_id: resolvedCategoryId,
    title: String(record.title || '').trim(),
    summary,
    details,
    specialty_tag: specialtyTag,
    attributes_json: attributesJson,
    status,
    created_by: resolvedCreatedBy ?? null,
  };

  return { row, categorySlug, mappingErrors };
}

/**
 * Read-only inspection of live MySQL schema, reference tables, destinations, and existing heritage_records.
 *
 * @param {import('mysql2/promise').Pool | import('mysql2/promise').PoolConnection} db
 */
async function loadDbContext(db) {
  const [cols] = await db.query('SHOW COLUMNS FROM heritage_records');
  const existingColumns = new Set(cols.map((c) => c.Field));

  const [districtRows] = await db.query(
    `SELECT d.id, d.name, d.slug, d.division_id, dv.name AS division_name
     FROM districts d
     JOIN divisions dv ON dv.id = d.division_id`
  );
  const districtByName = new Map(
    districtRows.map((d) => [String(d.name).trim().toLowerCase(), d])
  );
  const districtBySlug = new Map(
    districtRows.map((d) => [String(d.slug).trim().toLowerCase(), d])
  );
  const districtNameById = new Map(
    districtRows.map((d) => [d.id, normalizeText(d.name)])
  );
  const districtDisplayById = new Map(
    districtRows.map((d) => [d.id, d.name])
  );

  const [categoryRows] = await db.query('SELECT id, slug FROM heritage_categories');
  const categoryIdBySlug = new Map(
    categoryRows.map((c) => [String(c.slug).trim().toLowerCase(), c.id])
  );

  const [adminRows] = await db.query(
    `SELECT u.id
     FROM users u
     JOIN user_roles ur ON ur.user_id = u.id
     JOIN roles r ON r.id = ur.role_id
     WHERE r.role_code = 'ADMIN'
     ORDER BY u.id ASC
     LIMIT 1`
  );
  const createdBy = adminRows.length > 0 ? adminRows[0].id : null;

  const [existingRows] = await db.query(
    'SELECT id, district_id, title, attributes_json FROM heritage_records'
  );
  const researchIds = new Set();
  const titleDistricts = new Set();
  const searchTerms = new Map();

  for (const row of existingRows) {
    const distNorm = districtNameById.get(row.district_id) || '';
    const titleNorm = normalizeText(row.title);
    if (distNorm && titleNorm) {
      titleDistricts.add(`${distNorm}::${titleNorm}`);
    }

    let attrs = row.attributes_json;
    if (typeof attrs === 'string') {
      try {
        attrs = JSON.parse(attrs);
      } catch {
        attrs = null;
      }
    }
    const refLabel = attrs?.research_id ? String(attrs.research_id).trim() : `db#${row.id}`;
    if (attrs?.research_id) {
      researchIds.add(String(attrs.research_id).trim());
    }
    if (distNorm && titleNorm) {
      searchTerms.set(`${distNorm}::${titleNorm}`, refLabel);
    }
    const aliases = [
      ...(Array.isArray(attrs?.alternative_names) ? attrs.alternative_names : []),
      ...(Array.isArray(attrs?.duplicate_search_terms) ? attrs.duplicate_search_terms : []),
    ];
    for (const alias of aliases) {
      const termNorm = normalizeText(alias);
      if (distNorm && termNorm && !searchTerms.has(`${distNorm}::${termNorm}`)) {
        searchTerms.set(`${distNorm}::${termNorm}`, refLabel);
      }
    }
  }

  let destinationsById = new Map();
  let destinationsByDistrict = new Map();
  let linkedDestinationIds = new Set();

  const [destTableRows] = await db.query("SHOW TABLES LIKE 'tourist_destinations'");
  if (destTableRows.length > 0) {
    const [destRows] = await db.query(
      'SELECT id, district_id, name, status FROM tourist_destinations'
    );
    destinationsById = new Map(destRows.map((d) => [d.id, d]));
    for (const d of destRows) {
      const list = destinationsByDistrict.get(d.district_id) || [];
      list.push(d);
      destinationsByDistrict.set(d.district_id, list);
    }
  }

  const [linkTableRows] = await db.query("SHOW TABLES LIKE 'destination_heritage_links'");
  if (linkTableRows.length > 0) {
    const [linkRows] = await db.query('SELECT destination_id FROM destination_heritage_links');
    linkedDestinationIds = new Set(linkRows.map((l) => l.destination_id));
  }

  return {
    existingColumns,
    districtByName,
    districtBySlug,
    districtDisplayById,
    categoryIdBySlug,
    createdBy,
    existingDbIndex: { researchIds, titleDistricts, searchTerms },
    destinationsById,
    destinationsByDistrict,
    linkedDestinationIds,
  };
}

/**
 * Load normalized records from previously saved batches in research/normalized/
 * so cross-batch duplicates are caught even in offline previews.
 *
 * @param {string} researchDir
 * @param {string} currentBatchId
 */
async function loadPriorBatchIndex(researchDir, currentBatchId) {
  const normDir = path.join(researchDir, 'normalized');
  const researchIds = new Map();
  const titleDistricts = new Map();
  const searchTerms = new Map();

  let entries = [];
  try {
    entries = await fsp.readdir(normDir);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { researchIds, titleDistricts, searchTerms };
    }
    throw err;
  }

  for (const file of entries) {
    if (!file.endsWith('.json')) continue;
    const batchName = file.slice(0, -5);
    if (batchName === currentBatchId) continue;

    try {
      const payload = JSON.parse(await fsp.readFile(path.join(normDir, file), 'utf8'));
      const items = Array.isArray(payload?.ready_to_insert) ? payload.ready_to_insert : [];
      for (const item of items) {
        const rec = item.normalized_record || item;
        if (!rec || !rec.research_id) continue;
        const idKey = String(rec.research_id).trim();
        const distNorm = normalizeText(rec.district);
        const titleNorm = normalizeText(rec.title);
        researchIds.set(idKey, batchName);
        if (distNorm && titleNorm) {
          titleDistricts.set(`${distNorm}::${titleNorm}`, `${batchName}:${idKey}`);
        }
        const terms = [
          rec.title,
          ...(Array.isArray(rec.alternative_names) ? rec.alternative_names : []),
          ...(Array.isArray(rec.duplicate_search_terms) ? rec.duplicate_search_terms : []),
        ]
          .map(normalizeText)
          .filter(Boolean);
        for (const term of terms) {
          if (distNorm && !searchTerms.has(`${distNorm}::${term}`)) {
            searchTerms.set(`${distNorm}::${term}`, idKey);
          }
        }
      }
    } catch {
      // Ignore unreadable non-batch files in research/normalized
    }
  }

  return { researchIds, titleDistricts, searchTerms };
}

function computePreviewHash(previewCore) {
  return crypto.createHash('sha256').update(JSON.stringify(previewCore), 'utf8').digest('hex');
}

function collectExactDestinationCandidates(record) {
  const candidates = new Set();
  if (typeof record.title === 'string' && record.title.trim()) {
    candidates.add(record.title.trim().toLowerCase());
  }
  if (Array.isArray(record.alternative_names)) {
    for (const alt of record.alternative_names) {
      if (typeof alt === 'string' && alt.trim()) {
        candidates.add(alt.trim().toLowerCase());
      }
    }
  }
  if (Array.isArray(record.duplicate_search_terms) && record.duplicate_search_terms.length > 0) {
    const primarySearchTerm = record.duplicate_search_terms[0];
    if (typeof primarySearchTerm === 'string' && primarySearchTerm.trim()) {
      candidates.add(primarySearchTerm.trim().toLowerCase());
    }
  }
  const explicitAliases = VERIFIED_DESTINATION_ALIASES[record.research_id];
  if (Array.isArray(explicitAliases)) {
    for (const alias of explicitAliases) {
      candidates.add(alias.trim().toLowerCase());
    }
  }
  return candidates;
}

function resolveProposedDestinationLinks({
  record,
  districtId,
  dbContext,
  explicitDestinationLinks = null,
}) {
  if (!dbContext) return [];

  const researchId = String(record.research_id || '').trim();
  const districtName = dbContext.districtDisplayById.get(districtId) || record.district;

  if (explicitDestinationLinks && explicitDestinationLinks.size > 0) {
    const requestedIds = explicitDestinationLinks.get(researchId) || [];
    return requestedIds.map((destId) => {
      const dest = dbContext.destinationsById.get(destId);
      if (!dest) {
        throw new Error(
          `Requested destination_id ${destId} for ${researchId} does not exist in tourist_destinations.`
        );
      }
      if (dest.district_id !== districtId) {
        throw new Error(
          `District mismatch for destination_id ${destId} (${dest.name}): belongs to district_id=${dest.district_id}, expected district_id=${districtId} (${districtName}).`
        );
      }
      const candidates = collectExactDestinationCandidates(record);
      if (!candidates.has(String(dest.name).trim().toLowerCase())) {
        throw new Error(
          `Destination ${destId} ("${dest.name}") is not in verified exact title/alias candidates for ${researchId}.`
        );
      }
      return {
        research_id: researchId,
        heritage_title: record.title,
        destination_id: dest.id,
        destination_name: dest.name,
        district_id: dest.district_id,
        district_name: districtName,
        already_linked: dbContext.linkedDestinationIds.has(dest.id),
      };
    });
  }

  const candidates = collectExactDestinationCandidates(record);
  const districtDests = dbContext.destinationsByDistrict.get(districtId) || [];
  const matches = [];
  for (const dest of districtDests) {
    if (candidates.has(String(dest.name).trim().toLowerCase())) {
      matches.push({
        research_id: researchId,
        heritage_title: record.title,
        destination_id: dest.id,
        destination_name: dest.name,
        district_id: dest.district_id,
        district_name: districtName,
        already_linked: dbContext.linkedDestinationIds.has(dest.id),
      });
    }
  }
  return matches;
}

/**
 * Run the non-destructive ingestion, extraction, validation, mapping, and preview stage.
 * Guarantees ZERO database writes.
 *
 * @param {{
 *   batchId: string,
 *   parts: Array<{ partNumber: number, label: string, content: string }>,
 *   researchDir?: string,
 *   dbContext?: object | null,
 *   statusOverride?: string,
 *   includeIds?: Set<string> | null,
 *   excludeIds?: Set<string> | null,
 *   explicitDestinationLinks?: Map<string, number[]> | null,
 * }} options
 */
async function runIngestPreview({
  batchId,
  parts,
  researchDir = DEFAULT_RESEARCH_DIR,
  dbContext = null,
  statusOverride,
  includeIds = null,
  excludeIds = null,
  explicitDestinationLinks = null,
}) {
  if (!batchId || !String(batchId).trim()) {
    throw new Error('batchId is required for ingest preview.');
  }
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error('At least one raw input part is required.');
  }

  const rawDir = path.join(researchDir, 'raw', batchId);
  const normDir = path.join(researchDir, 'normalized');
  const repDir = path.join(researchDir, 'reports');
  await fsp.mkdir(rawDir, { recursive: true });
  await fsp.mkdir(normDir, { recursive: true });
  await fsp.mkdir(repDir, { recursive: true });

  for (const part of parts) {
    const ext = part.label && part.label.endsWith('.json') ? '.json' : '.md';
    const fname = `part-${String(part.partNumber).padStart(2, '0')}${ext}`;
    await fsp.writeFile(path.join(rawDir, fname), part.content, 'utf8');
  }

  const { extractedRecords, malformedBlocks, rawMetadata } = extractFromParts(parts);
  await fsp.writeFile(
    path.join(rawDir, 'manifest.json'),
    JSON.stringify({ batch_id: batchId, parts: rawMetadata }, null, 2),
    'utf8'
  );

  // Filter records by approved scope if includeIds or excludeIds are specified
  const scopedRecords = [];
  const excluded = [];

  for (const entry of extractedRecords) {
    const recId = String(entry?.data?.research_id || '').trim();
    const isExcludedByDeny = Boolean(excludeIds && excludeIds.size > 0 && excludeIds.has(recId));
    const isExcludedByAllow = Boolean(includeIds && includeIds.size > 0 && !includeIds.has(recId));

    if (isExcludedByDeny || isExcludedByAllow) {
      excluded.push({
        research_id: recId || 'NO_ID',
        title: entry?.data?.title || 'UNTITLED',
        district: entry?.data?.district || 'UNKNOWN',
        reason: isExcludedByDeny
          ? 'Explicitly excluded by approved batch scope filter.'
          : 'Not included in approved batch allowlist.',
      });
      continue;
    }

    scopedRecords.push(entry);
  }

  const priorBatchIndex = await loadPriorBatchIndex(researchDir, batchId);
  const validation = validateRecords(scopedRecords, {
    existingDbIndex: dbContext?.existingDbIndex || null,
    priorBatchIndex,
  });

  const readyToInsert = [];
  const invalid = [...validation.invalid];
  const proposedDestinationLinks = [];

  for (const item of validation.valid) {
    const recId = String(item.record.research_id || '').trim();
    const editorialFlags = EDITORIAL_REVIEW_FLAGS[recId] || [];
    const warnings = [...item.warnings, ...editorialFlags];

    const mapped = mapResearchRecordToRow(item.record, {
      dbContext,
      statusOverride,
      provenance: item.provenance,
      editorialFlags,
    });

    if (mapped.mappingErrors.length > 0) {
      invalid.push({
        research_id: item.record.research_id ?? null,
        title: item.record.title ?? null,
        provenance: item.provenance,
        errors: mapped.mappingErrors,
        warnings,
        raw_record: item.record,
      });
      continue;
    }

    const links = resolveProposedDestinationLinks({
      record: item.record,
      districtId: mapped.row.district_id,
      dbContext,
      explicitDestinationLinks,
    });
    proposedDestinationLinks.push(...links);

    readyToInsert.push({
      provenance: item.provenance,
      warnings,
      category_slug: mapped.categorySlug,
      approved_destination_ids: links.map((l) => l.destination_id),
      normalized_record: item.record,
      db_row: mapped.row,
    });
  }

  // Verify every explicitly requested destination link belonged to a valid included record
  if (explicitDestinationLinks && explicitDestinationLinks.size > 0) {
    const includedIdsSet = new Set(readyToInsert.map((r) => r.normalized_record.research_id));
    for (const [reqId] of explicitDestinationLinks.entries()) {
      if (!includedIdsSet.has(reqId)) {
        throw new Error(
          `Explicit destination link requested for "${reqId}", which is not in ready_to_insert.`
        );
      }
    }
  }

  const accounting = {
    total_extracted: extractedRecords.length,
    valid_count: readyToInsert.length,
    excluded_count: excluded.length,
    duplicate_count: validation.duplicates.length,
    invalid_count: invalid.length,
    manual_review_count: validation.manualReview.length,
    zero_drop_verified:
      extractedRecords.length ===
      readyToInsert.length +
        excluded.length +
        validation.duplicates.length +
        invalid.length +
        validation.manualReview.length,
  };

  const previewCore = {
    batch_id: batchId,
    ready_to_insert: readyToInsert,
  };
  const previewHash = computePreviewHash(previewCore);

  const summary = {
    batch_id: batchId,
    generated_at: new Date().toISOString(),
    db_checked: Boolean(dbContext),
    preview_hash: previewHash,
    raw_parts: rawMetadata,
    accounting,
    ready_to_insert: readyToInsert,
    proposed_destination_links: proposedDestinationLinks,
    excluded,
    duplicates: validation.duplicates,
    manual_review: validation.manualReview,
    invalid,
    malformed_blocks: malformedBlocks,
  };

  const normalizedPath = path.join(normDir, `${batchId}.json`);
  const reportJsonPath = path.join(repDir, `${batchId}-validation.json`);
  const reportMdPath = path.join(repDir, `${batchId}-validation.md`);

  await fsp.writeFile(normalizedPath, JSON.stringify(previewCore, null, 2), 'utf8');
  await fsp.writeFile(reportJsonPath, JSON.stringify(summary, null, 2), 'utf8');
  await fsp.writeFile(reportMdPath, buildValidationMarkdownReport(summary), 'utf8');

  return {
    ...summary,
    paths: {
      rawDir,
      normalizedPath,
      reportJsonPath,
      reportMdPath,
    },
  };
}

async function linkApprovedDestinations(
  connection,
  { record, districtId, heritageRecordId, approvedDestinationIds = null }
) {
  let destRows = [];

  if (Array.isArray(approvedDestinationIds)) {
    if (approvedDestinationIds.length === 0) return 0;
    const placeholders = approvedDestinationIds.map(() => '?').join(', ');
    const [rows] = await connection.query(
      `SELECT id, district_id, name FROM tourist_destinations WHERE id IN (${placeholders})`,
      approvedDestinationIds
    );
    for (const dest of rows) {
      if (dest.district_id !== districtId) {
        throw new Error(
          `District mismatch when linking destination ${dest.id} to heritage record ${heritageRecordId}`
        );
      }
    }
    destRows = rows;
  } else {
    const candidates = collectExactDestinationCandidates(record);
    if (candidates.size === 0) return 0;
    const [rows] = await connection.query(
      'SELECT id, name FROM tourist_destinations WHERE district_id = ?',
      [districtId]
    );
    destRows = rows.filter((d) => candidates.has(String(d.name).trim().toLowerCase()));
  }

  let linksInserted = 0;
  for (const dest of destRows) {
    const [existingLink] = await connection.query(
      `SELECT id FROM destination_heritage_links
       WHERE destination_id = ? AND heritage_record_id = ?
       LIMIT 1`,
      [dest.id, heritageRecordId]
    );
    if (existingLink.length === 0) {
      await connection.query(
        'INSERT INTO destination_heritage_links (destination_id, heritage_record_id) VALUES (?, ?)',
        [dest.id, heritageRecordId]
      );
      linksInserted += 1;
    }
  }

  return linksInserted;
}

/**
 * Transactional, idempotent importer requiring explicit human approval and matching preview hash.
 * Preserves existing records strictly (never overwrites).
 *
 * @param {import('mysql2/promise').PoolConnection} connection
 * @param {{
 *   batchId: string,
 *   approve: boolean,
 *   previewHash: string,
 *   researchDir?: string,
 *   linkDestinations?: boolean,
 * }} options
 */
async function importApprovedBatch(
  connection,
  {
    batchId,
    approve = false,
    previewHash = null,
    researchDir = DEFAULT_RESEARCH_DIR,
    linkDestinations = true,
  }
) {
  if (!batchId || !String(batchId).trim()) {
    throw new Error('Missing required batchId for import.');
  }
  if (!approve || !previewHash) {
    throw new Error(
      `BLOCKED: Database writes require explicit --approve and --preview-hash for batch "${batchId}".`
    );
  }

  const normalizedPath = path.join(researchDir, 'normalized', `${batchId}.json`);
  const payload = JSON.parse(await fsp.readFile(normalizedPath, 'utf8'));
  const actualHash = computePreviewHash(payload);
  if (actualHash !== previewHash) {
    throw new Error(
      `BLOCKED: Preview hash mismatch for batch "${batchId}" (expected ${previewHash}, actual ${actualHash}).`
    );
  }

  const dbContext = await loadDbContext(connection);
  for (const col of REQUIRED_HERITAGE_COLUMNS) {
    if (!dbContext.existingColumns.has(col)) {
      throw new Error(`Live heritage_records table is missing expected column "${col}".`);
    }
  }

  let canLinkDestinations = false;
  if (linkDestinations) {
    const [linkTableRows] = await connection.query(
      "SHOW TABLES LIKE 'destination_heritage_links'"
    );
    canLinkDestinations = linkTableRows.length > 0;
  }

  const summary = {
    batch_id: batchId,
    totalInBatch: Array.isArray(payload.ready_to_insert) ? payload.ready_to_insert.length : 0,
    inserted: 0,
    skipped: 0,
    destinationLinksInserted: 0,
    items: [],
  };

  for (const item of payload.ready_to_insert || []) {
    const record = item.normalized_record;
    const editorialFlags = Array.isArray(item.db_row?.attributes_json?.editorial_review_flags)
      ? item.db_row.attributes_json.editorial_review_flags
      : EDITORIAL_REVIEW_FLAGS[record.research_id] || [];

    const mapped = mapResearchRecordToRow(record, {
      dbContext,
      statusOverride: item.db_row?.status,
      provenance: item.provenance || null,
      editorialFlags,
    });
    if (mapped.mappingErrors.length > 0) {
      throw new Error(
        `Schema mapping failed for ${record.research_id}: ${mapped.mappingErrors.join('; ')}`
      );
    }

    const row = mapped.row;
    const researchId = record.research_id.trim();

    const [existingRows] = await connection.query(
      `SELECT id, status
       FROM heritage_records
       WHERE JSON_UNQUOTE(JSON_EXTRACT(attributes_json, '$.research_id')) = ?
          OR (district_id = ? AND LOWER(title) = LOWER(?))
       ORDER BY id ASC
       LIMIT 1`,
      [researchId, row.district_id, row.title]
    );

    let recordId;
    let action;

    if (existingRows.length > 0) {
      recordId = existingRows[0].id;
      summary.skipped += 1;
      action = 'skipped_existing';
    } else {
      const [insertRes] = await connection.query(
        `INSERT INTO heritage_records
         (district_id, category_id, title, summary, details, specialty_tag, attributes_json, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.district_id,
          row.category_id,
          row.title,
          row.summary,
          row.details,
          row.specialty_tag,
          JSON.stringify(row.attributes_json),
          row.status,
          row.created_by,
        ]
      );
      recordId = insertRes.insertId;
      summary.inserted += 1;
      action = 'inserted';
    }

    let linkedCount = 0;
    if (canLinkDestinations) {
      linkedCount = await linkApprovedDestinations(connection, {
        record,
        districtId: row.district_id,
        heritageRecordId: recordId,
        approvedDestinationIds: Array.isArray(item.approved_destination_ids)
          ? item.approved_destination_ids
          : null,
      });
      summary.destinationLinksInserted += linkedCount;
    }

    summary.items.push({
      research_id: researchId,
      recordId,
      district_id: row.district_id,
      category_id: row.category_id,
      status: existingRows.length > 0 ? existingRows[0].status : row.status,
      action,
      destinationLinksInserted: linkedCount,
    });
  }

  return summary;
}

/**
 * Legacy-compatible programmatic helper validating raw JSON arrays before calling code.
 *
 * @param {Array<object>} records
 */
function validateResearchRecords(records) {
  const wrapped = (Array.isArray(records) ? records : []).map((data, index) => ({
    _provenance: { part_number: 1, block_index: 1, item_index: index },
    data,
  }));
  const result = validateRecords(wrapped);
  if (result.invalid.length > 0) {
    const first = result.invalid[0];
    throw new Error(
      `Validation failed for ${first.research_id || 'record'}: ${first.errors.join('; ')}`
    );
  }
  if (result.duplicates.length > 0) {
    const first = result.duplicates[0];
    throw new Error(
      `Duplicate record ${first.research_id}: ${first.duplicate_reasons.join('; ')}`
    );
  }
}

async function readStdinAll() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readInteractiveParts() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const parts = [];
  let partNum = 1;
  let buffer = [];

  console.log('Paste Gemini output for Part 1.');
  console.log('Type ::NEXT_PART:: on its own line for a continuation part, or ::END:: to finish.\n');

  for await (const line of rl) {
    const trimmed = line.trim();
    if (trimmed === '::NEXT_PART::') {
      parts.push({
        partNumber: partNum,
        label: `pasted-part-${String(partNum).padStart(2, '0')}`,
        content: buffer.join('\n'),
      });
      partNum += 1;
      buffer = [];
      console.log(`\n--- Ready for Part ${partNum} (type ::NEXT_PART:: or ::END::) ---`);
    } else if (trimmed === '::END::') {
      if (buffer.length > 0) {
        parts.push({
          partNumber: partNum,
          label: `pasted-part-${String(partNum).padStart(2, '0')}`,
          content: buffer.join('\n'),
        });
      }
      rl.close();
      break;
    } else {
      buffer.push(line);
    }
  }
  return parts;
}

function parseDestinationLinksArg(rawValue) {
  const linkMap = new Map();
  for (const pair of String(rawValue || '').split(',')) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const [researchId, destIdStr] = trimmed.split(':').map((s) => s.trim());
    const destId = Number(destIdStr);
    if (!researchId || !Number.isInteger(destId) || destId <= 0) {
      throw new Error(
        `Invalid --destination-links pair "${trimmed}"; expected <research_id>:<positive_integer>`
      );
    }
    const existing = linkMap.get(researchId) || [];
    if (!existing.includes(destId)) {
      existing.push(destId);
    }
    linkMap.set(researchId, existing);
  }
  return linkMap;
}

function parseCliArgs(argv) {
  const options = {
    batchId: null,
    files: [],
    researchDir: DEFAULT_RESEARCH_DIR,
    statusOverride: undefined,
    offline: false,
    multiPart: false,
    approve: false,
    previewHash: null,
    linkDestinations: true,
    overwriteRequested: false,
    includeIds: null,
    excludeIds: null,
    explicitDestinationLinks: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--batch' && argv[i + 1]) {
      options.batchId = argv[i + 1];
      i += 1;
    } else if (arg === '--file' && argv[i + 1]) {
      options.files.push(path.resolve(process.cwd(), argv[i + 1]));
      i += 1;
    } else if (arg === '--research-dir' && argv[i + 1]) {
      options.researchDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg === '--publish') {
      options.statusOverride = 'Published';
    } else if (arg === '--status' && argv[i + 1]) {
      options.statusOverride = argv[i + 1];
      i += 1;
    } else if (arg === '--offline') {
      options.offline = true;
    } else if (arg === '--multi-part') {
      options.multiPart = true;
    } else if (arg === '--approve') {
      options.approve = true;
    } else if (arg === '--preview-hash' && argv[i + 1]) {
      options.previewHash = argv[i + 1];
      i += 1;
    } else if (arg === '--no-link-destinations') {
      options.linkDestinations = false;
    } else if (arg === '--include-ids' && argv[i + 1]) {
      options.includeIds = new Set(
        argv[i + 1]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      i += 1;
    } else if (arg === '--exclude-ids' && argv[i + 1]) {
      options.excludeIds = new Set(
        argv[i + 1]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      i += 1;
    } else if (arg === '--destination-links' && argv[i + 1]) {
      options.explicitDestinationLinks = parseDestinationLinksArg(argv[i + 1]);
      i += 1;
    } else if (arg === '--update' || arg === '--overwrite') {
      options.overwriteRequested = true;
    }
  }

  return options;
}

async function collectInputParts(options) {
  if (options.files.length > 0) {
    const parts = [];
    for (let i = 0; i < options.files.length; i += 1) {
      const content = await fsp.readFile(options.files[i], 'utf8');
      parts.push({
        partNumber: i + 1,
        label: path.basename(options.files[i]),
        content,
      });
    }
    return parts;
  }

  if (options.multiPart) {
    return readInteractiveParts();
  }

  if (!process.stdin.isTTY) {
    const pasted = await readStdinAll();
    if (pasted.trim()) {
      return splitPastedParts(pasted);
    }
  }

  if (fs.existsSync(DEFAULT_DATASET_PATH)) {
    const content = await fsp.readFile(DEFAULT_DATASET_PATH, 'utf8');
    return [{ partNumber: 1, label: path.basename(DEFAULT_DATASET_PATH), content }];
  }

  return [];
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));

  if (options.overwriteRequested) {
    console.error('BLOCKED: Existing records are strictly preserved and cannot be overwritten.');
    process.exitCode = 1;
    await pool.end();
    return;
  }

  // Stage 2: Explicit approval required before any DB write
  if (options.approve || options.previewHash) {
    let connection = null;
    try {
      if (!options.approve || !options.previewHash || !options.batchId) {
        throw new Error(
          'BLOCKED: Database import requires --batch <id> --approve --preview-hash <hash>.'
        );
      }
      connection = await pool.getConnection();
      await connection.beginTransaction();
      const result = await importApprovedBatch(connection, {
        batchId: options.batchId,
        approve: options.approve,
        previewHash: options.previewHash,
        researchDir: options.researchDir,
        linkDestinations: options.linkDestinations,
      });
      await connection.commit();
      console.log('Research heritage import complete:', JSON.stringify(result, null, 2));
    } catch (error) {
      if (connection) {
        await connection.rollback();
      }
      console.error(error.message);
      process.exitCode = 1;
    } finally {
      if (connection) {
        connection.release();
      }
      await pool.end();
    }
    return;
  }

  // Stage 1: Safe preview / validation mode (ZERO DB writes)
  try {
    const parts = await collectInputParts(options);
    if (parts.length === 0) {
      throw new Error(
        'No input provided. Pass --file <path>, --multi-part, or pipe Gemini output via stdin.'
      );
    }

    const batchId =
      options.batchId || `batch-${new Date().toISOString().replace(/[:.]/g, '-')}`;

    let dbContext = null;
    if (!options.offline && process.env.DB_HOST && process.env.DB_NAME) {
      dbContext = await loadDbContext(pool);
    }

    const preview = await runIngestPreview({
      batchId,
      parts,
      researchDir: options.researchDir,
      dbContext,
      statusOverride: options.statusOverride,
      includeIds: options.includeIds,
      excludeIds: options.excludeIds,
      explicitDestinationLinks: options.explicitDestinationLinks,
    });

    console.log('\nResearch heritage preview complete (ZERO database rows written).');
    console.log(`- Batch ID:              ${preview.batch_id}`);
    console.log(`- Raw reports saved:     ${preview.paths.rawDir}`);
    console.log(`- Normalized JSON:       ${preview.paths.normalizedPath}`);
    console.log(`- Validation report:     ${preview.paths.reportMdPath}`);
    console.log(`- Ready to insert:       ${preview.ready_to_insert.length}`);
    console.log(`- Proposed dest links:   ${preview.proposed_destination_links.length}`);
    console.log(`- Excluded by scope:     ${preview.excluded.length}`);
    console.log(`- Duplicates skipped:    ${preview.duplicates.length}`);
    console.log(`- Manual review held:    ${preview.manual_review.length}`);
    console.log(`- Invalid records:       ${preview.invalid.length}`);
    console.log(`- Malformed JSON blocks: ${preview.malformed_blocks.length}`);
    console.log(`- Preview Hash:          ${preview.preview_hash}`);
  } catch (error) {
    console.error('Research heritage preview failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  DEFAULT_DATASET_PATH,
  DEFAULT_RESEARCH_DIR,
  REQUIRED_HERITAGE_COLUMNS,
  VERIFIED_DESTINATION_ALIASES,
  EDITORIAL_REVIEW_FLAGS,
  truncateAtWordBoundary,
  resolveHeritageCategorySlug,
  buildHeritageDetails,
  buildAttributesJson,
  resolveRecordStatus,
  mapResearchRecordToRow,
  loadDbContext,
  loadPriorBatchIndex,
  computePreviewHash,
  runIngestPreview,
  importApprovedBatch,
  validateResearchRecords,
  parseDestinationLinksArg,
  parseCliArgs,
};
