const pool = require('./config/db');

async function testMissingFKs() {
    try {
        const [tables] = await pool.query(`
            SELECT t.TABLE_NAME
            FROM INFORMATION_SCHEMA.TABLES t
            LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
                ON t.TABLE_SCHEMA = k.TABLE_SCHEMA
                AND t.TABLE_NAME = k.TABLE_NAME
                AND k.REFERENCED_TABLE_NAME IS NOT NULL
            WHERE t.TABLE_SCHEMA = DATABASE()
              AND t.TABLE_TYPE = 'BASE TABLE'
            GROUP BY t.TABLE_NAME
            HAVING COUNT(k.CONSTRAINT_NAME) = 0
            ORDER BY t.TABLE_NAME
        `);

        console.log('Tables without foreign keys:', tables.length);
        tables.forEach(t => console.log(t.TABLE_NAME));

        await pool.end();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

testMissingFKs();