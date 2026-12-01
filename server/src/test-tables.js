const pool = require('./config/db');

async function testTables() {
    try {
        const [tables] = await pool.query(`
            SELECT TABLE_NAME
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        `);

        console.log(`Accessible tables: ${tables.length}`);

        tables.forEach((table, index) => {
            console.log(`${index + 1}. ${table.TABLE_NAME}`);
        });

        await pool.end();
    } catch (error) {
        console.error('Table test failed:', error.message);
        process.exit(1);
    }
}

testTables();