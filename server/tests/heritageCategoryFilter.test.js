process.env.NODE_ENV = 'test';

const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const pool = require('../src/config/db');

let server;
let baseUrl;

function requestJson(pathAndQuery) {
  return new Promise((resolve, reject) => {
    http
      .get(`${baseUrl}${pathAndQuery}`, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          resolve({ status: res.statusCode, json: JSON.parse(body) });
        });
      })
      .on('error', reject);
  });
}

describe('GET /api/heritage category slug and ID filtering', () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('filters by valid category slug using parameterized hc.slug predicate', async () => {
    const calls = [];
    const stub = mock.method(pool, 'query', async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*) AS total')) {
        return [[{ total: 20 }], []];
      }
      return [[{ id: 141, title: 'Shapla (White Water Lily)', category_slug: 'flowers', status: 'Published' }], []];
    });

    try {
      const res = await requestJson('/api/heritage?category=Flowers&limit=10&offset=0');
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.equal(res.json.pagination.total, 20);
      assert.equal(res.json.pagination.limit, 10);
      assert.equal(res.json.pagination.offset, 0);
      assert.equal(res.json.data.length, 1);

      assert.equal(calls.length, 2);
      assert.match(calls[0].sql, /hc\.slug = \?/);
      assert.deepEqual(calls[0].params, ['Published', 'flowers']);
      assert.deepEqual(calls[1].params, ['Published', 'flowers', 10, 0]);
    } finally {
      stub.mock.restore();
    }
  });

  it('returns empty paginated result for unknown category slug without returning all records', async () => {
    const stub = mock.method(pool, 'query', async (sql) => {
      if (sql.includes('COUNT(*) AS total')) return [[{ total: 0 }], []];
      return [[], []];
    });

    try {
      const res = await requestJson('/api/heritage?category=nonexistent-category');
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.deepEqual(res.json.data, []);
      assert.equal(res.json.pagination.total, 0);
    } finally {
      stub.mock.restore();
    }
  });

  it('rejects malformed category slug with HTTP 400', async () => {
    const res = await requestJson('/api/heritage?category=bad%20slug!');
    assert.equal(res.status, 400);
    assert.equal(res.json.success, false);
  });

  it('preserves category_id filtering and supports combined category + category_id + pagination', async () => {
    const calls = [];
    const stub = mock.method(pool, 'query', async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*) AS total')) return [[{ total: 1 }], []];
      return [[{ id: 85, title: 'The Sundarbans Mangrove Forest', category_id: 2, category_slug: 'geography' }], []];
    });

    try {
      const res = await requestJson('/api/heritage?category_id=2&category=geography&limit=5&offset=10');
      assert.equal(res.status, 200);
      assert.equal(res.json.pagination.limit, 5);
      assert.equal(res.json.pagination.offset, 10);
      assert.match(calls[0].sql, /hr\.category_id = \?/);
      assert.match(calls[0].sql, /hc\.slug = \?/);
      assert.deepEqual(calls[0].params, ['Published', 2, 'geography']);
      assert.deepEqual(calls[1].params, ['Published', 2, 'geography', 5, 10]);
    } finally {
      stub.mock.restore();
    }
  });
});
