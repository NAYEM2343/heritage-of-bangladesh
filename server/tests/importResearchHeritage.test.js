process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const {
  fingerprintRaw,
  splitPastedParts,
  extractFromParts,
} = require('../src/scripts/research-ingest/extract');
const { validateRecords } = require('../src/scripts/research-ingest/validate');
const {
  DEFAULT_DATASET_PATH,
  truncateAtWordBoundary,
  resolveHeritageCategorySlug,
  buildHeritageDetails,
  resolveRecordStatus,
  mapResearchRecordToRow,
  loadDbContext,
  runIngestPreview,
  importApprovedBatch,
  validateResearchRecords,
  parseDestinationLinksArg,
  parseCliArgs,
} = require('../src/scripts/importResearchHeritage');

function buildMockDbFixtures() {
  return {
    columns: [
      { Field: 'id' },
      { Field: 'district_id' },
      { Field: 'category_id' },
      { Field: 'title' },
      { Field: 'summary' },
      { Field: 'details' },
      { Field: 'specialty_tag' },
      { Field: 'attributes_json' },
      { Field: 'status' },
      { Field: 'created_by' },
      { Field: 'created_at' },
      { Field: 'updated_at' },
    ],
    districts: [
      { id: 1, name: 'Dhaka', slug: 'dhaka', division_id: 1, division_name: 'Dhaka' },
      { id: 2, name: 'Faridpur', slug: 'faridpur', division_id: 1, division_name: 'Dhaka' },
      { id: 3, name: 'Gazipur', slug: 'gazipur', division_id: 1, division_name: 'Dhaka' },
      { id: 4, name: 'Gopalganj', slug: 'gopalganj', division_id: 1, division_name: 'Dhaka' },
      { id: 5, name: 'Kishoreganj', slug: 'kishoreganj', division_id: 1, division_name: 'Dhaka' },
      { id: 6, name: 'Madaripur', slug: 'madaripur', division_id: 1, division_name: 'Dhaka' },
      { id: 7, name: 'Manikganj', slug: 'manikganj', division_id: 1, division_name: 'Dhaka' },
      { id: 8, name: 'Munshiganj', slug: 'munshiganj', division_id: 1, division_name: 'Dhaka' },
      { id: 9, name: 'Narayanganj', slug: 'narayanganj', division_id: 1, division_name: 'Dhaka' },
      { id: 10, name: 'Narsingdi', slug: 'narsingdi', division_id: 1, division_name: 'Dhaka' },
      { id: 13, name: 'Tangail', slug: 'tangail', division_id: 1, division_name: 'Dhaka' },
    ],
    categories: [
      { id: 1, slug: 'history' },
      { id: 10, slug: 'landmarks' },
    ],
    destinations: [
      { id: 5, district_id: 1, name: 'Armenian Church of the Holy Resurrection', status: 'PUBLISHED' },
      { id: 8, district_id: 1, name: 'Bangladesh National Museum', status: 'PUBLISHED' },
      { id: 13, district_id: 9, name: 'Goaldi Mosque', status: 'PUBLISHED' },
      { id: 21, district_id: 8, name: "Baba Adam's Mosque", status: 'PUBLISHED' },
      { id: 24, district_id: 8, name: 'Nateshwar Deul Archaeological Site', status: 'PUBLISHED' },
      { id: 25, district_id: 10, name: 'Wari-Bateshwar Archaeological Site', status: 'PUBLISHED' },
      { id: 26, district_id: 10, name: 'Parulia Shahi Mosque', status: 'PUBLISHED' },
      { id: 28, district_id: 13, name: 'Atia Mosque', status: 'PUBLISHED' },
      { id: 31, district_id: 2, name: 'Pathrail Mosque', status: 'PUBLISHED' },
      { id: 40, district_id: 6, name: 'Raja Ram Temple', status: 'PUBLISHED' },
    ],
  };
}

