const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const pool = require(path.join(__dirname, 'src', 'config', 'db'));
(async () => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM districts ORDER BY name LIMIT 15');
    console.table(rows);
    console.log('QUERY SUCCESS');
    process.exit(0);
  } catch (err) {
    console.error('Error querying districts:', err.message);
    process.exit(1);
  }
})();