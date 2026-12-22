process.env.NODE_ENV = 'test';

const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
const cartService = require('../src/modules/marketplace/cart.service');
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

describe('Cart API authentication and CSRF boundaries', () => {
  it('returns 401 for unauthenticated cart requests', async () => {
    const routes = [
      { method: 'GET', path: '/api/cart' },
      { method: 'POST', path: '/api/cart/items', body: { product_id: 1, quantity: 1 } },
      { method: 'PATCH', path: '/api/cart/items/1', body: { quantity: 2 } },
      { method: 'DELETE', path: '/api/cart/items/1' },
      { method: 'DELETE', path: '/api/cart' },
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

  it('rejects cookie-authenticated cart mutations without a valid CSRF token', async () => {
    const token = signAuthToken({
      id: 999,
      email: 'buyer@example.com',
      roles: ['REGISTERED_USER'],
    });
    const authCookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`;

    const mutations = [
      { method: 'POST', path: '/api/cart/items', body: { product_id: 1, quantity: 1 } },
      { method: 'PATCH', path: '/api/cart/items/1', body: { quantity: 2 } },
      { method: 'DELETE', path: '/api/cart/items/1' },
      { method: 'DELETE', path: '/api/cart' },
    ];

    for (const m of mutations) {
      const res = await fetch(`${baseUrl}${m.path}`, {
        method: m.method,
        headers: {
          Cookie: authCookie,
          ...(m.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: m.body ? JSON.stringify(m.body) : undefined,
      });
      assert.equal(res.status, 403, `Expected 403 CSRF rejection for ${m.method} ${m.path}`);
    }
  });
});

describe('Cart API input and tamper validation', () => {
  it('rejects client-supplied user_id, price, or seller_id and invalid quantities/ids', async () => {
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
      const badPayloads = [
        { product_id: 1, quantity: 1, user_id: 1 },
        { product_id: 1, quantity: 1, price: 0.01 },
        { product_id: 1, quantity: 1, seller_id: 5 },
        { product_id: 0, quantity: 1 },
        { product_id: 'abc', quantity: 1 },
        { product_id: 1, quantity: 0 },
        { product_id: 1, quantity: -2 },
        { product_id: 1, quantity: 1001 },
        { product_id: 1, quantity: 1.5 },
      ];

      for (const payload of badPayloads) {
        const res = await fetch(`${baseUrl}/api/cart/items`, {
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

      const badUpdate = await fetch(`${baseUrl}/api/cart/items/not-an-id`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ quantity: 2 }),
      });
      assert.equal(badUpdate.status, 400);

      const zeroQtyUpdate = await fetch(`${baseUrl}/api/cart/items/1`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ quantity: 0 }),
      });
      assert.equal(zeroQtyUpdate.status, 400);
    } finally {
      stateStub.mock.restore();
    }
  });
});

describe('Cart service transactional business rules and ownership', () => {
  it('returns an empty cart without creating a shopping_carts row', async () => {
    const queries = [];
    mock.method(pool, 'query', async (sql, params) => {
      queries.push({ sql, params });
      return [[]];
    });

    try {
      const cart = await cartService.getCart(999);
      assert.equal(cart.cart_id, null);
      assert.deepEqual(cart.items, []);
      assert.equal(cart.subtotal_amount, 0);
      assert.equal(queries.length, 1);
      assert.doesNotMatch(queries[0].sql, /\bINSERT\b/i);
    } finally {
      mock.restoreAll();
    }
  });

  it('rejects unpublished products, self-purchase, and insufficient cumulative stock with rollback', async () => {
    // 1. Unpublished product -> 400
    {
      const fake = createFakeConnection(async () => [
        [
          {
            id: 10,
            title: 'Draft Saree',
            price: '1200.00',
            stock_quantity: 5,
            is_published: 0,
            seller_id: 2,
            seller_user_id: 50,
            seller_is_approved: 1,
            seller_is_active: 1,
          },
        ],
      ]);
      mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => cartService.addItem(999, { product_id: 10, quantity: 1 }),
          (err) => err.statusCode === 400
        );
        assert.equal(fake.state.rolledBack, true);
        assert.equal(fake.state.committed, false);
        assert.equal(fake.state.released, true);
      } finally {
        mock.restoreAll();
      }
    }

    // 2. Buyer owns product -> 403
    {
      const fake = createFakeConnection(async () => [
        [
          {
            id: 11,
            title: 'Own Craft',
            price: '500.00',
            stock_quantity: 5,
            is_published: 1,
            seller_id: 2,
            seller_user_id: 999,
            seller_is_approved: 1,
            seller_is_active: 1,
          },
        ],
      ]);
      mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => cartService.addItem(999, { product_id: 11, quantity: 1 }),
          (err) => err.statusCode === 403
        );
        assert.equal(fake.state.rolledBack, true);
        assert.equal(fake.state.released, true);
      } finally {
        mock.restoreAll();
      }
    }

    // 3. Cumulative quantity exceeds stock (existing 3 + add 3 > stock 4) -> 409
    {
      const fake = createFakeConnection(async (sql) => {
        if (sql.includes('FROM products p')) {
          return [
            [
              {
                id: 12,
                title: 'Pottery Bowl',
                price: '350.00',
                stock_quantity: 4,
                is_published: 1,
                seller_id: 2,
                seller_user_id: 50,
                seller_is_approved: 1,
                seller_is_active: 1,
              },
            ],
          ];
        }
        if (sql.includes('INSERT IGNORE INTO shopping_carts')) return [{ affectedRows: 0 }];
        if (sql.includes('FROM shopping_carts')) return [[{ id: 77 }]];
        if (sql.includes('FROM cart_items')) return [[{ id: 88, quantity: 3 }]];
        return [[]];
      });
      mock.method(pool, 'getConnection', async () => fake.conn);
      try {
        await assert.rejects(
          () => cartService.addItem(999, { product_id: 12, quantity: 3 }),
          (err) => err.statusCode === 409
        );
        assert.equal(fake.state.rolledBack, true);
        assert.equal(fake.state.committed, false);
        assert.equal(fake.state.released, true);
      } finally {
        mock.restoreAll();
      }
    }
  });

  it('commits valid cart addition and computes line_total and subtotal_amount from DB price', async () => {
    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM products p')) {
        return [
          [
            {
              id: 15,
              title: 'Nakshi Kantha Quilt',
              price: '2400.50',
              stock_quantity: 5,
              is_published: 1,
              seller_id: 3,
              seller_user_id: 60,
              seller_is_approved: 1,
              seller_is_active: 1,
            },
          ],
        ];
      }
      if (sql.includes('INSERT IGNORE INTO shopping_carts')) return [{ affectedRows: 1 }];
      if (sql.includes('FROM shopping_carts')) return [[{ id: 101 }]];
      if (sql.includes('FROM cart_items')) return [[]];
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM shopping_carts')) {
        return [[{ id: 101, updated_at: '2026-12-09T14:00:00.000Z' }]];
      }
      return [
        [
          {
            id: 201,
            product_id: 15,
            quantity: 2,
            added_at: '2026-12-09T14:00:00.000Z',
            title: 'Nakshi Kantha Quilt',
            slug: 'nakshi-kantha-quilt',
            unit_price: '2400.50',
            stock_quantity: 5,
            is_published: 1,
            shop_name: 'Jamalpur Stitch',
            seller_is_approved: 1,
            seller_is_active: 1,
            category_name: 'Nakshi Kantha & Embroidery',
            district_name: 'Jamalpur',
            primary_image_url: '/uploads/products/sample.jpg',
          },
        ],
      ];
    });

    try {
      const cart = await cartService.addItem(999, { product_id: 15, quantity: 2 });
      assert.equal(fake.state.committed, true);
      assert.equal(fake.state.released, true);
      assert.equal(cart.cart_id, 101);
      assert.equal(cart.item_count, 1);
      assert.equal(cart.total_quantity, 2);
      assert.equal(cart.items[0].unit_price, 2400.5);
      assert.equal(cart.items[0].line_total, 4801);
      assert.equal(cart.subtotal_amount, 4801);
      assert.equal(cart.items[0].is_available, true);
    } finally {
      mock.restoreAll();
    }
  });

  it('returns 404 without leaking existence when updating or removing another user cart item', async () => {
    const fakeUpdate = createFakeConnection(async () => [[]]);
    mock.method(pool, 'getConnection', async () => fakeUpdate.conn);
    try {
      await assert.rejects(
        () => cartService.updateItemQuantity(999, 555, 2),
        (err) => err.statusCode === 404
      );
      assert.equal(fakeUpdate.state.rolledBack, true);
    } finally {
      mock.restoreAll();
    }

    const fakeRemove = createFakeConnection(async () => [[]]);
    mock.method(pool, 'getConnection', async () => fakeRemove.conn);
    try {
      await assert.rejects(
        () => cartService.removeItem(999, 555),
        (err) => err.statusCode === 404
      );
      assert.equal(fakeRemove.state.rolledBack, true);
    } finally {
      mock.restoreAll();
    }
  });
});

describe('Existing marketplace product & seller endpoints remain intact', () => {
  it('serves /api/products and /api/products/categories and keeps /api/sellers/me/products protected', async () => {
    const catsRes = await fetch(`${baseUrl}/api/products/categories`);
    assert.equal(catsRes.status, 200);
    const catsJson = await catsRes.json();
    assert.equal(catsJson.success, true);

    const prodsRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(prodsRes.status, 200);
    const prodsJson = await prodsRes.json();
    assert.equal(prodsJson.success, true);

    const sellerRes = await fetch(`${baseUrl}/api/sellers/me/products`);
    assert.equal(sellerRes.status, 401);
  });
});