function createMockConnection({ failOnInsertIndex = null, initialRecords = [] } = {}) {
  const fixtures = buildMockDbFixtures();
  const storedRecords = initialRecords.map((r) => ({ ...r }));
  const storedLinks = [];
  let nextId = 100;
  let insertCounter = 0;

  return {
    storedRecords,
    storedLinks,
    async query(sql, params = []) {
      if (sql.startsWith('SHOW COLUMNS FROM heritage_records')) return [fixtures.columns];
      if (sql.includes('FROM districts d')) return [fixtures.districts];
      if (sql.includes('FROM heritage_categories')) return [fixtures.categories];
      if (sql.includes('FROM users u')) return [[{ id: 12 }]];
      if (sql.includes("SHOW TABLES LIKE 'tourist_destinations'")) {
        return [[{ Tables_in_db: 'tourist_destinations' }]];
      }
      if (sql.includes("SHOW TABLES LIKE 'destination_heritage_links'")) {
        return [[{ Tables_in_db: 'destination_heritage_links' }]];
      }
      if (sql.startsWith('SELECT id, district_id, name, status FROM tourist_destinations')) {
        return [fixtures.destinations];
      }
      if (sql.startsWith('SELECT destination_id FROM destination_heritage_links')) {
        return [storedLinks];
      }
      if (sql.startsWith('SELECT id, district_id, title, attributes_json FROM heritage_records')) {
        return [storedRecords];
      }
      if (sql.includes('FROM heritage_records')) {
        const [researchId, districtId, title] = params;
        const match = storedRecords.find(
          (r) =>
            r.attributes_json?.research_id === researchId ||
            (r.district_id === districtId && r.title.toLowerCase() === title.toLowerCase())
        );
        return [match ? [{ id: match.id, status: match.status }] : []];
      }
      if (sql.startsWith('INSERT INTO heritage_records')) {
        insertCounter += 1;
        if (failOnInsertIndex !== null && insertCounter === failOnInsertIndex) {
          throw new Error('Simulated SQL write failure');
        }
        const id = nextId++;
        storedRecords.push({
          id,
          district_id: params[0],
          category_id: params[1],
          title: params[2],
          summary: params[3],
          details: params[4],
          specialty_tag: params[5],
          attributes_json: JSON.parse(params[6]),
          status: params[7],
          created_by: params[8],
        });
        return [{ insertId: id }];
      }
      if (sql.includes('FROM tourist_destinations WHERE id IN')) {
        return [fixtures.destinations.filter((d) => params.includes(d.id))];
      }
      if (sql.includes('FROM tourist_destinations')) {
        return [fixtures.destinations.filter((d) => d.district_id === params[0])];
      }
      if (sql.includes('FROM destination_heritage_links')) {
        const [destId, recId] = params;
        const match = storedLinks.find(
          (l) => l.destination_id === destId && l.heritage_record_id === recId
        );
        return [match ? [match] : []];
      }
      if (sql.startsWith('INSERT INTO destination_heritage_links')) {
        storedLinks.push({ destination_id: params[0], heritage_record_id: params[1] });
        return [{ insertId: storedLinks.length }];
      }
      throw new Error(`Unexpected SQL in mock: ${sql}`);
    },
  };
}

