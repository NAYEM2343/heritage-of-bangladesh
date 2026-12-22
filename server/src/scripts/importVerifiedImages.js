const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const pool = require('../config/db');

const ROOT = path.resolve(__dirname, '../../..');
const HERITAGE_IMG_DIR = path.join(ROOT, 'client/public/images/heritage');
const DEST_IMG_DIR = path.join(ROOT, 'client/public/images/destinations');
const NORMALIZED_HERITAGE_PATH = path.join(ROOT, 'research/images/normalized/all-heritage-images.json');

const UA = 'HeritageOfBangladeshArchiveBot/1.0 (https://github.com/NAYEM2343/heritage-of-bangladesh)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DEST_CURATED = [
  { id: 18, slug: 'hamiduzzaman-sculpture-park', file: 'File:Sculpture Life & The Lifeless 2019.jpg' },
  { id: 32, slug: 'satair-mosque', file: 'File:সাতৈর মসজিদ 2.jpg' },
  { id: 34, slug: 'pagla-mosque', file: 'File:নরসুন্দা নদীর তীরে পাগলা মসজিদ 05.jpg' },
  { id: 35, slug: 'nikli-haor', file: 'File:Nikli haor boat life.jpg' },
  { id: 44, slug: 'shrine-of-bayazid-bostami', file: 'File:Shrine of Bayazid Bostami 01.jpg' },
  { id: 53, slug: 'inani-beach', file: 'File:Inani Beach in the day (21 February 2014).jpg' },
  { id: 73, slug: 'risang-waterfall', file: 'File:Risang Waterfall, Khagrachhari.jpg' },
  { id: 82, slug: 'hatia-island', file: 'File:Hatiya Island 3.jpg' },
  { id: 85, slug: 'dalal-bazar-zamindar-bari', file: 'File:Dalal Bazar Jomidar Bari 02.jpg' },
  { id: 105, slug: 'jor-bangla-temple-pabna', file: 'File:Jor Bangla Temple (2).jpg' },
  { id: 117, slug: 'jeshoreshwari-kali-temple', file: 'File:Indian Prime Minister Narendra Modi at Jeshoreshwari Kali Temple Ishwaripur Satkhira 2021-03-27 (PID-0029755).jpg' },
  { id: 140, slug: 'boat-museum-taltali', file: 'File:Boat Museum 1.jpg' },
  { id: 173, slug: 'chandamari-mosque', file: 'File:Chandamari mosqu1.jpg' },
  { id: 186, slug: 'mujibnagar-memorial-complex', file: 'File:Mujibnagar Memorial (3).jpg' },
  { id: 187, slug: 'kal-bhairab-temple-brahmanbaria', file: 'File:Kal Bhairab in Brahmanbaria, Bangladesh.jpg' },
];

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

function stripHtml(html) {
  return html ? String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

function detectImageExtension(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  return null;
}

function isImageBuffer(buf) {
  return buf && buf.length >= 1024 && detectImageExtension(buf) !== null;
}

function resolveExistingImageFile(dir, baseName) {
  for (const ext of ['.jpg', '.png', '.webp']) {
    const candidate = path.join(dir, `${baseName}${ext}`);
    if (fs.existsSync(candidate) && fs.statSync(candidate).size > 2048) {
      return `${baseName}${ext}`;
    }
  }
  return null;
}

function extensionFromContentType(contentType) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('image/png')) return '.png';
  if (ct.includes('image/webp')) return '.webp';
  if (ct.includes('image/jpeg') || ct.includes('image/jpg')) return '.jpg';
  return null;
}

async function fetchCommonsThumbAndMeta(fileTitle) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '1200',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  const data = await res.json();
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  const ii = pages[0]?.imageinfo?.[0];
  if (!ii) return null;
  const meta = ii.extmetadata || {};
  return {
    download_url: (ii.thumburl || ii.url).split('?')[0],
    fallback_url: ii.url.split('?')[0],
    source_page_url: ii.descriptionurl,
    photographer: stripHtml(meta.Artist?.value || '') || 'Unknown (see Wikimedia Commons)',
    license_name: stripHtml(meta.LicenseShortName?.value || '') || 'See source page',
    license_url: meta.LicenseUrl?.value || ii.descriptionurl,
  };
}

async function downloadFilePolite(url, destDir, baseName, fallbackUrl) {
  const existingFilename = resolveExistingImageFile(destDir, baseName);
  if (existingFilename) {
    return existingFilename;
  }
  const urls = [url, fallbackUrl].filter(Boolean);
  for (const target of urls) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await sleep(1100 + attempt * 2500);
      try {
        const res = await fetch(target, { headers: { 'User-Agent': UA }, redirect: 'follow' });
        if (res.status === 429) {
          await sleep(5000);
          continue;
        }
        if (!res.ok) break;
        const arrBuf = await res.arrayBuffer();
        const buf = Buffer.from(arrBuf);
        if (!isImageBuffer(buf)) break;
        const ext = detectImageExtension(buf) || extensionFromContentType(res.headers.get('content-type')) || '.jpg';
        const filename = `${baseName}${ext}`;
        fs.writeFileSync(path.join(destDir, filename), buf);
        return filename;
      } catch {
        // retry
      }
    }
  }
  return null;
}

