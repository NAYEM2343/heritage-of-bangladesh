process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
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

function makeToken(id, roles, email = `user${id}@example.com`) {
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

describe('Public product storefront visibility and validation', () => {
  it('enforces published product and approved active seller filters in public listing and detail queries', async () => {
    mock.method(pool, 'query', async (sql, params) => {
      if (sql.includes('SELECT COUNT(*) AS total') && sql.includes('FROM products p')) {
        assert.ok(sql.includes('p.is_published = 1'));
        assert.ok(sql.includes('s.is_approved = 1'));
        assert.ok(sql.includes('s.is_active = 1'));
        return [[{ total: 1 }]];
      }
      if (sql.includes('FROM products p') && sql.includes('LIMIT ? OFFSET ?')) {
        assert.ok(sql.includes('p.is_published = 1'));
        assert.ok(sql.includes('s.is_approved = 1'));
        assert.ok(sql.includes('s.is_active = 1'));
        return [
          [
            {
              id: 11,
              seller_id: 2,
              category_id: 1,
              district_id: 1,
              title: 'Dhakai Jamdani',
              slug: 'dhakai-jamdani',
              description: 'Traditional handloom saree',
              price: '4500.00',
              stock_quantity: 5,
              is_published: 1,
              shop_name: 'Sonargaon Looms',
              category_name: 'Textiles & Handloom',
              category_slug: 'textiles-handloom',
              district_name: 'Narayanganj',
              district_slug: 'narayanganj',
              division_id: 1,
              division_name: 'Dhaka',
              division_slug: 'dhaka',
              primary_image_url: null,
            },
          ],
        ];
      }
      if (sql.includes('WHERE p.slug = ? AND p.is_published = 1 AND s.is_approved = 1 AND s.is_active = 1')) {
        assert.equal(params[0], 'secret-unpublished-product');
        return [[]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const listRes = await fetch(`${baseUrl}/api/products?sort=price_asc&in_stock=true`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.pagination.total, 1);

    const hiddenRes = await fetch(`${baseUrl}/api/products/slug/secret-unpublished-product`);
    assert.equal(hiddenRes.status, 404);
  });

  it('rejects invalid storefront filter query parameters with HTTP 400', async () => {
    const badPriceRange = await fetch(`${baseUrl}/api/products?min_price=500&max_price=100`);
    assert.equal(badPriceRange.status, 400);

    const badSort = await fetch(`${baseUrl}/api/products?sort=hottest`);
    assert.equal(badSort.status, 400);

    const badCategory = await fetch(`${baseUrl}/api/products?category_id=abc`);
    assert.equal(badCategory.status, 400);
  });
});

describe('Seller registration and admin verification safeguards', () => {
  it('submits pending seller application without granting SELLER role and rejects duplicates with 409', async () => {
    const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
    const userToken = makeToken(55, ['REGISTERED_USER']);

    let alreadyApplied = false;
    mock.method(pool, 'getConnection', async () => {
      const fake = createFakeConnection(async (sql) => {
        if (sql.includes('FROM districts')) {
          return [[{ id: 1 }]];
        }
        if (sql.includes('FROM sellers s') && sql.includes('FOR UPDATE')) {
          if (alreadyApplied) {
            return [[{ id: 8, is_approved: 0, verification_status: 'PENDING' }]];
          }
          return [[]];
        }
        if (sql.includes('LOWER(shop_name)')) {
          return [[]];
        }
        if (sql.includes('INSERT INTO sellers')) {
          assert.ok(sql.includes('VALUES (?, ?, ?, ?, 0, 1)'));
          alreadyApplied = true;
          return [{ insertId: 8 }];
        }
        if (sql.includes('INSERT INTO seller_verification')) {
          return [{ insertId: 19 }];
        }
        throw new Error(`Unexpected TX SQL: ${sql}`);
      });
      return fake.conn;
    });

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s') && sql.includes('WHERE s.user_id = ?')) {
        return [
          [
            {
              seller_id: 8,
              shop_name: 'Dhamrai Brass Craft',
              origin_district_id: 1,
              description: 'Handcrafted brassware',
              is_approved: 0,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_id: 19,
              business_registration_ref: 'TRAD-2026-009',
              notes: null,
              status: 'PENDING',
              submitted_at: '2026-12-09T10:00:00.000Z',
              reviewed_at: null,
              reviewed_by: null,
              reviewer_name: null,
              has_seller_role: 0,
            },
          ],
        ];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const payload = {
      shop_name: 'Dhamrai Brass Craft',
      origin_district_id: 1,
      business_registration_ref: 'TRAD-2026-009',
      description: 'Handcrafted brassware',
    };

    const createRes = await fetch(`${baseUrl}/api/sellers/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: `${csrfCookiePair}; ${AUTH_COOKIE_NAME}=${userToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.data.status, 'PENDING');
    assert.equal(created.data.is_approved, false);
    assert.equal(created.data.has_seller_role, false);

    const dupRes = await fetch(`${baseUrl}/api/sellers/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: `${csrfCookiePair}; ${AUTH_COOKIE_NAME}=${userToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(dupRes.status, 409);
  });

  it('blocks admin self-review (403) and grants SELLER role only on APPROVED decision', async () => {
    const adminToken = makeToken(1, ['ADMIN']);

    const selfFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM seller_verification sv') && sql.includes('FOR UPDATE')) {
        return [
          [
            {
              id: 21,
              seller_id: 9,
              status: 'PENDING',
              notes: null,
              applicant_user_id: 1,
              is_approved: 0,
            },
          ],
        ];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => selfFake.conn);

    const selfRes = await fetch(`${baseUrl}/api/admin/sellers/applications/21/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    assert.equal(selfRes.status, 403);
    assert.equal(selfFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    const rejectFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM seller_verification sv') && sql.includes('FOR UPDATE')) {
        return [
          [
            {
              id: 22,
              seller_id: 10,
              status: 'PENDING',
              notes: null,
              applicant_user_id: 44,
              is_approved: 0,
            },
          ],
        ];
      }
      if (sql.includes('UPDATE seller_verification')) {
        assert.ok(sql.includes("status = 'REJECTED'"));
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('UPDATE sellers')) {
        assert.ok(sql.includes('is_approved = 0'));
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => rejectFake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM seller_verification sv')) {
        return [
          [
            {
              verification_id: 22,
              seller_id: 10,
              business_registration_ref: 'REF-1',
              notes: 'Incomplete registration',
              status: 'REJECTED',
              submitted_at: '',
              reviewed_at: '',
              reviewed_by: 1,
              applicant_user_id: 44,
              shop_name: 'Rejected Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 0,
              is_active: 1,
              applicant_name: 'Applicant User',
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              reviewer_name: 'Admin User',
            },
          ],
        ];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const rejectRes = await fetch(`${baseUrl}/api/admin/sellers/applications/22/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ decision: 'REJECTED', notes: 'Incomplete registration' }),
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(
      rejectFake.calls.some((c) => c.sql.includes('INSERT IGNORE INTO user_roles')),
      false
    );
    assert.equal(rejectFake.state.committed, true);
  });
});

describe('Seller product management authorization, ownership, and publication workflow', () => {
  it('blocks unapproved or inactive sellers and rejects client-supplied privileged fields', async () => {
    const sellerToken = makeToken(20, ['SELLER']);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s')) {
        return [
          [
            {
              id: 5,
              user_id: 20,
              shop_name: 'Pending Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 0,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_status: 'PENDING',
              business_registration_ref: 'BR-1',
              submitted_at: '',
              reviewed_at: null,
              created_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const blockedCreate = await fetch(`${baseUrl}/api/sellers/me/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({
        title: 'Test Craft',
        description: 'Handmade traditional craft description',
        price: 500,
        stock_quantity: 5,
        category_id: 1,
        district_id: 1,
      }),
    });
    assert.equal(blockedCreate.status, 403);

    mock.restoreAll();
    stubAuthState();
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s')) {
        return [
          [
            {
              id: 5,
              user_id: 20,
              shop_name: 'Approved Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 1,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_status: 'APPROVED',
              business_registration_ref: 'BR-1',
              submitted_at: '',
              reviewed_at: '',
              created_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const tamperCreate = await fetch(`${baseUrl}/api/sellers/me/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({
        title: 'Test Craft',
        description: 'Handmade traditional craft description',
        price: 500,
        stock_quantity: 5,
        category_id: 1,
        district_id: 1,
        is_published: 1,
      }),
    });
    assert.equal(tamperCreate.status, 400);
  });

  it('creates draft products with is_published=0, enforces cross-seller 404, and validates publication', async () => {
    const sellerToken = makeToken(20, ['SELLER']);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s')) {
        return [
          [
            {
              id: 5,
              user_id: 20,
              shop_name: 'Approved Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 1,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_status: 'APPROVED',
              business_registration_ref: 'BR-1',
              submitted_at: '',
              reviewed_at: '',
              created_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      if (sql.includes('WHERE p.id = ? AND p.seller_id = ?')) {
        return [
          [
            {
              id: 77,
              seller_id: 5,
              category_id: 1,
              district_id: 1,
              title: 'Nakshi Kantha Quilt',
              slug: 'nakshi-kantha-quilt',
              description: 'Stitched by rural artisans in Jamalpur.',
              price: '3200.00',
              stock_quantity: 4,
              is_published: 0,
              created_at: '',
              updated_at: '',
              category_name: 'Nakshi Kantha & Embroidery',
              category_slug: 'nakshi-kantha-embroidery',
              district_name: 'Jamalpur',
              division_name: 'Mymensingh',
            },
          ],
        ];
      }
      if (sql.includes('FROM product_images')) {
        return [[]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });

    const createFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM product_categories')) return [[{ id: 1 }]];
      if (sql.includes('FROM districts')) return [[{ id: 1 }]];
      if (sql.includes('SELECT id FROM products WHERE slug = ?')) return [[]];
      if (sql.includes('INSERT INTO products')) {
        assert.ok(sql.includes('VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)'));
        return [{ insertId: 77 }];
      }
      throw new Error(`Unexpected create TX SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => createFake.conn);

    const createRes = await fetch(`${baseUrl}/api/sellers/me/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sellerToken}`,
      },
      body: JSON.stringify({
        title: 'Nakshi Kantha Quilt',
        description: 'Stitched by rural artisans in Jamalpur.',
        price: 3200,
        stock_quantity: 4,
        category_id: 1,
        district_id: 1,
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(createdBody.data.is_published, 0);

    const otherSellerFake = createFakeConnection(async (sql) => {
      if (
        sql.includes('WHERE p.id = ? AND p.seller_id = ?') &&
        sql.includes('FOR UPDATE')
      ) {
        return [[]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mock.restoreAll();
    stubAuthState();
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s')) {
        return [
          [
            {
              id: 5,
              user_id: 20,
              shop_name: 'Approved Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 1,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_status: 'APPROVED',
              business_registration_ref: 'BR-1',
              submitted_at: '',
              reviewed_at: '',
              created_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => otherSellerFake.conn);

    const foreignPublishRes = await fetch(`${baseUrl}/api/sellers/me/products/999/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(foreignPublishRes.status, 404);
    assert.equal(otherSellerFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    let publishedFlag = 0;
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM sellers s')) {
        return [
          [
            {
              id: 5,
              user_id: 20,
              shop_name: 'Approved Shop',
              origin_district_id: 1,
              description: null,
              is_approved: 1,
              is_active: 1,
              origin_district_name: 'Dhaka',
              origin_division_name: 'Dhaka',
              verification_status: 'APPROVED',
              business_registration_ref: 'BR-1',
              submitted_at: '',
              reviewed_at: '',
              created_at: '',
              updated_at: '',
            },
          ],
        ];
      }
      if (sql.includes('WHERE p.id = ? AND p.seller_id = ?')) {
        return [
          [
            {
              id: 77,
              seller_id: 5,
              category_id: 1,
              district_id: 1,
              title: 'Nakshi Kantha Quilt',
              slug: 'nakshi-kantha-quilt',
              description: 'Stitched by rural artisans in Jamalpur.',
              price: '3200.00',
              stock_quantity: 4,
              is_published: publishedFlag,
              created_at: '',
              updated_at: '',
              category_name: 'Nakshi Kantha & Embroidery',
              category_slug: 'nakshi-kantha-embroidery',
              district_name: 'Jamalpur',
              division_name: 'Mymensingh',
            },
          ],
        ];
      }
      if (sql.includes('FROM product_images')) {
        return [[]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    });
    const publishFake = createFakeConnection(async (sql, params) => {
      if (
        sql.includes('WHERE p.id = ? AND p.seller_id = ?') &&
        sql.includes('FOR UPDATE')
      ) {
        return [
          [
            {
              id: 77,
              title: 'Nakshi Kantha Quilt',
              slug: 'nakshi-kantha-quilt',
              description: 'Stitched by rural artisans in Jamalpur.',
              price: '3200.00',
              stock_quantity: 4,
              category_id: 1,
              district_id: 1,
              is_published: publishedFlag,
              is_approved: 1,
              is_active: 1,
            },
          ],
        ];
      }
      if (sql.includes('UPDATE products') && sql.includes('SET is_published = ?')) {
        publishedFlag = params[0];
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected publish TX SQL: ${sql}`);
    });
    mock.method(pool, 'getConnection', async () => publishFake.conn);

    const publishRes = await fetch(`${baseUrl}/api/sellers/me/products/77/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    assert.equal(publishRes.status, 200);
    const publishBody = await publishRes.json();
    assert.equal(publishBody.data.is_published, 1);
    assert.equal(publishFake.state.committed, true);
  });
});
