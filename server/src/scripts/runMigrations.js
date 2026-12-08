const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = require('../config/db');

const MIGRATIONS_DIR = path.resolve(__dirname, '../../../database/migrations');

const SCHEMA_MIGRATIONS_DDL = `
CREATE TABLE IF NOT EXISTS \`schema_migrations\` (
  \`filename\` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  \`applied_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`filename\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`.trim();

/**
 * Split a migration SQL file into sequential top-level statements on `;`.
 *
 * Tracks single-line (`-- `, `#`) comments, C-style block comments, and
 * single/double/backtick quoted strings so semicolons inside comments or literals
 * do not break statements.
 *
 * Limitation: does not support custom `DELIMITER` directives for stored routines
 * or triggers. Migration files should consist of standard semicolon-terminated SQL
 * statements.
 *
 * @param {string} sql
 * @returns {string[]}
 */
function splitSqlStatements(sql) {
  const normalized = sql.replace(/^\uFEFF/, '');
  const statements = [];
  let current = '';
  let quote = null;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        current += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (quote) {
      current += ch;
      if (ch === '\\' && quote !== '`' && next !== undefined) {
        current += next;
        i += 1;
        continue;
      }
      if (ch === quote) {
        if (next === quote) {
          current += next;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (ch === '-' && next === '-' && /\s/.test(normalized[i + 2] || '')) {
      inLineComment = true;
      i += 1;
      continue;
    }

    if (ch === '#') {
      inLineComment = true;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }

    if (ch === '\'' || ch === '"' || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === ';') {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      continue;
    }

    current += ch;
  }

  const trailing = current.trim();
  if (trailing) statements.push(trailing);

  return statements;
}

/**
 * List numbered `.sql` files in `database/migrations/` sorted by filename.
 *
 * @param {string} migrationsDir
 * @returns {string[]}
 */
function getMigrationFiles(migrationsDir = MIGRATIONS_DIR) {
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  return fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^\d+.*\.sql$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Execute pending numbered SQL migrations sequentially against MySQL.
 *
 * Note: MySQL DDL statements (CREATE/ALTER/DROP) trigger implicit commits, so DDL
 * execution is intentionally not wrapped in a transaction that claims rollback
 * safety. If a statement fails, execution halts immediately and the migration is
 * not recorded in `schema_migrations`.
 *
 * @param {import('mysql2/promise').PoolConnection} connection
 * @param {{ migrationsDir?: string }} [options]
 */
async function runMigrations(connection, { migrationsDir = MIGRATIONS_DIR } = {}) {
  await connection.query(SCHEMA_MIGRATIONS_DDL);

  const [appliedRows] = await connection.query(
    'SELECT filename FROM schema_migrations ORDER BY filename ASC'
  );
  const appliedSet = new Set(appliedRows.map((row) => row.filename));

  const files = getMigrationFiles(migrationsDir);
  if (files.length === 0) {
    console.log('No numbered migration files found.');
    return { total: 0, pending: 0, applied: [], skipped: [] };
  }

  const pendingFiles = files.filter((file) => !appliedSet.has(file));
  const skippedFiles = files.filter((file) => appliedSet.has(file));

  console.log(
    `Discovered ${files.length} migration file(s): ${pendingFiles.length} pending, ${skippedFiles.length} already applied.`
  );

  for (const file of skippedFiles) {
    console.log(`[SKIP] ${file} (already recorded in schema_migrations)`);
  }

  const appliedNow = [];

  for (const file of pendingFiles) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    const statements = splitSqlStatements(sql);

    if (statements.length === 0) {
      throw new Error(`Migration file ${file} contains no executable SQL statements.`);
    }

    console.log(`[PENDING] ${file} (${statements.length} statement(s))`);

    for (let index = 0; index < statements.length; index += 1) {
      const statement = statements[index];
      try {
        await connection.query(statement);
      } catch (error) {
        throw new Error(
          `Migration ${file} failed at statement ${index + 1}/${statements.length}: ${error.message}`
        );
      }
    }

    await connection.query(
      'INSERT INTO schema_migrations (filename) VALUES (?)',
      [file]
    );
    appliedNow.push(file);
    console.log(`[APPLIED] ${file}`);
  }

  return {
    total: files.length,
    pending: pendingFiles.length,
    applied: appliedNow,
    skipped: skippedFiles,
  };
}

async function main() {
  let connection = null;
  try {
    connection = await pool.getConnection();
    const summary = await runMigrations(connection);
    console.log(
      `Migration run complete: applied=${summary.applied.length}, skipped=${summary.skipped.length}, total=${summary.total}`
    );
  } catch (error) {
    console.error('Migration run failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      connection.release();
    }
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  runMigrations,
  splitSqlStatements,
  getMigrationFiles,
  MIGRATIONS_DIR,
};