describe('research-ingest extraction (large pastes, multi-part, malformed & truncated JSON)', () => {
  const dataset = JSON.parse(fs.readFileSync(DEFAULT_DATASET_PATH, 'utf8'));

  it('extracts multiple fenced JSON blocks across continuation parts and ignores non-JSON fences', () => {
    const paste = [
      '```bash\necho "ignore me"\n```',
      '```json\n' + JSON.stringify([dataset[0]], null, 2) + '\n```',
      '::NEXT_PART::',
      '```JSON\n' + JSON.stringify(dataset[1], null, 2) + '\n```',
    ].join('\n\n');

    const parts = splitPastedParts(paste);
    assert.equal(parts.length, 2);

    const extracted = extractFromParts(parts);
    assert.equal(extracted.extractedRecords.length, 2);
    assert.equal(extracted.malformedBlocks.length, 0);
    assert.equal(extracted.rawMetadata.length, 2);
    assert.equal(extracted.extractedRecords[0]._provenance.part_number, 1);
    assert.equal(extracted.extractedRecords[1]._provenance.part_number, 2);
    assert.equal(fingerprintRaw('a\r\nb').sha256, fingerprintRaw('a\nb').sha256);
  });

  it('detects malformed JSON, non-object entries, and trailing unclosed fences after closed blocks', () => {
    const partContent = [
      '```json\n' + JSON.stringify(dataset[0]) + '\n```',
      '```json\n["not-an-object"]\n```',
      '```json\n{"research_id": "BD-HER-DHA-01-002", broken\n```',
      '```json\n{"research_id": "BD-HER-DHA-01-003", "title": "Truncated...',
    ].join('\n\n');

    const extracted = extractFromParts([{ partNumber: 1, label: 'p1', content: partContent }]);
    assert.equal(extracted.extractedRecords.length, 1);
    assert.equal(extracted.malformedBlocks.length, 3);
    assert.deepEqual(
      extracted.malformedBlocks.map((m) => m.reason),
      ['NON_OBJECT_JSON_ENTRY', 'JSON_PARSE_ERROR', 'UNCLOSED_CODE_FENCE_OR_TRUNCATED_OUTPUT']
    );
  });

  it('supports raw JSON fallback when no code fences are present', () => {
    const rawJson = JSON.stringify([dataset[0], dataset[1]]);
    const extracted = extractFromParts([{ partNumber: 1, label: 'raw.json', content: rawJson }]);
    assert.equal(extracted.extractedRecords.length, 2);
    assert.equal(extracted.malformedBlocks.length, 0);
  });

  it('extracts unfenced JSON embedded in copied prose and detects truncated embedded JSON', () => {
    const copiedUiText = [
      '1. Overview\nSome [link text](https://example.com) prose.',
      '2. Research Records (Valid JSON)\nJSON',
      JSON.stringify([dataset[0], dataset[1]]),
      '3. Source Bibliography\nMore prose.',
    ].join('\n');
    const extracted = extractFromParts([{ partNumber: 1, label: 'ui.md', content: copiedUiText }]);
    assert.equal(extracted.extractedRecords.length, 2);
    assert.equal(extracted.malformedBlocks.length, 0);

    const truncatedUiText = 'Header\nJSON\n[ { "research_id": "BD-HER-DHA-02-001", "title": "Broken';
    const truncated = extractFromParts([{ partNumber: 1, label: 'bad.md', content: truncatedUiText }]);
    assert.equal(truncated.extractedRecords.length, 0);
    assert.equal(truncated.malformedBlocks.length, 1);
    assert.equal(truncated.malformedBlocks[0].reason, 'TRUNCATED_JSON_BLOCK');
  });
});

