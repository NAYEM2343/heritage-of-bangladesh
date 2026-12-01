const pool = require('./config/db');

async function testConnection() {
    try {
        const connection = await pool.getConnection();

        console.log('MySQL connection successful!');

        const [rows] = await connection.query('SELECT DATABASE() AS db_name');

        console.log('Connected database:', rows[0].db_name);

        connection.release();
        await pool.end();
    } catch (error) {
        console.error('MySQL connection failed:', error.message);
        process.exit(1);
    }
}

testConnection();