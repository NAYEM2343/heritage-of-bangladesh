const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

/**
 * Curated Bangladesh artisan & craft marketplace category taxonomy.
 * Evaluated to eliminate handloom/weaving, bamboo/wood, handmade/decor,
 * and natural-materials overlaps while using only live `product_categories`
 * columns (`name`, `slug`).
 */
const PRODUCT_CATEGORIES = [
  {
    name: 'Handloom & Traditional Textiles',
    slug: 'handloom-traditional-textiles',
  },
  {
    name: 'Nakshi Kantha & Embroidery',
    slug: 'nakshi-kantha-embroidery',
  },
  {
    name: 'Pottery & Ceramics',
    slug: 'pottery-ceramics',
  },
  {
    name: 'Jute, Bamboo & Cane Crafts',
    slug: 'jute-bamboo-cane-crafts',
  },
  {
    name: 'Woodwork & Carving',
    slug: 'woodwork-carving',
  },
  {
    name: 'Metalwork & Brassware',
    slug: 'metalwork-brassware',
  },
  {
    name: 'Traditional Jewelry & Accessories',
    slug: 'traditional-jewelry-accessories',
  },
  {
    name: 'Folk Art & Home Decor',
    slug: 'folk-art-home-decor',
  },
  {
    name: 'Leather Crafts',
    slug: 'leather-crafts',
  },
  {
    name: 'Traditional Musical Instruments',
    slug: 'traditional-musical-instruments',
  },
  {
    name: 'Artisan Gifts & Souvenirs',
    slug: 'artisan-gifts-souvenirs',
  },
];

function validateTaxonomy(categories = PRODUCT_CATEGORIES) {
  const seenNames = new Set();
  const seenSlugs = new Set();

  for (const item of categories) {
    if (!item || typeof item.name !== 'string' || typeof item.slug !== 'string') {
      throw new Error('Each category entry must include string name and slug');
    }
    const name = item.name.trim();
    const slug = item.slug.trim();
    if (!name || name.length > 100) {
      throw new Error(`Invalid category name length: "${item.name}"`);
    }
    if (!slug || slug.length > 100 || !/^[a-z0-9-]+$/.test(slug)) {
      throw new Error(`Invalid category slug format: "${item.slug}"`);
    }
    const nameKey = name.toLowerCase();
    if (seenNames.has(nameKey)) {
      throw new Error(`Duplicate category name in taxonomy: "${name}"`);
    }
    if (seenSlugs.has(slug)) {
      throw new Error(`Duplicate category slug in taxonomy: "${slug}"`);
    }
    seenNames.add(nameKey);
    seenSlugs.add(slug);
  }
}

/**
 * Repeatable, non-destructive seeder for `product_categories`.
 * Never deletes, renames, or alters existing category IDs.
 *
 * @param {import('mysql2/promise').PoolConnection} connection
 * @param {{ dryRun?: boolean, categories?: Array<{ name: string, slug: string }> }} [options]
 */
async function seedProductCategories(
  connection,
  { dryRun = false, categories = PRODUCT_CATEGORIES } = {}
) {
  validateTaxonomy(categories);

  const [existingRows] = await connection.query(
    'SELECT id, name, slug FROM product_categories ORDER BY id ASC'
  );

  const bySlug = new Map();
  const byLowerName = new Map();
  for (const row of existingRows) {
    bySlug.set(String(row.slug).trim().toLowerCase(), row);
    byLowerName.set(String(row.name).trim().toLowerCase(), row);
  }

  const summary = {
    dryRun: Boolean(dryRun),
    totalProposed: categories.length,
    existingCount: existingRows.length,
    inserted: [],
    skippedExisting: [],
    conflicts: [],
  };

  for (const item of categories) {
    const cleanName = item.name.trim();
    const cleanSlug = item.slug.trim().toLowerCase();

    const slugMatch = bySlug.get(cleanSlug);
    const nameMatch = byLowerName.get(cleanName.toLowerCase());

    if (slugMatch && nameMatch && slugMatch.id === nameMatch.id) {
      summary.skippedExisting.push({
        id: slugMatch.id,
        name: slugMatch.name,
        slug: slugMatch.slug,
      });
      continue;
    }

    if (slugMatch || nameMatch) {
      summary.conflicts.push({
        proposed: { name: cleanName, slug: cleanSlug },
        existingBySlug: slugMatch || null,
        existingByName: nameMatch || null,
      });
      continue;
    }

    if (dryRun) {
      summary.inserted.push({ id: null, name: cleanName, slug: cleanSlug });
      continue;
    }

    const [res] = await connection.query(
      'INSERT INTO product_categories (name, slug) VALUES (?, ?)',
      [cleanName, cleanSlug]
    );
    const created = { id: res.insertId, name: cleanName, slug: cleanSlug };
    summary.inserted.push(created);
    bySlug.set(cleanSlug, created);
    byLowerName.set(cleanName.toLowerCase(), created);
  }

  return summary;
}

async function main() {
  const dryRun =
    process.argv.includes('--dry-run') ||
    process.env.SEED_DRY_RUN === '1' ||
    process.env.SEED_DRY_RUN === 'true';
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const summary = await seedProductCategories(connection, { dryRun });

    if (dryRun) {
      await connection.rollback();
      console.log('[DRY RUN] Product category seed preview (no changes written):');
    } else if (summary.conflicts.length > 0) {
      await connection.rollback();
      console.error(
        'Product category seed aborted due to conflicts with existing data (no changes written):',
        JSON.stringify(summary.conflicts, null, 2)
      );
      process.exitCode = 1;
      return;
    } else {
      await connection.commit();
      console.log('Product category seed complete:');
    }

    console.log(
      JSON.stringify(
        {
          dryRun: summary.dryRun,
          totalProposed: summary.totalProposed,
          existingCount: summary.existingCount,
          insertedCount: summary.inserted.length,
          skippedExistingCount: summary.skippedExisting.length,
          conflictsCount: summary.conflicts.length,
          inserted: summary.inserted,
          conflicts: summary.conflicts,
        },
        null,
        2
      )
    );

    if (dryRun && summary.conflicts.length > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    await connection.rollback();
    console.error('Product category seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  PRODUCT_CATEGORIES,
  validateTaxonomy,
  seedProductCategories,
};
