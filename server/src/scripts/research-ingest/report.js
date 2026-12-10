/**
 * Render a human-readable Markdown validation & import preview report.
 *
 * @param {object} summary
 * @returns {string}
 */
function buildValidationMarkdownReport(summary) {
  const excludedCount = Array.isArray(summary.excluded) ? summary.excluded.length : 0;
  const proposedLinks = Array.isArray(summary.proposed_destination_links)
    ? summary.proposed_destination_links
    : [];

  const lines = [
    '# Research Heritage Import Preview & Validation Report',
    '',
    `- **Batch ID:** \`${summary.batch_id}\``,
    `- **Generated At:** ${summary.generated_at}`,
    `- **Preview Approval Hash:** \`${summary.preview_hash}\``,
    `- **Database Mode:** ${summary.db_checked ? 'Live heritage_records schema & duplicate check verified (read-only)' : 'Offline preview (live DB not queried)'}`,
    '',
    '## Accounting (Zero-Silent-Drop Check)',
    '| Classification | Count |',
    '|---|---:|',
    `| Raw Report Parts Saved | ${summary.raw_parts.length} |`,
    `| Total Extracted JSON Objects | ${summary.accounting.total_extracted} |`,
    `| Valid (Ready to Insert) | ${summary.ready_to_insert.length} |`,
    `| Excluded by Approved Scope Filter | ${excludedCount} |`,
    `| Duplicates (Batch, Prior Batch, or DB) | ${summary.duplicates.length} |`,
    `| Requiring Manual Review | ${summary.manual_review.length} |`,
    `| Invalid (Schema/Mapping Errors) | ${summary.invalid.length} |`,
    `| Malformed / Truncated JSON Blocks | ${summary.malformed_blocks.length} |`,
    `| Zero-Drop Invariant Passed | ${summary.accounting.zero_drop_verified ? 'YES' : 'NO'} |`,
    '',
  ];

  if (summary.ready_to_insert.length > 0) {
    lines.push('## Records Queued for INSERT (Pending Explicit Approval)', '');
    lines.push('| Research ID | Title | District | Category | Status | Sources | Warnings |');
    lines.push('|---|---|---|---|---|---:|---|');
    for (const item of summary.ready_to_insert) {
      const rec = item.normalized_record;
      const warnText = item.warnings.join('; ') || 'None';
      lines.push(
        `| \`${rec.research_id}\` | ${rec.title} | ${rec.district} | \`${item.category_slug}\` | \`${item.db_row.status}\` | ${rec.sources.length} | ${warnText} |`
      );
    }
    lines.push('');
  }

  if (proposedLinks.length > 0) {
    lines.push('## Proposed Destination Relationships (Pending Explicit Approval)', '');
    lines.push('| Research ID | Heritage Title | Destination ID | Destination Name | District | Already Linked |');
    lines.push('|---|---|---:|---|---|---|');
    for (const link of proposedLinks) {
      lines.push(
        `| \`${link.research_id}\` | ${link.heritage_title} | ${link.destination_id} | ${link.destination_name} | ${link.district_name} | ${link.already_linked ? 'YES (skip)' : 'NO (insert)'} |`
      );
    }
    lines.push('');
  }

  if (excludedCount > 0) {
    lines.push('## Excluded Records (Retained in Raw Research Unchanged)', '');
    for (const ex of summary.excluded) {
      lines.push(`- \`${ex.research_id}\` (${ex.title}, ${ex.district}): ${ex.reason}`);
    }
    lines.push('');
  }

  if (summary.duplicates.length > 0) {
    lines.push('## Duplicates Detected (Preserved Untouched — Never Overwritten)', '');
    for (const dup of summary.duplicates) {
      lines.push(
        `- \`${dup.research_id}\` (${dup.title}, ${dup.district}): ${dup.duplicate_reasons.join('; ')}`
      );
    }
    lines.push('');
  }

  if (summary.manual_review.length > 0) {
    lines.push('## Requiring Manual Review (Held From Automatic Import)', '');
    for (const item of summary.manual_review) {
      lines.push(
        `- \`${item.research_id}\` (${item.title}, ${item.district}): ${item.review_reasons.join('; ')}`
      );
    }
    lines.push('');
  }

  if (summary.invalid.length > 0 || summary.malformed_blocks.length > 0) {
    lines.push('## Invalid & Malformed Items (Quarantined)', '');
    for (const bad of summary.malformed_blocks) {
      lines.push(`- **Part ${bad.part_number} Block ${bad.block_index}** [${bad.reason}]: ${bad.error}`);
    }
    for (const inv of summary.invalid) {
      lines.push(
        `- \`${inv.research_id || 'NO_ID'}\` (${inv.title || 'UNTITLED'}): ${inv.errors.join('; ')}`
      );
    }
    lines.push('');
  }

  lines.push(
    '## Explicit Approval Command (Run Only After Reviewing This Preview)',
    '```powershell',
    `node server/src/scripts/importResearchHeritage.js --batch ${summary.batch_id} --approve --preview-hash ${summary.preview_hash}`,
    '```'
  );

  return lines.join('\n');
}

module.exports = {
  buildValidationMarkdownReport,
};
