process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
const sellerProductService = require('../src/modules/marketplace/sellerProduct.service');
const { signAuthToken } = require('../src/utils/jwt');
const { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } = require('../src/utils/cookies');

let server;
let baseUrl;

function getSetCookies(res) {
  if (typeof res.headers.getSetCookie === 'function') {
    return res.headers.getSetCookie();
  }
  const raw = res.headers.get('set-cookie');
  return raw ? [raw] : [];
}

async function fetchCsrfPair() {
  const res = await fetch(`${baseUrl}/api/auth/csrf-token`);
  assert.equal(res.status, 200);
  const body = await res.json();
  const cookieHeader = getSetCookies(res).find((c) =>
    c.startsWith(`${CSRF_COOKIE_NAME}=`)
  );
  assert.ok(cookieHeader);
  return {
    csrfToken: body.csrfToken,
    csrfCookiePair: `${CSRF_COOKIE_NAME}=${encodeURIComponent(body.csrfToken)}`,
  };
}

function createFakeConnection(queryHandler) {
  const calls = [];
  const state = {
    began: false,
    committed: false,
    rolledBack: false,
    released: false,
  };

  return {
    calls,
    state,
    conn: {
      async beginTransaction() {
        state.began = true;
      },
      async commit() {
        state.committed = true;
      },
      async rollback() {
        state.rolledBack = true;
      },
      release() {
        state.released = true;
      },
      async query(sql, params) {
        calls.push({ sql, params });
        return queryHandler(sql, params, calls);
      },
    },
  };
}

const authRolesByUserId = new Map();

function stubAuthState() {
  return mock.method(authService, 'getUserAuthState', async (userId) => {
    const roles = authRolesByUserId.get(Number(userId));
    return roles ? { account_status: 'ACTIVE', roles } : null;
  });
}

function makeAuthToken(id, roles, email = `user${id}@example.com`) {
  authRolesByUserId.set(Number(id), roles);
  return signAuthToken({ id, email, roles });
}

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  mock.restoreAll();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

beforeEach(() => {
  mock.restoreAll();
  authRolesByUserId.clear();
  stubAuthState();
});

describe('Order management authentication, authorization, and CSRF protection', () => {
  it('returns 401 for unauthenticated requests to seller, admin, and cancel order endpoints', async () => {
    const routes = [
      { method: 'GET', path: '/api/sellers/me/orders' },
      { method: 'GET', path: '/api/sellers/me/orders/1' },
      { method: 'PATCH', path: '/api/sellers/me/orders/1/status', body: { status: 'CONFIRMED' } },
      { method: 'GET', path: '/api/admin/orders' },
      { method: 'GET', path: '/api/admin/orders/1' },
      { method: 'PATCH', path: '/api/admin/orders/1/status', body: { status: 'CONFIRMED' } },
      { method: 'PATCH', path: '/api/orders/1/cancel' },
    ];

    for (const r of routes) {
      const res = await fetch(`${baseUrl}${r.path}`, {
        method: r.method,
        headers: r.body ? { 'Content-Type': 'application/json' } : undefined,
        body: r.body ? JSON.stringify(r.body) : undefined,
      });
      assert.equal(res.status, 401, `Expected 401 for ${r.method} ${r.path}`);
    }
  });

  it('enforces SELLER and ADMIN roles across seller, product, and admin order endpoints', async () => {
    const userToken = makeAuthToken(10, ['REGISTERED_USER']);
    const sellerToken = makeAuthToken(20, ['SELLER']);

    const userSellerOrdersRes = await fetch(`${baseUrl}/api/sellers/me/orders`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(userSellerOrdersRes.status, 403);

    const sellerAdminOrdersRes = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(sellerAdminOrdersRes.status, 403);
  });

  it('enforces approved and active seller status via shared middleware on both order and product routes', async () => {
    const sellerToken = makeAuthToken(20, ['SELLER']);

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 2,
      shop_name: 'Pending Looms',
      is_approved: false,
      is_active: true,
    }));

    const orderRes = await fetch(`${baseUrl}/api/sellers/me/orders`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(orderRes.status, 403);

    const productRes = await fetch(`${baseUrl}/api/sellers/me/products`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(productRes.status, 403);

    mock.restoreAll();
    stubAuthState();
    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 2,
      shop_name: 'Inactive Looms',
      is_approved: true,
      is_active: false,
    }));

    const inactiveProductRes = await fetch(`${baseUrl}/api/sellers/me/products`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(inactiveProductRes.status, 403);
  });

  it('requires valid CSRF token for cookie-authenticated order status and cancel mutations', async () => {
    const buyerToken = makeAuthToken(10, ['REGISTERED_USER']);
    const sellerToken = makeAuthToken(20, ['SELLER']);
    const adminToken = makeAuthToken(30, ['ADMIN']);

    const checks = [
      { path: '/api/orders/1/cancel', token: buyerToken, body: undefined },
      {
        path: '/api/sellers/me/orders/1/status',
        token: sellerToken,
        body: { status: 'CONFIRMED' },
      },
      {
        path: '/api/admin/orders/1/status',
        token: adminToken,
        body: { status: 'CONFIRMED' },
      },
    ];

    for (const c of checks) {
      const res = await fetch(`${baseUrl}${c.path}`, {
        method: 'PATCH',
        headers: {
          Cookie: `${AUTH_COOKIE_NAME}=${c.token}`,
          ...(c.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: c.body ? JSON.stringify(c.body) : undefined,
      });
      assert.equal(res.status, 403, `Expected 403 CSRF check on ${c.path}`);
    }
  });
});