describe('validateRecords & strict 4-way zero-drop accounting', () => {
  const dataset = JSON.parse(fs.readFileSync(DEFAULT_DATASET_PATH, 'utf8'));

  it('classifies all 10 BD-HER-DHA-01 records as valid with zero-drop invariant', () => {
    assert.doesNotThrow(() => validateResearchRecords(dataset));
    const wrapped = dataset.map((data, idx) => ({
      _provenance: { part_number: 1, block_index: 1, item_index: idx },
      data,
    }));
    const res = validateRecords(wrapped);
    assert.equal(res.accounting.total_extracted, 10);
    assert.equal(res.accounting.valid_count, 10);
    assert.equal(res.accounting.duplicate_count, 0);
    assert.equal(res.accounting.invalid_count, 0);
    assert.equal(res.accounting.manual_review_count, 0);
    assert.equal(res.accounting.zero_drop_verified, true);
  });

  it('classifies invalid, duplicate, and manual_review records accurately with zero silent drops', () => {
    const validRec = dataset[0];
    const dupRec = { ...dataset[0] };
    const invalidWikiOnly = {
      ...dataset[1],
      research_id: 'BD-HER-DHA-01-091',
      sources: [
        {
          title: 'Wiki',
          organization: 'Wikipedia',
          url: 'https://en.wikipedia.org/wiki/Example',
          supports: 'Example claim',
        },
      ],
    };
    const invalidCoords = {
      ...dataset[1],
      research_id: 'BD-HER-DHA-01-092',
      latitude: 23.5,
      longitude: null,
    };
    const lowConfManualReview = {
      ...dataset[2],
      research_id: 'BD-HER-DHA-01-093',
      title: 'Distinct Low Confidence Mound',
      alternative_names: [],
      duplicate_search_terms: [],
      confidence: 'low',
    };
    const singleSourceManualReview = {
      ...dataset[3],
      research_id: 'BD-HER-DHA-01-094',
      title: 'Distinct Single Source Fort',
      alternative_names: [],
      duplicate_search_terms: [],
      sources: [dataset[3].sources[0]],
    };
    const aliasOverlapManualReview = {
      ...dataset[4],
      research_id: 'BD-HER-DHA-01-095',
      title: 'Sonakanda River Battery (Alias Overlap)',
      district: 'Narayanganj',
      alternative_names: ['Sonakanda Fort'],
      duplicate_search_terms: [],
    };

    const existingDbIndex = {
      researchIds: new Set(),
      titleDistricts: new Set(),
      searchTerms: new Map([['narayanganj::sonakanda fort', 'db#99']]),
    };

    const wrapped = [
      validRec,
      dupRec,
      invalidWikiOnly,
      invalidCoords,
      lowConfManualReview,
      singleSourceManualReview,
      aliasOverlapManualReview,
    ].map((data, idx) => ({ _provenance: { part_number: 1, block_index: 1, item_index: idx }, data }));

    const res = validateRecords(wrapped, { existingDbIndex });
    assert.equal(res.accounting.total_extracted, 7);
    assert.equal(res.accounting.valid_count, 1);
    assert.equal(res.accounting.duplicate_count, 1);
    assert.equal(res.accounting.invalid_count, 2);
    assert.equal(res.accounting.manual_review_count, 3);
    assert.equal(res.accounting.zero_drop_verified, true);
  });
});

