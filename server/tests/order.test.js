process.env.NODE_ENV = 'test';

const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
const orderService = require('../src/modules/marketplace/order.service');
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

const VALID_SHIPPING = {
  recipient_name: 'Nadia Rahman',
  phone: '+8801712345678',
  district_id: 1,
  address_line: 'House 14, Road 6, Dhanmondi, Dhaka',
  postal_code: '1209',
};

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

describe('Orders API authentication and CSRF protection', () => {
  it('returns 401 for unauthenticated requests to all order endpoints', async () => {
    const routes = [
      { method: 'POST', path: '/api/orders', body: VALID_SHIPPING },
      { method: 'GET', path: '/api/orders' },
      { method: 'GET', path: '/api/orders/1' },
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

  it('rejects cookie-authenticated POST /api/orders without CSRF token', async () => {
    const token = signAuthToken({
      id: 999,
      email: 'buyer@example.com',
      roles: ['REGISTERED_USER'],
    });

    const res = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
      },
      body: JSON.stringify(VALID_SHIPPING),
    });
    assert.equal(res.status, 403);
  });
});

describe('Orders API input validation and tamper protection', () => {
  it('rejects invalid shipping fields and client-supplied pricing/status/ownership fields', async () => {
    const token = signAuthToken({
      id: 999,
      email: 'buyer@example.com',
      roles: ['REGISTERED_USER'],
    });
    const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
    const cookieHeader = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; ${csrfCookiePair}`;
    const stateStub = mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));

    try {
      const badBodies = [
        {},
        { ...VALID_SHIPPING, recipient_name: 'A' },
        { ...VALID_SHIPPING, phone: 'bad' },
        { ...VALID_SHIPPING, district_id: 0 },
        { ...VALID_SHIPPING, address_line: 'abc' },
        { ...VALID_SHIPPING, postal_code: '1' },
        { ...VALID_SHIPPING, buyer_user_id: 1 },
        { ...VALID_SHIPPING, total_amount: 1 },
        { ...VALID_SHIPPING, subtotal_amount: 0 },
        { ...VALID_SHIPPING, shipping_fee: 0 },
        { ...VALID_SHIPPING, order_status: 'CONFIRMED' },
        { ...VALID_SHIPPING, order_items: [] },
        { shipping_address: { ...VALID_SHIPPING, price: 10 } },
      ];

      for (const payload of badBodies) {
        const res = await fetch(`${baseUrl}/api/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookieHeader,
            'X-CSRF-Token': csrfToken,
          },
          body: JSON.stringify(payload),
        });
        assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(payload)}`);
      }

      const badId = await fetch(`${baseUrl}/api/orders/abc`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(badId.status, 400);

      const badStatus = await fetch(`${baseUrl}/api/orders?order_status=UNKNOWN`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(badStatus.status, 400);
    } finally {
      stateStub.mock.restore();
    }
  });
});

describe('Order service placement, snapshots, locking, and rollback', () => {
  it('rejects empty cart and rolls back cleanly', async () => {
    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM districts')) return [[{ id: 1 }]];
      if (sql.includes('FROM shopping_carts')) return [[]];
      return [[]];
    });
    mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'getConnection', async () => fake.conn);

    try {
      await assert.rejects(
        () => orderService.placeOrder(999, VALID_SHIPPING),
        (err) => err.statusCode === 400 && /cart is empty/i.test(err.message)
      );
      assert.equal(fake.state.rolledBack, true);
      assert.equal(fake.state.committed, false);
      assert.equal(fake.state.released, true);
    } finally {
      mock.restoreAll();
    }
  });

  it('rejects unavailable product, self-owned product, and insufficient stock with full rollback', async () => {
    // 1. Unpublished product
    {
      const fake = createFakeConnection(async (sql) => {
        if (sql.includes('FROM districts')) return [[{ id: 1 }]];
        if (sql.includes('FROM shopping_carts')) return [[{ id: 10 }]];
        if (sql.includes('FROM cart_items')) return [[{ id: 20, product_id: 5, quantity: 1 }]];
        if (sql.includes('FROM products p')) {
          return [[{
            id: 5, seller_id: 2, title: 'Hidden Craft', price: '500.00',
            stock_quantity: 5, is_published: 0, seller_user_id: 50,
            seller_is_approved: 1, seller_is_active: 1,
          }]];
        }
        return [[]];
      });
      mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => orderService.placeOrder(999, VALID_SHIPPING),
          (err) => err.statusCode === 409
        );
        assert.equal(fake.state.rolledBack, true);
        assert.equal(fake.state.committed, false);
      } finally {
        mock.restoreAll();
      }
    }

    // 2. Self-owned product
    {
      const fake = createFakeConnection(async (sql) => {
        if (sql.includes('FROM districts')) return [[{ id: 1 }]];
        if (sql.includes('FROM shopping_carts')) return [[{ id: 10 }]];
        if (sql.includes('FROM cart_items')) return [[{ id: 20, product_id: 5, quantity: 1 }]];
        if (sql.includes('FROM products p')) {
          return [[{
            id: 5, seller_id: 2, title: 'Own Craft', price: '500.00',
            stock_quantity: 5, is_published: 1, seller_user_id: 999,
            seller_is_approved: 1, seller_is_active: 1,
          }]];
        }
        return [[]];
      });
      mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => orderService.placeOrder(999, VALID_SHIPPING),
          (err) => err.statusCode === 403
        );
        assert.equal(fake.state.rolledBack, true);
      } finally {
        mock.restoreAll();
      }
    }

    // 3. Guarded stock update fails mid-transaction -> rolls back everything & does not clear cart
    {
      const fake = createFakeConnection(async (sql) => {
        if (sql.includes('FROM districts')) return [[{ id: 1 }]];
        if (sql.includes('FROM shopping_carts')) return [[{ id: 10 }]];
        if (sql.includes('FROM cart_items')) return [[{ id: 20, product_id: 5, quantity: 2 }]];
        if (sql.includes('FROM products p')) {
          return [[{
            id: 5, seller_id: 2, title: 'Jamdani Stole', price: '1200.00',
            stock_quantity: 2, is_published: 1, seller_user_id: 50,
            seller_is_approved: 1, seller_is_active: 1,
          }]];
        }
        if (sql.includes('INSERT INTO orders')) return [{ insertId: 77 }];
        if (sql.includes('INSERT INTO order_items')) return [{ insertId: 88 }];
        if (sql.includes('INSERT INTO shipping_addresses')) return [{ insertId: 99 }];
        if (sql.includes('UPDATE products')) return [{ affectedRows: 0 }];
        return [{ affectedRows: 1 }];
      });
      mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => orderService.placeOrder(999, VALID_SHIPPING),
          (err) => err.statusCode === 409
        );
        assert.equal(fake.state.rolledBack, true);
        assert.equal(fake.state.committed, false);
        assert.equal(
          fake.calls.some((c) => c.sql.includes('DELETE FROM cart_items')),
          false
        );
      } finally {
        mock.restoreAll();
      }
    }
  });

  it('creates order with server-computed snapshots, decrements stock, clears cart, and returns HTTP 201', async () => {
    let insertedOrderParams = null;
    const insertedItemParams = [];
    let clearedCartId = null;

    const fake = createFakeConnection(async (sql, params) => {
      if (sql.includes('DELETE FROM cart_items')) {
        clearedCartId = params[0];
        return [{ affectedRows: 2 }];
      }
      if (sql.includes('FROM districts')) return [[{ id: 1 }]];
      if (sql.includes('FROM shopping_carts')) return [[{ id: 10 }]];
      if (sql.includes('FROM cart_items')) {
        return [[
          { id: 20, product_id: 5, quantity: 2 },
          { id: 21, product_id: 8, quantity: 1 },
        ]];
      }
      if (sql.includes('FROM products p')) {
        assert.match(sql, /ORDER BY p\.id ASC\s+FOR UPDATE/i);
        return [[
          {
            id: 5, seller_id: 2, title: 'Pottery Pitcher', price: '450.25',
            stock_quantity: 10, is_published: 1, seller_user_id: 50,
            seller_is_approved: 1, seller_is_active: 1,
          },
          {
            id: 8, seller_id: 3, title: 'Cane Basket', price: '799.50',
            stock_quantity: 3, is_published: 1, seller_user_id: 60,
            seller_is_approved: 1, seller_is_active: 1,
          },
        ]];
      }
      if (sql.includes('INSERT INTO orders')) {
        insertedOrderParams = params;
        return [{ insertId: 301 }];
      }
      if (sql.includes('INSERT INTO order_items')) {
        insertedItemParams.push(params);
        return [{ insertId: insertedItemParams.length }];
      }
      if (sql.includes('INSERT INTO shipping_addresses')) return [{ insertId: 401 }];
      if (sql.includes('UPDATE products')) return [{ affectedRows: 1 }];
      return [{ affectedRows: 1 }];
    });

    mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'getConnection', async () => fake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM orders')) {
        return [[{
          id: 301,
          order_number: insertedOrderParams[0],
          buyer_user_id: 999,
          subtotal_amount: '1700.00',
          shipping_fee: '0.00',
          total_amount: '1700.00',
          order_status: 'PENDING',
          placed_at: '2026-12-09T14:20:00.000Z',
          updated_at: '2026-12-09T14:20:00.000Z',
        }]];
      }
      if (sql.includes('FROM order_items')) {
        return [[
          {
            id: 1, product_id: 5, seller_id: 2, product_slug: 'pottery-pitcher',
            shop_name: 'Rajshahi Clay', primary_image_url: null,
            product_title_snapshot: 'Pottery Pitcher',
            unit_price_snapshot: '450.25', quantity: 2, line_total: '900.50',
          },
          {
            id: 2, product_id: 8, seller_id: 3, product_slug: 'cane-basket',
            shop_name: 'Sylhet Cane', primary_image_url: null,
            product_title_snapshot: 'Cane Basket',
            unit_price_snapshot: '799.50', quantity: 1, line_total: '799.50',
          },
        ]];
      }
      return [[{
        id: 401, recipient_name: VALID_SHIPPING.recipient_name,
        phone: VALID_SHIPPING.phone, district_id: 1,
        district_name: 'Dhaka', division_name: 'Dhaka',
        address_line: VALID_SHIPPING.address_line,
        postal_code: VALID_SHIPPING.postal_code,
      }]];
    });

    try {
      const token = signAuthToken({
        id: 999,
        email: 'buyer@example.com',
        roles: ['REGISTERED_USER'],
      });
      const { csrfToken, csrfCookiePair } = await fetchCsrfPair();

      const res = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; ${csrfCookiePair}`,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ shipping_address: VALID_SHIPPING }),
      });

      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.match(body.data.order_number, /^HB-\d{8}-[A-F0-9]{8}$/);
      assert.equal(body.data.subtotal_amount, 1700);
      assert.equal(body.data.shipping_fee, 0);
      assert.equal(body.data.total_amount, 1700);
      assert.equal(body.data.order_status, 'PENDING');
      assert.equal(body.data.items.length, 2);
      assert.equal(body.data.shipping_address.district_name, 'Dhaka');

      // Server-side snapshots and cart clearing assertions
      assert.deepEqual(insertedOrderParams.slice(1), [999, 1700, 0, 1700]);
      assert.equal(insertedItemParams.length, 2);
      assert.equal(clearedCartId, 10);
      assert.equal(fake.state.committed, true);
      assert.equal(fake.state.released, true);
    } finally {
      mock.restoreAll();
    }
  });
});

describe('Order read endpoints and cross-user isolation', () => {
  it('returns 404 when accessing an order belonging to another user', async () => {
    mock.method(authService, 'getUserAuthState', async () => ({
      account_status: 'ACTIVE',
      roles: ['REGISTERED_USER'],
    }));
    mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE id = \? AND buyer_user_id = \?/i);
      assert.deepEqual(params, [42, 999]);
      return [[]];
    });

    try {
      const token = signAuthToken({
        id: 999,
        email: 'buyer@example.com',
        roles: ['REGISTERED_USER'],
      });
      const res = await fetch(`${baseUrl}/api/orders/42`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.equal(body.success, false);
    } finally {
      mock.restoreAll();
    }
  });
});
