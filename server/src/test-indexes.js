const pool = require('./config/db');

async function testIndexes() {
    try {
        const [rows] = await pool.query(`
            SELECT 
                TABLE_NAME,
                INDEX_NAME,
                COLUMN_NAME
            FROM INFORMATION_SCHEMA.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
            ORDER BY TABLE_NAME, INDEX_NAME
        `);

        console.log('\n--- DATABASE INDEXES ---\n');

        rows.forEach(row => {
            console.log(
                `${row.TABLE_NAME} | ${row.INDEX_NAME} | ${row.COLUMN_NAME}`
            );
        });

        console.log('\nTotal index entries:', rows.length);

        await pool.end();
    } catch (error) {
        console.error('Index test failed:', error.message);
        process.exit(1);
    }
}

testIndexes();