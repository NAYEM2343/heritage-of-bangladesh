const pool = require('./src/config/db');
(async () => {
  try {
    const [rows] = await pool.query('SELECT id, name, slug FROM heritage_categories ORDER BY sort_order');
    console.table(rows);
    process.exit(0);
  } catch (err) {
    console.error('Error querying heritage_categories:', err.message);
    process.exit(1);
  }
})();
