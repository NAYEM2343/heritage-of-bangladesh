const pool = require('./config/db');

const requiredColumns = {
    users: [
        'id',
        'email',
        'password_hash',
        'account_status'
    ],
    user_profiles: [
        'user_id'
    ],
    roles: [
        'id',
        'role_name'
    ],
    user_roles: [
        'user_id',
        'role_id'
    ],
    tourist_destinations: [
        'id',
        'name',
        'district_id',
        'category_id',
        'status'
    ],
    guides: [
        'id',
        'user_id'
    ],
    products: [
        'id',
        'seller_id',
        'category_id',
        'price',
        'stock_quantity'
    ],
    travel_itineraries: [
        'id',
        'user_id'
    ],
    visited_districts: [
        'user_id',
        'district_id'
    ]
};

async function testCriticalColumns() {
    try {
        console.log('\n--- CRITICAL COLUMN CHECK ---\n');

        let missingCount = 0;

        for (const [table, required] of Object.entries(requiredColumns)) {
            const [rows] = await pool.query(
                `SELECT COLUMN_NAME
                 FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = DATABASE()
                 AND TABLE_NAME = ?`,
                [table]
            );

            const existing = rows.map(row => row.COLUMN_NAME);
            const missing = required.filter(column => !existing.includes(column));

            if (missing.length === 0) {
                console.log(`OK: ${table}`);
            } else {
                console.log(`CHECK: ${table} — missing: ${missing.join(', ')}`);
                missingCount += missing.length;
            }
        }

        console.log('\nMissing required columns:', missingCount);

        await pool.end();
    } catch (error) {
        console.error('Critical column test failed:', error.message);
        process.exit(1);
    }
}

testCriticalColumns();