describe('Seller order isolation, multi-seller rejection, and transitions', () => {
  it('lists only seller-scoped fields and detects multi-seller orders without leaking grand totals', async () => {
    const sellerToken = makeAuthToken(20, ['SELLER']);

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 7,
      shop_name: 'Sonargaon Looms',
      is_approved: true,
      is_active: true,
    }));

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('SELECT COUNT(*) AS total')) {
        assert.ok(sql.includes('oi_filter.seller_id = ?'));
        return [[{ total: 1 }]];
      }
      if (sql.includes('FROM orders o')) {
        return [
          [
            {
              id: 501,
              order_number: 'HB-20261209-AAAA1111',
              order_status: 'PENDING',
              placed_at: '2026-12-09T10:00:00.000Z',
              updated_at: '2026-12-09T10:00:00.000Z',
              seller_item_count: 1,
              seller_total_quantity: 2,
              seller_subtotal_amount: '3000.00',
              distinct_seller_count: 2,
              shipping_recipient_name: 'Nadia Rahman',
              shipping_district_name: 'Dhaka',
              shipping_division_name: 'Dhaka',
            },
          ],
        ];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const res = await fetch(`${baseUrl}/api/sellers/me/orders?order_status=PENDING`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].seller_subtotal_amount, 3000);
    assert.equal(body.data[0].is_multi_seller, true);
    assert.equal(body.data[0].subtotal_amount, undefined);
    assert.equal(body.data[0].total_amount, undefined);
    assert.equal(body.data[0].buyer_email, undefined);
  });

  it('returns 404 when seller requests an order containing none of their items', async () => {
    const sellerToken = makeAuthToken(20, ['SELLER']);

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 7,
      shop_name: 'Sonargaon Looms',
      is_approved: true,
      is_active: true,
    }));

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM orders')) {
        return [[{ id: 502, order_number: 'HB-502', order_status: 'PENDING', placed_at: '', updated_at: '' }]];
      }
      if (sql.includes('FROM order_items oi')) {
        assert.ok(sql.includes('oi.seller_id = ?'));
        return [[]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const res = await fetch(`${baseUrl}/api/sellers/me/orders/502`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(res.status, 404);
  });

  it('rejects seller status updates on multi-seller orders with 409', async () => {
    const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
    const sellerToken = makeAuthToken(20, ['SELLER']);

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 7,
      shop_name: 'Sonargaon Looms',
      is_approved: true,
      is_active: true,
    }));

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 501, order_number: 'HB-501', buyer_user_id: 99, order_status: 'PENDING' }]];
      }
      if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
        return [
          [
            { id: 1, product_id: 10, seller_id: 7, quantity: 1 },
            { id: 2, product_id: 20, seller_id: 8, quantity: 2 },
          ],
        ];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    const res = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: `${csrfCookiePair}; ${AUTH_COOKIE_NAME}=${sellerToken}`,
      },
      body: JSON.stringify({ status: 'CONFIRMED' }),
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.match(body.message, /multi-seller/i);
    assert.equal(fake.state.rolledBack, true);
    assert.equal(fake.state.released, true);
  });

  it('validates status input strictly (400 unknown/extra keys, 409 REFUNDED & invalid transitions)', async () => {
    const sellerToken = makeAuthToken(20, ['SELLER']);

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 7,
      shop_name: 'Sonargaon Looms',
      is_approved: true,
      is_active: true,
    }));

    const extraFieldRes = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({ status: 'CONFIRMED', extra: true }),
    });
    assert.equal(extraFieldRes.status, 400);

    const unknownStatusRes = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({ status: 'NONEXISTENT' }),
    });
    assert.equal(unknownStatusRes.status, 400);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 501, order_number: 'HB-501', buyer_user_id: 99, order_status: 'PENDING' }]];
      }
      if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
        return [[{ id: 1, product_id: 10, seller_id: 7, quantity: 1 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    const refundedRes = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({ status: 'REFUNDED' }),
    });
    assert.equal(refundedRes.status, 409);

    const skipTransitionRes = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({ status: 'SHIPPED' }),
    });
    assert.equal(skipTransitionRes.status, 409);
  });

  it('executes valid forward seller transition without modifying stock', async () => {
    const sellerToken = makeAuthToken(20, ['SELLER']);
    let currentStatus = 'PENDING';

    mock.method(sellerProductService, 'getApprovedSellerByUserId', async () => ({
      id: 7,
      shop_name: 'Sonargaon Looms',
      is_approved: true,
      is_active: true,
    }));

    const fake = createFakeConnection(async (sql, params) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 501, order_number: 'HB-501', buyer_user_id: 99, order_status: currentStatus }]];
      }
      if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
        return [[{ id: 1, product_id: 10, seller_id: 7, quantity: 2 }]];
      }
      if (sql.includes('UPDATE orders')) {
        currentStatus = params[0];
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM orders')) {
        return [[{ id: 501, order_number: 'HB-501', order_status: currentStatus, placed_at: '', updated_at: '' }]];
      }
      if (sql.includes('FROM order_items oi')) {
        return [
          [
            {
              id: 1,
              product_id: 10,
              seller_id: 7,
              product_title_snapshot: 'Jamdani',
              unit_price_snapshot: '2000.00',
              quantity: 2,
              line_total: '4000.00',
              product_slug: 'jamdani',
              shop_name: 'Sonargaon Looms',
              primary_image_url: null,
            },
          ],
        ];
      }
      if (sql.includes('COUNT(DISTINCT seller_id)')) {
        return [[{ seller_count: 1 }]];
      }
      if (sql.includes('FROM shipping_addresses')) {
        return [[]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const res = await fetch(`${baseUrl}/api/sellers/me/orders/501/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({ status: 'CONFIRMED' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.order_status, 'CONFIRMED');
    assert.equal(fake.state.committed, true);
    assert.equal(
      fake.calls.some((c) => c.sql.includes('UPDATE products')),
      false
    );
  });
});

describe('Customer cancellation and atomic stock restoration', () => {
  it('returns 404 when cancelling another buyer order and 409 when order is not PENDING', async () => {
    const buyerToken = makeAuthToken(99, ['REGISTERED_USER']);

    const otherBuyerFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 600, order_number: 'HB-600', buyer_user_id: 555, order_status: 'PENDING' }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => otherBuyerFake.conn);

    const otherRes = await fetch(`${baseUrl}/api/orders/600/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert.equal(otherRes.status, 404);
    assert.equal(otherBuyerFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    const confirmedFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 601, order_number: 'HB-601', buyer_user_id: 99, order_status: 'CONFIRMED' }]];
      }
      if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
        return [[{ id: 1, product_id: 10, seller_id: 7, quantity: 1 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => confirmedFake.conn);

    const confirmedRes = await fetch(`${baseUrl}/api/orders/601/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert.equal(confirmedRes.status, 409);
  });

  it('restores stock in ascending product_id order once and blocks duplicate cancellation', async () => {
    const buyerToken = makeAuthToken(99, ['REGISTERED_USER']);
    let orderStatus = 'PENDING';
    const stockMap = new Map([
      [5, 1],
      [12, 4],
    ]);

    mock.method(pool, 'getConnection', async () => {
      const fake = createFakeConnection(async (sql, params) => {
        if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
          return [[{ id: 700, order_number: 'HB-700', buyer_user_id: 99, order_status: orderStatus }]];
        }
        if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
          return [
            [
              { id: 1, product_id: 12, seller_id: 8, quantity: 3 },
              { id: 2, product_id: 5, seller_id: 7, quantity: 2 },
            ],
          ];
        }
        if (sql.includes('UPDATE orders')) {
          if (orderStatus !== params[2]) return [{ affectedRows: 0 }];
          orderStatus = params[0];
          return [{ affectedRows: 1 }];
        }
        if (sql.includes('SELECT id') && sql.includes('FROM products')) {
          assert.deepEqual(params[0], [5, 12]);
          return [[{ id: 5 }, { id: 12 }]];
        }
        if (sql.includes('UPDATE products')) {
          const [qty, pid] = params;
          stockMap.set(pid, stockMap.get(pid) + qty);
          return [{ affectedRows: 1 }];
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      });
      return fake.conn;
    });

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM orders')) {
        return [
          [
            {
              id: 700,
              order_number: 'HB-700',
              buyer_user_id: 99,
              subtotal_amount: '5000.00',
              shipping_fee: '0.00',
              total_amount: '5000.00',
              order_status: orderStatus,
              placed_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      if (sql.includes('FROM order_items oi')) {
        return [[]];
      }
      if (sql.includes('FROM shipping_addresses')) {
        return [[]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const [firstRes, secondRes] = await Promise.all([
      fetch(`${baseUrl}/api/orders/700/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${buyerToken}` },
      }),
      fetch(`${baseUrl}/api/orders/700/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${buyerToken}` },
      }),
    ]);

    const statuses = [firstRes.status, secondRes.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);
    assert.equal(stockMap.get(5), 3);
    assert.equal(stockMap.get(12), 7);
  });
});

describe('Admin order management and overview metrics', () => {
  it('lists orders with filters/pagination and exposes order detail without buyer passwords', async () => {
    const adminToken = makeAuthToken(1, ['ADMIN']);

    mock.method(pool, 'query', async (sql, params) => {
      if (sql.includes('SELECT COUNT(*) AS total') && sql.includes('FROM orders o')) {
        assert.ok(sql.includes('o.order_status = ?'));
        assert.ok(sql.includes('oi_filter.seller_id = ?'));
        assert.ok(sql.includes('sa.recipient_name LIKE ?'));
        assert.equal(params[0], 'PENDING');
        assert.equal(params[1], 7);
        assert.equal(params[2], '%Nadia%');
        return [[{ total: 1 }]];
      }
      if (sql.includes('INNER JOIN users u ON u.id = o.buyer_user_id') && sql.includes('LIMIT ? OFFSET ?')) {
        return [
          [
            {
              id: 800,
              order_number: 'HB-800',
              buyer_user_id: 99,
              buyer_name: 'Nadia Rahman',
              buyer_email: 'nadia@example.com',
              subtotal_amount: '4000.00',
              shipping_fee: '0.00',
              total_amount: '4000.00',
              order_status: 'PENDING',
              placed_at: '',
              updated_at: '',
              item_count: 2,
              total_quantity: 3,
              seller_count: 2,
              shipping_recipient_name: 'Nadia Rahman',
              shipping_phone: '+8801712345678',
              shipping_district_name: 'Dhaka',
              shipping_division_name: 'Dhaka',
            },
          ],
        ];
      }
      if (sql.includes('WHERE o.id = ?')) {
        return [
          [
            {
              id: 800,
              order_number: 'HB-800',
              buyer_user_id: 99,
              subtotal_amount: '4000.00',
              shipping_fee: '0.00',
              total_amount: '4000.00',
              order_status: 'PENDING',
              placed_at: '',
              updated_at: '',
              buyer_full_name: 'Nadia Rahman',
              buyer_email: 'nadia@example.com',
              buyer_phone: '+8801712345678',
              buyer_account_status: 'ACTIVE',
            },
          ],
        ];
      }
      if (sql.includes('FROM order_items oi')) {
        return [
          [
            {
              id: 1,
              product_id: 10,
              seller_id: 7,
              product_title_snapshot: 'Jamdani',
              unit_price_snapshot: '2000.00',
              quantity: 1,
              line_total: '2000.00',
              product_slug: 'jamdani',
              shop_name: 'Sonargaon Looms',
              primary_image_url: null,
            },
            {
              id: 2,
              product_id: 20,
              seller_id: 8,
              product_title_snapshot: 'Pottery Bowl',
              unit_price_snapshot: '1000.00',
              quantity: 2,
              line_total: '2000.00',
              product_slug: 'pottery-bowl',
              shop_name: 'Dhamrai Clay',
              primary_image_url: null,
            },
          ],
        ];
      }
      if (sql.includes('FROM shipping_addresses')) {
        return [[]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const listRes = await fetch(
      `${baseUrl}/api/admin/orders?order_status=PENDING&seller_id=7&q=Nadia&limit=10&offset=0`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.data[0].is_multi_seller, true);
    assert.equal(listBody.pagination.total, 1);

    const detailRes = await fetch(`${baseUrl}/api/admin/orders/800`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.items.length, 2);
    assert.equal(detailBody.data.buyer.email, 'nadia@example.com');
    assert.equal(detailBody.data.buyer.password_hash, undefined);
  });

  it('allows admin to manage multi-seller orders and cancel from PROCESSING with stock restoration', async () => {
    const adminToken = makeAuthToken(1, ['ADMIN']);
    let orderStatus = 'PROCESSING';
    let restored = 0;

    const fake = createFakeConnection(async (sql, params) => {
      if (sql.includes('FROM orders') && sql.includes('FOR UPDATE')) {
        return [[{ id: 801, order_number: 'HB-801', buyer_user_id: 99, order_status: orderStatus }]];
      }
      if (sql.includes('FROM order_items') && sql.includes('FOR UPDATE')) {
        return [
          [
            { id: 1, product_id: 10, seller_id: 7, quantity: 1 },
            { id: 2, product_id: 20, seller_id: 8, quantity: 3 },
          ],
        ];
      }
      if (sql.includes('UPDATE orders')) {
        orderStatus = params[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('SELECT id') && sql.includes('FROM products')) {
        return [[{ id: 10 }, { id: 20 }]];
      }
      if (sql.includes('UPDATE products')) {
        restored += params[0];
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('WHERE o.id = ?')) {
        return [
          [
            {
              id: 801,
              order_number: 'HB-801',
              buyer_user_id: 99,
              subtotal_amount: '4000.00',
              shipping_fee: '0.00',
              total_amount: '4000.00',
              order_status: orderStatus,
              placed_at: '',
              updated_at: '',
              buyer_full_name: 'Nadia Rahman',
              buyer_email: 'nadia@example.com',
              buyer_phone: null,
              buyer_account_status: 'ACTIVE',
            },
          ],
        ];
      }
      if (sql.includes('FROM order_items oi')) {
        return [
          [
            {
              id: 1,
              product_id: 10,
              seller_id: 7,
              product_title_snapshot: 'Jamdani',
              unit_price_snapshot: '1000.00',
              quantity: 1,
              line_total: '1000.00',
              product_slug: 'jamdani',
              shop_name: 'Sonargaon Looms',
              primary_image_url: null,
            },
            {
              id: 2,
              product_id: 20,
              seller_id: 8,
              product_title_snapshot: 'Pottery Bowl',
              unit_price_snapshot: '1000.00',
              quantity: 3,
              line_total: '3000.00',
              product_slug: 'pottery-bowl',
              shop_name: 'Dhamrai Clay',
              primary_image_url: null,
            },
          ],
        ];
      }
      if (sql.includes('FROM shipping_addresses')) {
        return [[]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const res = await fetch(`${baseUrl}/api/admin/orders/801/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'CANCELLED' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.order_status, 'CANCELLED');
    assert.equal(restored, 4);
    assert.equal(fake.state.committed, true);
  });

  it('includes orders_count and pending_orders_count in GET /api/admin/overview', async () => {
    const adminToken = makeAuthToken(1, ['ADMIN']);

    const res = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(typeof body.data.orders_count, 'number');
    assert.equal(typeof body.data.pending_orders_count, 'number');
    assert.equal(typeof body.data.users_count, 'number');
    assert.equal(typeof body.data.approved_sellers_count, 'number');
  });
});