async function upsertHeritageImage(record, localUrl, meta) {
  const [existing] = await pool.query(
    'SELECT id, image_url FROM heritage_images WHERE heritage_record_id = ? AND is_primary = 1 ORDER BY id ASC LIMIT 1',
    [record.heritage_record_id]
  );

  let imageId;
  if (existing.length > 0) {
    imageId = existing[0].id;
    await pool.query(
      'UPDATE heritage_images SET image_url = ?, caption = ? WHERE id = ?',
      [localUrl, record.image_caption || record.heritage_title, imageId]
    );
  } else {
    const [ins] = await pool.query(
      'INSERT INTO heritage_images (heritage_record_id, image_url, caption, is_primary, uploaded_at) VALUES (?, ?, ?, 1, NOW())',
      [record.heritage_record_id, localUrl, record.image_caption || record.heritage_title]
    );
    imageId = ins.insertId;
  }

  await pool.query(
    `INSERT INTO heritage_image_attributions
       (heritage_image_id, original_source_url, source_name, author, license_name, license_url, attribution_text, alt_text)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       original_source_url = VALUES(original_source_url),
       source_name = VALUES(source_name),
       author = VALUES(author),
       license_name = VALUES(license_name),
       license_url = VALUES(license_url),
       attribution_text = VALUES(attribution_text),
       alt_text = VALUES(alt_text)`,
    [
      imageId,
      record.source_page_url,
      record.source_name || 'Wikimedia Commons',
      (record.photographer || 'Unknown').slice(0, 255),
      (record.license || 'See source page').slice(0, 100),
      record.license_url || record.source_page_url,
      record.attribution,
      (record.alt_text || record.heritage_title).slice(0, 500),
    ]
  );
}

async function insertDestinationImageIfMissing(destId, destName, localUrl, meta) {
  const [existing] = await pool.query(
    'SELECT id FROM destination_images WHERE destination_id = ? LIMIT 1',
    [destId]
  );
  if (existing.length > 0) return false; // Never overwrite existing working destination images

  const [ins] = await pool.query(
    'INSERT INTO destination_images (destination_id, image_url, caption, is_primary) VALUES (?, ?, ?, 1)',
    [destId, localUrl, destName]
  );
  const destImgId = ins.insertId;
  const attrText = `${destName} by ${meta.photographer}, ${meta.license_name} (${meta.license_url}), via Wikimedia Commons (${meta.source_page_url})`;

  await pool.query(
    `INSERT INTO destination_image_attributions
       (destination_image_id, original_source_url, author, license_name, license_url, attribution_text)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      destImgId,
      meta.source_page_url,
      meta.photographer.slice(0, 255),
      meta.license_name.slice(0, 100),
      meta.license_url,
      attrText,
    ]
  );
  return true;
}

async function main() {
  fs.mkdirSync(HERITAGE_IMG_DIR, { recursive: true });
  fs.mkdirSync(DEST_IMG_DIR, { recursive: true });

  const allHeritage = JSON.parse(fs.readFileSync(NORMALIZED_HERITAGE_PATH, 'utf8'));
  const verifiedHeritage = allHeritage.filter((r) => r.verification_status === 'VERIFIED');

  // Put Murapara Palace (ID 77) first as the test case
  verifiedHeritage.sort((a, b) => (a.heritage_record_id === 77 ? -1 : b.heritage_record_id === 77 ? 1 : a.heritage_record_id - b.heritage_record_id));

  let hSuccess = 0;
  let hFail = 0;
  for (const r of verifiedHeritage) {
    const fileMatch = r.source_page_url.match(/\/wiki\/(File:[^#?]+)/);
    const fileTitle = fileMatch ? decodeURIComponent(fileMatch[1]) : null;
    const baseName = slugify(r.heritage_title);

    let thumbUrl = r.image_url;
    if (fileTitle) {
      try {
        const meta = await fetchCommonsThumbAndMeta(fileTitle);
        if (meta && meta.download_url) thumbUrl = meta.download_url;
      } catch {}
    }

    const filename = await downloadFilePolite(thumbUrl, HERITAGE_IMG_DIR, baseName, r.image_url);
    if (filename) {
      const localUrl = `/images/heritage/${filename}`;
      await upsertHeritageImage(r, localUrl);
      hSuccess++;
      console.log(`[HERITAGE OK] #${r.heritage_record_id} ${r.heritage_title} -> ${localUrl}`);
    } else {
      hFail++;
      console.error(`[HERITAGE FAIL] #${r.heritage_record_id} ${r.heritage_title}`);
    }
  }

  let dSuccess = 0;
  let dFail = 0;
  for (const d of DEST_CURATED) {
    const [destRows] = await pool.query('SELECT id, name FROM tourist_destinations WHERE id = ?', [d.id]);
    if (!destRows.length) continue;
    const destName = destRows[0].name;

    try {
      const meta = await fetchCommonsThumbAndMeta(d.file);
      if (!meta) {
        dFail++;
        continue;
      }
      const filename = await downloadFilePolite(meta.download_url, DEST_IMG_DIR, d.slug, meta.fallback_url);
      if (filename) {
        const localUrl = `/images/destinations/${filename}`;
        const inserted = await insertDestinationImageIfMissing(d.id, destName, localUrl, meta);
        if (inserted) dSuccess++;
        console.log(`[DEST OK] #${d.id} ${destName} -> ${localUrl}`);
      } else {
        dFail++;
        console.error(`[DEST FAIL] #${d.id} ${destName}`);
      }
    } catch (err) {
      dFail++;
      console.error(`[DEST ERR] #${d.id} ${destName}:`, err.message);
    }
  }

  console.log(`\nImport Summary: Heritage=${hSuccess} ok / ${hFail} failed | Destinations=${dSuccess} ok / ${dFail} failed`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
