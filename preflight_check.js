const pool = require('./server/src/config/db');

pool.getConnection().then(async c => {
  console.log('=== DB STATE ===');
  const [s] = await c.query('SELECT status, COUNT(*) as cnt FROM heritage_records GROUP BY status ORDER BY status');
  console.table(s);

  console.log('=== ALL RECORDS WITH RESEARCH_IDS ===');
  const [r] = await c.query("SELECT id, title, status, JSON_UNQUOTE(JSON_EXTRACT(attributes_json, '$.research_id')) as research_id FROM heritage_records WHERE JSON_EXTRACT(attributes_json, '$.research_id') IS NOT NULL ORDER BY id");
  console.table(r);

  console.log('=== DESTINATION LINKS FOR BATCH RECORDS (id >= 18) ===');
  const [d] = await c.query('SELECT * FROM destination_heritage_links WHERE heritage_record_id >= 18 ORDER BY heritage_record_id');
  console.table(d);

  console.log('=== PUBLISHED RECORDS ===');
  const [p] = await c.query('SELECT id, title, status FROM heritage_records WHERE status = "Published" ORDER BY id');
  console.table(p);

  c.release();
  process.exit(0);
}).catch(e => { console.log('ERROR:', e.message); process.exit(1); });
