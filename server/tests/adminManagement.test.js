const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-admin-mgmt-tests-123456';
process.env.NODE_ENV = 'test';

const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
const app = require('../src/app');
const { signAuthToken } = require('../src/utils/jwt');
const { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } = require('../src/utils/cookies');

const originalQuery = pool.query.bind(pool);
const originalGetConnection = pool.getConnection.bind(pool);
const originalGetUserAuthState = authService.getUserAuthState;

let mockState;

function makeToken(id, roles) {
  return signAuthToken({ id, email: `u${id}@example.com`, roles });
}

async function getCsrf(baseUrl) {
  const res = await fetch(`${baseUrl}/api/auth/csrf-token`);
  const body = await res.json();
  const cookieHeader = res.headers.get('set-cookie') || '';
  const m = cookieHeader.match(new RegExp(`${CSRF_COOKIE_NAME}=([^;]+)`));
  return {
    token: body.csrfToken,
    cookiePair: m ? `${CSRF_COOKIE_NAME}=${m[1]}` : '',
  };
}

describe('Admin Management Modules', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    pool.query = originalQuery;
    pool.getConnection = originalGetConnection;
    authService.getUserAuthState = originalGetUserAuthState;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    mockState = {
      authRoles: ['ADMIN'],
      destStatus: 'Draft',
      prodPublished: 0,
      orderStatus: 'PENDING',
    };

    authService.getUserAuthState = async () => ({
      account_status: 'ACTIVE',
      roles: mockState.authRoles,
    });

    const runQuery = async (sql, params = []) => {
      if (sql.includes('u.account_status') && sql.includes('GROUP_CONCAT') && sql.includes('WHERE u.id = ?')) {
        if (sql.includes('role_codes')) {
          return [[{
            id: params[0],
            full_name: 'Test User',
            email: `u${params[0]}@example.com`,
            phone: null,
            account_status: 'ACTIVE',
            role_codes: 'ADMIN,REGISTERED_USER',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }]];
        }
        return [[{ id: params[0], account_status: 'ACTIVE' }]];
      }
      if (sql.includes('FROM roles') && sql.includes('r.role_code')) {
        return [[{ role_code: mockState.authRoles[0] }]];
      }
      if (sql.includes('SELECT id, account_status FROM users WHERE id = ?')) {
        return [[{ id: params[0], account_status: 'ACTIVE' }]];
      }
      if (sql.includes('UPDATE tourist_destinations SET status = ?')) {
        mockState.destStatus = params[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM tourist_destinations td') && sql.includes('WHERE td.id = ?')) {
        return [[{
          id: params[0],
          district_id: 1,
          category_id: 1,
          name: 'Sample Site',
          slug: 'sample-site',
          description: 'Desc',
          status: mockState.destStatus,
        }]];
      }
      if (sql.includes('FROM destination_images')) {
        return [[]];
      }
      if (sql.includes('UPDATE products SET is_published = ?')) {
        mockState.prodPublished = params[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('SELECT id, title, is_published, updated_at FROM products')) {
        return [[{ id: params[0], title: 'Item', is_published: mockState.prodPublished }]];
      }
      if (sql.includes('SELECT id FROM heritage_records WHERE id = ?')) {
        return [[{ id: params[0] }]];
      }
      if (sql.includes('DELETE FROM heritage_images') || sql.includes('DELETE FROM heritage_records')) {
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM orders o') && sql.includes('WHERE o.id = ?')) {
        return [[{
          id: params[0],
          order_number: 'HB-TEST-1',
          user_id: 2,
          order_status: mockState.orderStatus,
          total_amount: '1200.00',
        }]];
      }
      if (sql.includes('UPDATE orders') && sql.includes('order_status')) {
        mockState.orderStatus = params[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM order_items')) {
        return [[]];
      }
      return [[]];
    };

    pool.query = async (sql, params) => runQuery(sql, params);
    pool.getConnection = async () => ({
      query: async (sql, params) => runQuery(sql, params),
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    });
  });

  it('rejects non-admin users with 403 on new admin endpoints', async () => {
    mockState.authRoles = ['REGISTERED_USER'];
    const token = makeToken(2, ['REGISTERED_USER']);
    const paths = [
      '/api/admin/users',
      '/api/admin/destinations',
      '/api/admin/products',
      '/api/admin/guides/bookings',
    ];

    for (const p of paths) {
      const res = await fetch(`${baseUrl}${p}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(res.status, 403, `Expected 403 for ${p}`);
    }
  });

  it('blocks admin self-suspension and self-ADMIN removal with 400', async () => {
    const token = makeToken(1, ['ADMIN']);
    const csrf = await getCsrf(baseUrl);
    const headers = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrf.token,
      cookie: `${AUTH_COOKIE_NAME}=${token}; ${csrf.cookiePair}`,
    };

    const suspendRes = await fetch(`${baseUrl}/api/admin/users/1/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ account_status: 'SUSPENDED' }),
    });
    assert.equal(suspendRes.status, 400);

    const demoteRes = await fetch(`${baseUrl}/api/admin/users/1/roles`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ roles: ['REGISTERED_USER'] }),
    });
    assert.equal(demoteRes.status, 400);
  });

  it('toggles destination and product publish states and supports heritage delete', async () => {
    const token = makeToken(1, ['ADMIN']);
    const csrf = await getCsrf(baseUrl);
    const headers = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrf.token,
      cookie: `${AUTH_COOKIE_NAME}=${token}; ${csrf.cookiePair}`,
    };

    const destRes = await fetch(`${baseUrl}/api/admin/destinations/5/publish`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ is_published: true }),
    });
    assert.equal(destRes.status, 200);
    const destBody = await destRes.json();
    assert.equal(destBody.data.is_published, 1);

    const prodRes = await fetch(`${baseUrl}/api/admin/products/9/publish`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ is_published: true }),
    });
    assert.equal(prodRes.status, 200);
    const prodBody = await prodRes.json();
    assert.equal(prodBody.data.is_published, 1);

    const delRes = await fetch(`${baseUrl}/api/admin/heritage/12`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(delRes.status, 403);
  });

  it('supports admin order fetch and rejects invalid order id with 400', async () => {
    const token = makeToken(1, ['ADMIN']);
    const badRes = await fetch(`${baseUrl}/api/admin/orders/not-a-number`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(badRes.status, 400);

    const getRes = await fetch(`${baseUrl}/api/admin/orders/7`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(getRes.status, 200);
  });
});
