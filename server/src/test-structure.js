const pool = require('./config/db');

async function inspectRoles() {
    try {
        const [roles] = await pool.query(`
            SELECT * FROM roles
        `);

        console.log('\n--- EXISTING ROLES ---');
        console.table(roles);

        const [columns] = await pool.query(`
            SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'user_roles'
            ORDER BY ORDINAL_POSITION
        `);

        console.log('\n--- USER_ROLES STRUCTURE ---');
        console.table(columns);

        await pool.end();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

inspectRoles();