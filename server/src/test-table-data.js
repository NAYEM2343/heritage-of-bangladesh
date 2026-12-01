const pool = require('./config/db');

async function testTableData() {
    try {
        const [tables] = await pool.query(`
            SELECT TABLE_NAME
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        `);

        console.log('\n--- DATABASE TABLE ROW COUNTS ---\n');

        for (const table of tables) {
            const tableName = table.TABLE_NAME;

            const [rows] = await pool.query(
                `SELECT COUNT(*) AS total FROM \`${tableName}\``
            );

            console.log(`${tableName}: ${rows[0].total} rows`);
        }

        await pool.end();
    } catch (error) {
        console.error('Data test failed:', error.message);
        process.exit(1);
    }
}

testTableData();