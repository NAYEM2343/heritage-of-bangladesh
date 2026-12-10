const crypto = require('node:crypto');

/**
 * Normalize line endings and compute SHA-256 provenance metadata for raw input.
 *
 * @param {string} text
 * @returns {{ normalized: string, sha256: string, bytes: number }}
 */
function fingerprintRaw(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n');
  const sha256 = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
  return {
    normalized,
    sha256,
    bytes: Buffer.byteLength(normalized, 'utf8'),
  };
}

/**
 * Split a single large pasted string into continuation parts if explicit markers exist.
 *
 * @param {string} rawText
 * @param {string} [baseLabel]
 * @returns {Array<{ partNumber: number, label: string, content: string }>}
 */
function splitPastedParts(rawText, baseLabel = 'pasted-part') {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n');
  const markerRegex = /^[ \t]*(?:::NEXT_PART::|<!--\s*PART\s+\d+\s*-->)[ \t]*$/gm;
  const segments = normalized
    .split(markerRegex)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length <= 1) {
    return [{ partNumber: 1, label: `${baseLabel}-01`, content: normalized }];
  }

  return segments.map((content, idx) => ({
    partNumber: idx + 1,
    label: `${baseLabel}-${String(idx + 1).padStart(2, '0')}`,
    content,
  }));
}

function parseJsonBlock({ rawText, partNumber, blockIndex, extractedRecords, malformedBlocks }) {
  try {
    const parsed = JSON.parse(rawText);
    const items = Array.isArray(parsed) ? parsed : [parsed];

    items.forEach((item, idx) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        extractedRecords.push({
          _provenance: {
            part_number: partNumber,
            block_index: blockIndex,
            item_index: idx,
          },
          data: item,
        });
      } else {
        malformedBlocks.push({
          part_number: partNumber,
          block_index: blockIndex,
          item_index: idx,
          reason: 'NON_OBJECT_JSON_ENTRY',
          error: 'Expected a JSON object for heritage record.',
          raw_snippet: JSON.stringify(item).slice(0, 300),
        });
      }
    });
  } catch (err) {
    malformedBlocks.push({
      part_number: partNumber,
      block_index: blockIndex,
      reason: 'JSON_PARSE_ERROR',
      error: err.message,
      raw_snippet: rawText.slice(0, 500),
    });
  }
}

function scanBalancedJson(text, startIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '[' || ch === '{') {
      depth += 1;
    } else if (ch === ']' || ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { balanced: true, endIndex: i };
      }
    }
  }

  return { balanced: false, endIndex: text.length - 1 };
}

function isLikelyJsonStart(text, index) {
  if (index > 0 && !/[\n\r \t]/.test(text[index - 1])) {
    return false;
  }
  const ch = text[index];
  if (ch !== '[' && ch !== '{') {
    return false;
  }
  const expectedNext = ch === '[' ? '{' : '"';
  for (let j = index + 1; j < text.length; j += 1) {
    if (!/\s/.test(text[j])) {
      return text[j] === expectedNext;
    }
  }
  return false;
}

function extractEmbeddedJsonBlocks({ text, partNumber, extractedRecords, malformedBlocks }) {
  let blockIndex = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (!isLikelyJsonStart(text, i)) {
      continue;
    }
    const { balanced, endIndex } = scanBalancedJson(text, i);
    blockIndex += 1;
    const candidate = text.slice(i, endIndex + 1);

    if (!balanced) {
      malformedBlocks.push({
        part_number: partNumber,
        block_index: blockIndex,
        reason: 'TRUNCATED_JSON_BLOCK',
        error: 'Detected embedded JSON start without matching closing delimiter.',
        raw_snippet: candidate.slice(0, 500),
      });
      break;
    }

    parseJsonBlock({
      rawText: candidate,
      partNumber,
      blockIndex,
      extractedRecords,
      malformedBlocks,
    });
    i = endIndex;
  }
  return blockIndex;
}

/**
 * Extract all JSON records and malformed/truncated blocks from one or more report parts.
 * Scans trailing text after the final closed code fence so earlier closed blocks never mask
 * a truncated/unclosed trailing block.
 *
 * @param {Array<{ partNumber: number, label: string, content: string }>} parts
 * @returns {{
 *   extractedRecords: Array<{ _provenance: object, data: object }>,
 *   malformedBlocks: Array<object>,
 *   rawMetadata: Array<object>,
 * }}
 */
function extractFromParts(parts) {
  const extractedRecords = [];
  const malformedBlocks = [];
  const rawMetadata = [];

  for (const part of parts) {
    const { partNumber, label, content } = part;
    const fp = fingerprintRaw(content);
    rawMetadata.push({
      part_number: partNumber,
      label,
      sha256: fp.sha256,
      bytes: fp.bytes,
    });

    const fenceRegex = /^[ \t]*```([^\n`]*)\n([\s\S]*?)^[ \t]*```[ \t]*$/gm;
    let match;
    let blockIndex = 0;
    let lastClosedEnd = 0;

    while ((match = fenceRegex.exec(fp.normalized)) !== null) {
      lastClosedEnd = fenceRegex.lastIndex;
      const lang = match[1].trim().toLowerCase();
      const candidate = match[2].trim();
      const isJsonLang = lang === 'json';
      const isBareJson = lang === '' && (candidate.startsWith('[') || candidate.startsWith('{'));
      if (!isJsonLang && !isBareJson) {
        continue;
      }

      blockIndex += 1;
      parseJsonBlock({
        rawText: candidate,
        partNumber,
        blockIndex,
        extractedRecords,
        malformedBlocks,
      });
    }

    // Inspect only the tail after the final closed fence for an unclosed JSON block
    const tail = fp.normalized.slice(lastClosedEnd);
    const unclosedJsonFence = tail.match(/^[ \t]*```([^\n`]*)\n([\s\S]+)$/m);
    if (unclosedJsonFence) {
      const lang = unclosedJsonFence[1].trim().toLowerCase();
      const snippet = unclosedJsonFence[2].trim();
      if (lang === 'json' || (lang === '' && (snippet.startsWith('[') || snippet.startsWith('{')))) {
        blockIndex += 1;
        malformedBlocks.push({
          part_number: partNumber,
          block_index: blockIndex,
          reason: 'UNCLOSED_CODE_FENCE_OR_TRUNCATED_OUTPUT',
          error: 'Detected opening code fence with no closing ``` delimiter.',
          raw_snippet: snippet.slice(0, 500),
        });
      }
    }

    // Fallback: if no JSON fence appeared, scan for embedded unfenced JSON blocks or raw JSON
    if (blockIndex === 0) {
      const embeddedCount = extractEmbeddedJsonBlocks({
        text: fp.normalized,
        partNumber,
        extractedRecords,
        malformedBlocks,
      });
      if (embeddedCount === 0) {
        const trimmed = fp.normalized.trim();
        if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
          parseJsonBlock({
            rawText: trimmed,
            partNumber,
            blockIndex: 1,
            extractedRecords,
            malformedBlocks,
          });
        }
      }
    }
  }

  return { extractedRecords, malformedBlocks, rawMetadata };
}

module.exports = {
  fingerprintRaw,
  splitPastedParts,
  extractFromParts,
};