describe('heritage_records schema mapping, preview artifacts, approval gate & idempotency', () => {
  const dataset = JSON.parse(fs.readFileSync(DEFAULT_DATASET_PATH, 'utf8'));

  it('maps live heritage_records columns accurately and detects DB mapping errors', async () => {
    const conn = createMockConnection();
    const dbContext = await loadDbContext(conn);

    for (const record of dataset) {
      const { row, categorySlug, mappingErrors } = mapResearchRecordToRow(record, { dbContext });
      assert.deepEqual(mappingErrors, []);
      assert.ok(Number.isInteger(row.district_id));
      assert.ok(Number.isInteger(row.category_id));
      assert.ok(row.title.length <= 180);
      assert.ok(row.summary.length <= 500);
      assert.ok(row.specialty_tag.length <= 120);
      assert.ok(row.details.length > 0);
      assert.equal(row.status, 'Draft');
      assert.equal(row.created_by, 12);
      assert.equal(row.attributes_json.research_id, record.research_id);
      assert.equal(row.attributes_json.sources.length, record.sources.length);

      if (record.summary.length > 500) {
        assert.equal(row.attributes_json.full_summary, record.summary);
      }
      assert.equal(categorySlug, resolveHeritageCategorySlug(record));
    }

    const badDistrict = mapResearchRecordToRow(
      { ...dataset[0], district: 'Atlantis', division: 'Dhaka' },
      { dbContext }
    );
    assert.match(badDistrict.mappingErrors[0], /not found in districts table/);
  });

  it('handles truncateAtWordBoundary, status resolution, details builder, and CLI flags', () => {
    assert.deepEqual(truncateAtWordBoundary(null, 500), { text: null, truncated: false });
    const cut = truncateAtWordBoundary('Alpha beta gamma delta epsilon', 18);
    assert.equal(cut.text, 'Alpha beta...');
    assert.equal(resolveRecordStatus({ verification_status: 'needs_review' }), 'Draft');
    assert.equal(resolveRecordStatus({ verification_status: 'verified' }), 'Published');
    assert.ok(buildHeritageDetails(dataset[0]).includes(dataset[0].historical_background));

    const cli = parseCliArgs(['--batch', 'B1', '--approve', '--preview-hash', 'abc', '--update']);
    assert.equal(cli.batchId, 'B1');
    assert.equal(cli.approve, true);
    assert.equal(cli.previewHash, 'abc');
    assert.equal(cli.overwriteRequested, true);
  });

  it('preserves raw reports, detects prior-batch & DB duplicates, enforces approval hash, and imports idempotently', async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'hb-ingest-test-'));
    try {
      const conn = createMockConnection();
      const dbContext = await loadDbContext(conn);

      // 1. Run preview for batch-01 (ZERO DB writes)
      const preview1 = await runIngestPreview({
        batchId: 'BD-HER-DHA-01-TEST',
        parts: [
          {
            partNumber: 1,
            label: 'gemini-part-01.md',
            content: '# Verbatim Header\n\n```json\n' + JSON.stringify(dataset) + '\n```',
          },
        ],
        researchDir: tmpDir,
        dbContext,
      });

      assert.equal(preview1.ready_to_insert.length, 10);
      assert.equal(preview1.accounting.zero_drop_verified, true);
      assert.equal(conn.storedRecords.length, 0);
      assert.ok(fs.existsSync(path.join(tmpDir, 'raw', 'BD-HER-DHA-01-TEST', 'part-01.md')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'raw', 'BD-HER-DHA-01-TEST', 'manifest.json')));
      assert.ok(fs.existsSync(preview1.paths.reportMdPath));

      // 2. Prior-batch duplicate detection catches batch-01 records in batch-02 even offline
      const preview2 = await runIngestPreview({
        batchId: 'BD-HER-DHA-02-TEST',
        parts: [
          {
            partNumber: 1,
            label: 'gemini-part-02.md',
            content: '```json\n' + JSON.stringify([dataset[0], dataset[1]]) + '\n```',
          },
        ],
        researchDir: tmpDir,
        dbContext: null,
      });
      assert.equal(preview2.duplicates.length, 2);
      assert.equal(preview2.ready_to_insert.length, 0);
      assert.match(preview2.duplicates[0].duplicate_reasons[0], /previously imported research batch/);

      // 3. Approval protection blocks missing --approve or wrong --preview-hash
      await assert.rejects(
        () =>
          importApprovedBatch(conn, {
            batchId: 'BD-HER-DHA-01-TEST',
            approve: false,
            previewHash: preview1.preview_hash,
            researchDir: tmpDir,
          }),
        /BLOCKED: Database writes require explicit --approve/
      );
      await assert.rejects(
        () =>
          importApprovedBatch(conn, {
            batchId: 'BD-HER-DHA-01-TEST',
            approve: true,
            previewHash: '0000deadbeef',
            researchDir: tmpDir,
          }),
        /BLOCKED: Preview hash mismatch/
      );
      assert.equal(conn.storedRecords.length, 0);

      // 4. Approved import inserts 10 records and links 4 destinations
      const firstImport = await importApprovedBatch(conn, {
        batchId: 'BD-HER-DHA-01-TEST',
        approve: true,
        previewHash: preview1.preview_hash,
        researchDir: tmpDir,
      });
      assert.equal(firstImport.inserted, 10);
      assert.equal(firstImport.skipped, 0);
      assert.equal(firstImport.destinationLinksInserted, 4);

      // 5. Re-running approved import is idempotent and preserves existing records untouched
      const snapshotBefore = JSON.stringify(conn.storedRecords);
      const secondImport = await importApprovedBatch(conn, {
        batchId: 'BD-HER-DHA-01-TEST',
        approve: true,
        previewHash: preview1.preview_hash,
        researchDir: tmpDir,
      });
      assert.equal(secondImport.inserted, 0);
      assert.equal(secondImport.skipped, 10);
      assert.equal(secondImport.destinationLinksInserted, 0);
      assert.equal(JSON.stringify(conn.storedRecords), snapshotBefore);

      // 6. Preview against live DB also detects those 10 records as DB duplicates
      const dbContextAfter = await loadDbContext(conn);
      const preview3 = await runIngestPreview({
        batchId: 'BD-HER-DHA-03-TEST',
        parts: [
          {
            partNumber: 1,
            label: 'recheck.md',
            content: '```json\n' + JSON.stringify(dataset) + '\n```',
          },
        ],
        researchDir: tmpDir,
        dbContext: dbContextAfter,
      });
      assert.equal(preview3.duplicates.length, 10);
      assert.equal(preview3.ready_to_insert.length, 0);
      assert.ok(
        preview3.duplicates[0].duplicate_reasons.some((r) =>
          /Already exists in heritage_records/.test(r)
        )
      );

      // 7. Mid-transaction DB failure propagates so main() transaction rolls back
      const failingConn = createMockConnection({ failOnInsertIndex: 3 });
      await assert.rejects(
        () =>
          importApprovedBatch(failingConn, {
            batchId: 'BD-HER-DHA-01-TEST',
            approve: true,
            previewHash: preview1.preview_hash,
            researchDir: tmpDir,
          }),
        /Simulated SQL write failure/
      );
    } finally {
      await fsp.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('supports Batch 02 category corrections, exclude-ids scoping, and explicit destination link verification', async () => {
    const batch02ReportPath = path.resolve(
      __dirname,
      '../../docs/research/BD-HER-DHA-02.md'
    );
    const batch02Content = await fsp.readFile(batch02ReportPath, 'utf8');

    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'hb-ingest-b2-test-'));
    try {
      const conn = createMockConnection();
      const dbContext = await loadDbContext(conn);
      const explicitDestinationLinks = parseDestinationLinksArg(
        'BD-HER-DHA-02-001:40,BD-HER-DHA-02-003:21,BD-HER-DHA-02-004:31,BD-HER-DHA-02-005:13,BD-HER-DHA-02-010:5,BD-HER-DHA-02-013:26'
      );

      const preview = await runIngestPreview({
        batchId: 'BD-HER-DHA-02-SCOPE-TEST',
        parts: [{ partNumber: 1, label: 'BD-HER-DHA-02.md', content: batch02Content }],
        researchDir: tmpDir,
        dbContext,
        excludeIds: new Set(['BD-HER-DHA-02-007', 'BD-HER-DHA-02-008', 'BD-HER-DHA-02-011']),
        explicitDestinationLinks,
      });

      assert.equal(preview.accounting.total_extracted, 13);
      assert.equal(preview.accounting.valid_count, 10);
      assert.equal(preview.accounting.excluded_count, 3);
      assert.equal(preview.accounting.zero_drop_verified, true);
      assert.equal(preview.proposed_destination_links.length, 6);

      const byId = Object.fromEntries(
        preview.ready_to_insert.map((i) => [i.normalized_record.research_id, i])
      );
      assert.equal(byId['BD-HER-DHA-02-002'].category_slug, 'landmarks');
      assert.equal(byId['BD-HER-DHA-02-010'].category_slug, 'landmarks');
      assert.deepEqual(byId['BD-HER-DHA-02-003'].approved_destination_ids, [21]);
      assert.deepEqual(byId['BD-HER-DHA-02-010'].approved_destination_ids, [5]);
      assert.equal(
        byId['BD-HER-DHA-02-013'].db_row.attributes_json.editorial_review_flags.length,
        1
      );

      // Rejects cross-district mismatch on explicit destination link (using isolated temp dir)
      const badLinkDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'hb-ingest-badlink-'));
      try {
        await assert.rejects(
          () =>
            runIngestPreview({
              batchId: 'BD-HER-DHA-02-BAD-LINK',
              parts: [{ partNumber: 1, label: 'BD-HER-DHA-02.md', content: batch02Content }],
              researchDir: badLinkDir,
              dbContext,
              excludeIds: new Set(['BD-HER-DHA-02-007', 'BD-HER-DHA-02-008', 'BD-HER-DHA-02-011']),
              explicitDestinationLinks: parseDestinationLinksArg('BD-HER-DHA-02-001:5'),
            }),
          /District mismatch/
        );
      } finally {
        await fsp.rm(badLinkDir, { recursive: true, force: true });
      }

      // Mock approved import verifies exact 10 records and 6 links
      const imported = await importApprovedBatch(conn, {
        batchId: 'BD-HER-DHA-02-SCOPE-TEST',
        approve: true,
        previewHash: preview.preview_hash,
        researchDir: tmpDir,
      });
      assert.equal(imported.inserted, 10);
      assert.equal(imported.destinationLinksInserted, 6);
      assert.deepEqual(
        conn.storedLinks.map((l) => l.destination_id).sort((a, b) => a - b),
        [5, 13, 21, 26, 31, 40]
      );
    } finally {
      await fsp.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('excludes historical transport infrastructure from geography while preserving natural geography and bridge mappings', async () => {
    const conn = createMockConnection();
    const dbContext = await loadDbContext(conn);

    // Goalanda Ghat (BD-HER-DHA-04-002) -> history (category_id 1)
    assert.equal(
      resolveHeritageCategorySlug({
        title: 'Goalanda Ghat Historic Rail-Steamer River Port',
        category_suggestion: 'Historic Rail-Steamer River Port and Colonial Transport Heritage',
      }),
      'history'
    );
    const goalandaMapped = mapResearchRecordToRow(
      {
        research_id: 'BD-HER-DHA-04-002',
        title: 'Goalanda Ghat Historic Rail-Steamer River Port',
        division: 'Dhaka',
        district: 'Munshiganj',
        category_suggestion: 'Historic Rail-Steamer River Port and Colonial Transport Heritage',
        summary: 'Historic rail-steamer river port.',
        historical_background: 'Opened in 1871.',
        verification_status: 'needs_review',
      },
      { dbContext }
    );
    assert.equal(goalandaMapped.categorySlug, 'history');
    assert.equal(goalandaMapped.row.category_id, 1);

    // Natural geographical features -> geography
    for (const sample of [
      { title: 'Tanguar Haor', category_suggestion: 'Freshwater Wetland Ecosystem' },
      { title: 'Sundarbans', category_suggestion: 'Coastal Mangrove Forest and Delta' },
      { title: 'Saint Martin', category_suggestion: 'Coral Island Geography' },
      { title: 'Bandarban Hills', category_suggestion: 'Hill Tract River Valley' },
    ]) {
      assert.equal(resolveHeritageCategorySlug(sample), 'geography');
    }

    // Existing historical bridge and transport heritage -> history
    assert.equal(
      resolveHeritageCategorySlug({
        title: 'Mirkadim Bridge (Pulghata Bridge)',
        category_suggestion: 'Protected Historic Mughal Brick Arch Bridge (Engineering Infrastructure)',
      }),
      'history'
    );
    assert.equal(
      resolveHeritageCategorySlug({
        title: 'Historic River Ferry Terminal',
        category_suggestion: 'Colonial River Transport Heritage',
      }),
      'history'
    );
  });
});
