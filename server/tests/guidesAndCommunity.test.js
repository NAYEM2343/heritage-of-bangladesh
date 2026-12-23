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

beforeEach(() => {
  mock.restoreAll();
  authRolesByUserId.clear();
  stubAuthState();
});

describe('Guides Directory, Application & Verification', () => {
  it('lists verified active guides publicly with expertise and returns 404 for unknown guide', async () => {
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('SELECT COUNT(*) AS total') && sql.includes('FROM guides g')) {
        return [[{ total: 1 }]];
      }
      if (sql.includes('FROM guides g') && sql.includes('u.full_name AS guide_name')) {
        if (sql.includes('WHERE g.id = ?')) {
          return [[]];
        }
        return [
          [
            {
              id: 7,
              primary_district_id: 12,
              guide_name: 'Rafiqul Islam',
              avatar_url: null,
              bio: 'Specialist in Bengal Sultanate mosques and terracotta heritage.',
              languages: 'Bangla, English',
              experience_years: 6,
              daily_rate: '3200.00',
              is_verified: 1,
              district_name: 'Bagerhat',
              division_id: 4,
              division_name: 'Khulna',
            },
          ],
        ];
      }
      if (sql.includes('FROM guide_expertise')) {
        return [
          [
            {
              id: 21,
              guide_id: 7,
              district_id: 12,
              specialty: 'Mosque City Architecture',
              district_name: 'Bagerhat',
            },
          ],
        ];
      }
      return [[]];
    });

    const listRes = await fetch(`${baseUrl}/api/guides?division_id=4&sort=rate_asc`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.success, true);
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.data[0].guide_name, 'Rafiqul Islam');
    assert.equal(Boolean(listBody.data[0].is_verified), true);
    assert.equal(listBody.data[0].expertise.length, 1);

    const detailRes = await fetch(`${baseUrl}/api/guides/9999`);
    assert.equal(detailRes.status, 404);
  });

  it('requires authentication and valid input for POST /api/guides/apply, and rejects duplicate applications with 409', async () => {
    const csrf = await fetchCsrfPair();
    const token = makeAuthToken(15, ['REGISTERED_USER']);

    const unauthRes = await fetch(`${baseUrl}/api/guides/apply`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: csrf.csrfCookiePair,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({}),
    });
    assert.equal(unauthRes.status, 401);

    const badRes = await fetch(`${baseUrl}/api/guides/apply`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${token}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        primary_district_id: 1,
        bio: 'Too short',
        languages: 'Bangla',
        experience_years: 2,
        daily_rate: 1500,
        document_reference: 'REG-1',
      }),
    });
    assert.equal(badRes.status, 400);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('SELECT id FROM districts WHERE id IN')) {
        return [[{ id: 1 }]];
      }
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.user_id = ?')) {
        return [[{ id: 44, is_verified: 0, verification_status: 'PENDING' }]];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    const dupRes = await fetch(`${baseUrl}/api/guides/apply`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${token}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        primary_district_id: 1,
        bio: 'Experienced heritage tour leader across Somapura and Kantajew sites.',
        languages: 'Bangla, English',
        experience_years: 4,
        daily_rate: 2500,
        document_reference: 'BTB-GUIDE-882',
      }),
    });
    assert.equal(dupRes.status, 409);
    assert.equal(fake.state.rolledBack, true);
    assert.equal(fake.state.released, true);
  });

  it('creates pending guide application without granting GUIDE role before review', async () => {
    const csrf = await fetchCsrfPair();
    const token = makeAuthToken(16, ['REGISTERED_USER']);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('SELECT id FROM districts WHERE id IN')) {
        return [[{ id: 5 }]];
      }
      if (sql.includes('SELECT id FROM guides WHERE user_id = ? FOR UPDATE')) {
        return [[]];
      }
      if (sql.includes('INSERT INTO guides')) {
        return [{ insertId: 77 }];
      }
      if (sql.includes('INSERT INTO guide_verification')) {
        return [{ insertId: 91 }];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.user_id = ?')) {
        return [
          [
            {
              guide_id: 77,
              primary_district_id: 5,
              bio: 'Focused on Gaur and Mahasthangarh archaeological complexes.',
              languages: 'Bangla, English',
              experience_years: 5,
              daily_rate: '2800.00',
              is_verified: 0,
              is_active: 0,
              district_name: 'Bogura',
              division_id: 5,
              division_name: 'Rajshahi',
              verification_id: 91,
              document_reference: 'NTB-2026-091',
              notes: null,
              status: 'PENDING',
              submitted_at: '2026-12-09T10:00:00Z',
              reviewed_at: null,
              reviewed_by: null,
              reviewer_name: null,
              has_guide_role: 0,
            },
          ],
        ];
      }
      return [[]];
    });

    const res = await fetch(`${baseUrl}/api/guides/apply`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${token}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        primary_district_id: 5,
        bio: 'Focused on Gaur and Mahasthangarh archaeological complexes.',
        languages: 'Bangla, English',
        experience_years: 5,
        daily_rate: 2800,
        document_reference: 'NTB-2026-091',
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.status, 'PENDING');
    assert.equal(body.data.is_verified, false);
    assert.equal(body.data.has_guide_role, false);
    assert.equal(fake.state.committed, true);
    assert.equal(
      fake.calls.some((c) => c.sql.includes('user_roles')),
      false
    );
  });

  it('enforces ADMIN role, blocks self-review (403), and grants GUIDE role transactionally on approval', async () => {
    const csrf = await fetchCsrfPair();
    const userToken = makeAuthToken(22, ['REGISTERED_USER']);
    const adminToken = makeAuthToken(1, ['ADMIN']);

    const nonAdminRes = await fetch(`${baseUrl}/api/admin/guides/applications/91/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${userToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    assert.equal(nonAdminRes.status, 403);

    const selfFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM guide_verification gv') && sql.includes('FOR UPDATE')) {
        return [
          [
            {
              id: 91,
              guide_id: 77,
              status: 'PENDING',
              notes: null,
              applicant_user_id: 1,
              is_verified: 0,
            },
          ],
        ];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => selfFake.conn);

    const selfReviewRes = await fetch(
      `${baseUrl}/api/admin/guides/applications/91/review`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_COOKIE_NAME}=${adminToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
        body: JSON.stringify({ decision: 'APPROVED' }),
      }
    );
    assert.equal(selfReviewRes.status, 403);
    assert.equal(selfFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    const approveFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM guide_verification gv') && sql.includes('FOR UPDATE')) {
        return [
          [
            {
              id: 91,
              guide_id: 77,
              status: 'PENDING',
              notes: null,
              applicant_user_id: 16,
              is_verified: 0,
            },
          ],
        ];
      }
      if (sql.includes('SELECT id FROM roles WHERE role_code = ?')) {
        return [[{ id: 2 }]];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => approveFake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('WHERE gv.id = ?')) {
        return [
          [
            {
              verification_id: 91,
              guide_id: 77,
              document_reference: 'NTB-2026-091',
              notes: 'Verified against registry',
              status: 'APPROVED',
              submitted_at: '2026-12-09T10:00:00Z',
              reviewed_at: '2026-12-09T11:00:00Z',
              reviewed_by: 1,
              applicant_user_id: 16,
              primary_district_id: 5,
              bio: 'Focused on Gaur and Mahasthangarh archaeological complexes.',
              languages: 'Bangla, English',
              experience_years: 5,
              daily_rate: '2800.00',
              is_verified: 1,
              is_active: 1,
              applicant_name: 'Nadia Rahman',
              district_name: 'Bogura',
              division_id: 5,
              division_name: 'Rajshahi',
              reviewer_name: 'Archive Admin',
            },
          ],
        ];
      }
      return [[]];
    });

    const approveRes = await fetch(
      `${baseUrl}/api/admin/guides/applications/91/review`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_COOKIE_NAME}=${adminToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
        body: JSON.stringify({
          decision: 'APPROVED',
          notes: 'Verified against registry',
        }),
      }
    );
    assert.equal(approveRes.status, 200);
    const approveBody = await approveRes.json();
    assert.equal(approveBody.data.status, 'APPROVED');
    assert.equal(approveBody.data.is_verified, true);
    assert.equal(approveFake.state.committed, true);
    assert.equal(
      approveFake.calls.some((c) => c.sql.includes('INSERT IGNORE INTO user_roles')),
      true
    );
  });

  it('requires verified GUIDE ownership to update guide profile', async () => {
    const csrf = await fetchCsrfPair();
    const regularToken = makeAuthToken(19, ['REGISTERED_USER']);
    const guideToken = makeAuthToken(16, ['REGISTERED_USER', 'GUIDE']);

    const forbiddenRes = await fetch(`${baseUrl}/api/guides/me/profile`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${regularToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ bio: 'Updated heritage guiding background bio here.' }),
    });
    assert.equal(forbiddenRes.status, 403);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('SELECT id, user_id, is_verified FROM guides')) {
        return [[{ id: 77, user_id: 16, is_verified: 1 }]];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('SELECT id, user_id, is_verified, is_active FROM guides')) {
        return [[{ id: 77, user_id: 16, is_verified: 1, is_active: 1 }]];
      }
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.user_id = ?')) {
        return [
          [
            {
              guide_id: 77,
              primary_district_id: 5,
              bio: 'Updated heritage guiding background with regional archives.',
              languages: 'Bangla, English',
              experience_years: 6,
              daily_rate: '3000.00',
              is_verified: 1,
              is_active: 1,
              district_name: 'Bogura',
              division_id: 5,
              division_name: 'Rajshahi',
              verification_id: 91,
              document_reference: 'NTB-2026-091',
              notes: null,
              status: 'APPROVED',
              submitted_at: '2026-12-09T10:00:00Z',
              reviewed_at: '2026-12-09T11:00:00Z',
              reviewed_by: 1,
              reviewer_name: 'Archive Admin',
              has_guide_role: 1,
            },
          ],
        ];
      }
      return [[]];
    });

    const okRes = await fetch(`${baseUrl}/api/guides/me/profile`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${guideToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        bio: 'Updated heritage guiding background with regional archives.',
        experience_years: 6,
        daily_rate: 3000,
      }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.data.experience_years, 6);
    assert.equal(fake.state.committed, true);
  });

  it('rejects unauthenticated booking requests with 401 and protects guest contact info', async () => {
    const csrf = await fetchCsrfPair();
    const unauthRes = await fetch(`${baseUrl}/api/guides/7/bookings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: csrf.csrfCookiePair,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        district_id: 1,
        tour_start_date: '2027-01-10',
        tour_end_date: '2027-01-12',
        guests_count: 2,
      }),
    });
    assert.equal(unauthRes.status, 401);

    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.id = ?')) {
        return [[{
          id: 7,
          primary_district_id: 12,
          guide_name: 'Nusrat Jahan Kabir',
          avatar_url: null,
          bio: 'Regional specialist.',
          languages: 'Bangla, English',
          experience_years: 8,
          daily_rate: '5200.00',
          is_verified: 1,
          district_name: 'Bagerhat',
          division_id: 4,
          division_name: 'Khulna',
        }]];
      }
      return [[]];
    });
    const guestRes = await fetch(`${baseUrl}/api/guides/7`);
    assert.equal(guestRes.status, 200);
    const guestBody = await guestRes.json();
    assert.equal(guestBody.data.contact, null);
    assert.equal(guestBody.data.contact_requires_auth, true);
  });

  it('blocks self-booking with 400 and computes total_amount server-side on valid booking (201)', async () => {
    const csrf = await fetchCsrfPair();
    const guideOwnerToken = makeAuthToken(55, ['REGISTERED_USER', 'GUIDE']);
    const travelerToken = makeAuthToken(88, ['REGISTERED_USER']);

    const selfFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.id = ?')) {
        return [[{ id: 10, user_id: 55, daily_rate: '4000.00', is_verified: 1, is_active: 1, guide_name: 'Farhana Yasmin Rahman' }]];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => selfFake.conn);

    const selfRes = await fetch(`${baseUrl}/api/guides/10/bookings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${guideOwnerToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        district_id: 5,
        tour_start_date: '2027-02-10',
        tour_end_date: '2027-02-11',
        guests_count: 2,
      }),
    });
    assert.equal(selfRes.status, 400);
    assert.equal(selfFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    const okFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.id = ?')) {
        return [[{ id: 10, user_id: 55, daily_rate: '4000.00', is_verified: 1, is_active: 1, guide_name: 'Farhana Yasmin Rahman' }]];
      }
      if (sql.includes('SELECT id, name FROM districts WHERE id = ?')) {
        return [[{ id: 5, name: 'Bogura' }]];
      }
      if (sql.includes('INSERT INTO guide_bookings')) {
        return [{ insertId: 101 }];
      }
      if (sql.includes('FROM guide_bookings gb') && sql.includes('WHERE gb.id = ?')) {
        return [[{
          id: 101,
          traveler_user_id: 88,
          guide_id: 10,
          district_id: 5,
          tour_start_date: '2027-02-10',
          tour_end_date: '2027-02-12',
          guests_count: 2,
          total_amount: '12000.00',
          status: 'PENDING',
          special_requests: 'Morning start preferred.',
          guide_name: 'Farhana Yasmin Rahman',
          district_name: 'Bogura',
        }]];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => okFake.conn);

    const okRes = await fetch(`${baseUrl}/api/guides/10/bookings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${travelerToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        district_id: 5,
        tour_start_date: '2027-02-10',
        tour_end_date: '2027-02-12',
        guests_count: 2,
        total_amount: 1,
        status: 'CONFIRMED',
        special_requests: 'Morning start preferred.',
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.data.status, 'PENDING');
    assert.equal(okBody.data.total_amount, 12000);
    assert.equal(okFake.state.committed, true);
  });

  it('allows guide to confirm or decline inquiry and traveler to cancel pending request', async () => {
    const csrf = await fetchCsrfPair();
    const guideToken = makeAuthToken(55, ['REGISTERED_USER', 'GUIDE']);
    const travelerToken = makeAuthToken(88, ['REGISTERED_USER']);

    const guideFake = createFakeConnection(async (sql) => {
      if (sql.includes('SELECT id FROM guides WHERE user_id = ?')) {
        return [[{ id: 10 }]];
      }
      if (sql.includes('FROM guide_bookings gb') && sql.includes('FOR UPDATE')) {
        return [[{ id: 101, status: 'PENDING', guide_user_id: 55 }]];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => guideFake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.user_id = ?')) {
        return [[{ guide_id: 10, user_id: 55, is_verified: 1, is_active: 1, status: 'APPROVED' }]];
      }
      return [[]];
    });

    const confirmRes = await fetch(`${baseUrl}/api/guides/me/inquiries/101/status`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${guideToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ status: 'CONFIRMED' }),
    });
    assert.equal(confirmRes.status, 200);
    const confirmBody = await confirmRes.json();
    assert.equal(confirmBody.data.status, 'CONFIRMED');

    mock.restoreAll();
    stubAuthState();
    const cancelFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM guide_bookings') && sql.includes('FOR UPDATE')) {
        return [[{ id: 102, traveler_user_id: 88, status: 'PENDING' }]];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => cancelFake.conn);

    const cancelRes = await fetch(`${baseUrl}/api/guides/me/bookings/102/cancel`, {
      method: 'PATCH',
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=${travelerToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
    });
    assert.equal(cancelRes.status, 200);
    const cancelBody = await cancelRes.json();
    assert.equal(cancelBody.data.status, 'CANCELLED');
  });
});

describe('Community Discussions, Comments, Reporting & Moderation', () => {
  it('returns safe public author profile without private fields', async () => {
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM users u') && sql.includes("u.account_status = 'ACTIVE'")) {
        return [
          [
            {
              id: 18,
              full_name: 'Tahmid Hasan',
              created_at: '2026-01-15T08:00:00Z',
              bio: 'Architectural history enthusiast',
              avatar_url: null,
              home_district_name: 'Dhaka',
              home_division_name: 'Dhaka',
              verified_guide_id: 7,
              approved_posts_count: 3,
            },
          ],
        ];
      }
      return [[]];
    });

    const res = await fetch(`${baseUrl}/api/community/authors/18`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.full_name, 'Tahmid Hasan');
    assert.equal(body.data.verified_guide_id, 7);
    assert.equal('email' in body.data, false);
    assert.equal('phone' in body.data, false);
    assert.equal('password_hash' in body.data, false);
    assert.equal('date_of_birth' in body.data, false);
  });

  it('enforces comment edit/delete ownership (403 for non-owner, 200 for owner)', async () => {
    const csrf = await fetchCsrfPair();
    const otherToken = makeAuthToken(99, ['REGISTERED_USER']);
    const ownerToken = makeAuthToken(18, ['REGISTERED_USER']);

    mock.method(pool, 'query', async (sql, params) => {
      if (sql.includes('moderation_status =')) {
        return [[{ id: 10 }]];
      }
      if (sql.includes('SELECT id, user_id FROM post_comments')) {
        return [[{ id: 55, post_id: 10, user_id: 18 }]];
      }
      if (sql.includes('UPDATE post_comments SET comment_text = ?')) {
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM post_comments pc') && sql.includes('WHERE pc.id = ?')) {
        return [
          [
            {
              id: params[0],
              post_id: 10,
              user_id: 18,
              comment_text: 'Edited factual route note.',
              created_at: '2026-12-09T12:00:00Z',
              author_name: 'Tahmid Hasan',
              author_avatar: null,
            },
          ],
        ];
      }
      return [[]];
    });

    const deniedRes = await fetch(
      `${baseUrl}/api/community/posts/10/comments/55`,
      {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_COOKIE_NAME}=${otherToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
        body: JSON.stringify({ comment_text: 'Attempted unauthorized edit' }),
      }
    );
    assert.equal(deniedRes.status, 403);

    const okRes = await fetch(`${baseUrl}/api/community/posts/10/comments/55`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${ownerToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ comment_text: 'Edited factual route note.' }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.data.comment_text, 'Edited factual route note.');
  });

  it('prevents self-reporting (400), blocks duplicate OPEN reports (409), and creates OPEN report (201)', async () => {
    const csrf = await fetchCsrfPair();
    const authorToken = makeAuthToken(18, ['REGISTERED_USER']);
    const reporterToken = makeAuthToken(24, ['REGISTERED_USER']);

    const selfFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM community_posts WHERE id = ?')) {
        return [[{ id: 10, user_id: 18 }]];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => selfFake.conn);

    const selfRes = await fetch(`${baseUrl}/api/community/reports`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${authorToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        target_type: 'POST',
        target_id: 10,
        reason: 'Testing self report',
      }),
    });
    assert.equal(selfRes.status, 400);

    mock.restoreAll();
    stubAuthState();
    const dupFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM community_posts WHERE id = ?')) {
        return [[{ id: 10, user_id: 18 }]];
      }
      if (sql.includes('FROM reports') && sql.includes('FOR UPDATE')) {
        return [[{ id: 501 }]];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => dupFake.conn);

    const dupRes = await fetch(`${baseUrl}/api/community/reports`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${reporterToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        target_type: 'POST',
        target_id: 10,
        reason: 'Contains spam links',
      }),
    });
    assert.equal(dupRes.status, 409);

    mock.restoreAll();
    stubAuthState();
    const createFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM community_posts WHERE id = ?')) {
        return [[{ id: 10, user_id: 18 }]];
      }
      if (sql.includes('FROM reports') && sql.includes('FOR UPDATE')) {
        return [[]];
      }
      if (sql.includes('INSERT INTO reports')) {
        return [{ insertId: 502 }];
      }
      if (sql.includes('FROM reports') && sql.includes('WHERE id = ?')) {
        return [
          [
            {
              id: 502,
              target_type: 'POST',
              target_id: 10,
              reason: 'Contains off-topic spam links',
              status: 'OPEN',
              created_at: '2026-12-09T12:15:00Z',
            },
          ],
        ];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => createFake.conn);

    const createRes = await fetch(`${baseUrl}/api/community/reports`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${reporterToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({
        target_type: 'POST',
        target_id: 10,
        reason: 'Contains off-topic spam links',
      }),
    });
    assert.equal(createRes.status, 201);
    const createBody = await createRes.json();
    assert.equal(createBody.data.status, 'OPEN');
    assert.equal(createFake.state.committed, true);
  });

  it('blocks self-moderation on own report (403) and removes reported post inside transaction when remove_target is true', async () => {
    const csrf = await fetchCsrfPair();
    const adminToken = makeAuthToken(1, ['ADMIN']);

    const selfModFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM reports WHERE id = ? FOR UPDATE')) {
        return [
          [
            {
              id: 502,
              reporter_user_id: 1,
              target_type: 'POST',
              target_id: 10,
              status: 'OPEN',
            },
          ],
        ];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => selfModFake.conn);

    const selfModRes = await fetch(
      `${baseUrl}/api/admin/community/reports/502/review`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_COOKIE_NAME}=${adminToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
        body: JSON.stringify({ decision: 'RESOLVED', remove_target: true }),
      }
    );
    assert.equal(selfModRes.status, 403);
    assert.equal(selfModFake.state.rolledBack, true);

    mock.restoreAll();
    stubAuthState();
    const modFake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM reports WHERE id = ? FOR UPDATE')) {
        return [
          [
            {
              id: 502,
              reporter_user_id: 24,
              target_type: 'POST',
              target_id: 10,
              status: 'OPEN',
            },
          ],
        ];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => modFake.conn);
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('SELECT COUNT(*) AS total FROM reports')) {
        return [[{ total: 1 }]];
      }
      if (sql.includes('FROM reports r')) {
        return [
          [
            {
              id: 502,
              reporter_user_id: 24,
              reporter_name: 'Member Reporter',
              target_type: 'POST',
              target_id: 10,
              reason: 'Contains off-topic spam links',
              status: 'RESOLVED',
              reviewed_by: 1,
              reviewer_name: 'Archive Admin',
              created_at: '2026-12-09T12:15:00Z',
              reviewed_at: '2026-12-09T12:25:00Z',
              post_title: 'Spam thread',
              post_moderation_status: 'REJECTED',
              comment_post_id: null,
              comment_excerpt: null,
            },
          ],
        ];
      }
      return [[]];
    });

    const modRes = await fetch(
      `${baseUrl}/api/admin/community/reports/502/review`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_COOKIE_NAME}=${adminToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
        body: JSON.stringify({ decision: 'RESOLVED', remove_target: true }),
      }
    );
    assert.equal(modRes.status, 200);
    const modBody = await modRes.json();
    assert.equal(modBody.data.status, 'RESOLVED');
    assert.equal(modBody.data.post_moderation_status, 'REJECTED');
    assert.equal(modFake.state.committed, true);
    assert.equal(
      modFake.calls.some((c) =>
        c.sql.includes("UPDATE community_posts\n           SET moderation_status = 'REJECTED'") ||
        c.sql.includes("moderation_status = 'REJECTED'")
      ),
      true
    );
  });

  it('allows verified guides to manage and reactivate an inactive profile without 403 lockout', async () => {
    const csrf = await fetchCsrfPair();
    const guideToken = makeAuthToken(16, ['REGISTERED_USER', 'GUIDE']);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('SELECT id, user_id, is_verified FROM guides')) {
        return [[{ id: 77, user_id: 16, is_verified: 1 }]];
      }
      return [{ affectedRows: 1 }];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    let activeFlag = 0;
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('FROM guides g') && sql.includes('WHERE g.user_id = ?')) {
        return [
          [
            {
              guide_id: 77,
              primary_district_id: 5,
              bio: 'Focused on Gaur and Mahasthangarh archaeological complexes.',
              languages: 'Bangla, English',
              experience_years: 5,
              daily_rate: '2800.00',
              is_verified: 1,
              is_active: activeFlag,
              district_name: 'Bogura',
              division_id: 5,
              division_name: 'Rajshahi',
              verification_id: 91,
              document_reference: 'NTB-2026-091',
              notes: null,
              status: 'APPROVED',
              submitted_at: '2026-12-09T10:00:00Z',
              reviewed_at: '2026-12-09T11:00:00Z',
              reviewed_by: 1,
              reviewer_name: 'Archive Admin',
              has_guide_role: 1,
            },
          ],
        ];
      }
      return [[]];
    });

    const getRes = await fetch(`${baseUrl}/api/guides/me/profile`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${guideToken}` },
    });
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.equal(getBody.data.is_active, false);

    activeFlag = 1;
    const putRes = await fetch(`${baseUrl}/api/guides/me/profile`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${guideToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ is_active: true }),
    });
    assert.equal(putRes.status, 200);
    const putBody = await putRes.json();
    assert.equal(putBody.data.is_active, true);
  });

  it('supports idempotent like/unlike, reflects viewer_has_liked, and blocks comment deletes on unapproved posts', async () => {
    const csrf = await fetchCsrfPair();
    const userToken = makeAuthToken(24, ['REGISTERED_USER']);

    let postApproved = true;
    mock.method(pool, 'query', async (sql) => {
      if (sql.includes('WHERE cp.id = ? AND cp.moderation_status = "APPROVED"')) {
        return postApproved
          ? [
              [
                {
                  id: 10,
                  user_id: 18,
                  title: 'Approved Discussion',
                  content: 'Historical route notes.',
                  moderation_status: 'APPROVED',
                  created_at: '2026-12-09T09:00:00Z',
                  updated_at: '2026-12-09T09:00:00Z',
                  author_name: 'Tahmid Hasan',
                  author_avatar: null,
                  like_count: 1,
                  comment_count: 0,
                },
              ],
            ]
          : [[]];
      }
      if (sql.includes('FROM post_likes WHERE post_id = ? AND user_id = ?')) {
        return [[{ 1: 1 }]];
      }
      if (sql.includes('moderation_status = "APPROVED"')) {
        return postApproved ? [[{ id: 10 }]] : [[]];
      }
      if (sql.includes('INSERT IGNORE INTO post_likes')) {
        return [{ affectedRows: 0 }];
      }
      if (sql.includes('DELETE FROM post_likes')) {
        return [{ affectedRows: 0 }];
      }
      if (sql.includes('SELECT COUNT(*) AS like_count FROM post_likes')) {
        return [[{ like_count: 1 }]];
      }
      return [[]];
    });

    const detailRes = await fetch(`${baseUrl}/api/community/posts/10`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${userToken}` },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.viewer_has_liked, true);

    const likeAgainRes = await fetch(`${baseUrl}/api/community/posts/10/like`, {
      method: 'POST',
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=${userToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
    });
    assert.equal(likeAgainRes.status, 200);
    const likeAgainBody = await likeAgainRes.json();
    assert.equal(likeAgainBody.data.liked, true);

    const unlikeMissingRes = await fetch(
      `${baseUrl}/api/community/posts/10/like`,
      {
        method: 'DELETE',
        headers: {
          cookie: `${AUTH_COOKIE_NAME}=${userToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
      }
    );
    assert.equal(unlikeMissingRes.status, 200);
    const unlikeMissingBody = await unlikeMissingRes.json();
    assert.equal(unlikeMissingBody.data.liked, false);

    postApproved = false;
    const deleteOnHiddenRes = await fetch(
      `${baseUrl}/api/community/posts/10/comments/55`,
      {
        method: 'DELETE',
        headers: {
          cookie: `${AUTH_COOKIE_NAME}=${userToken}; ${csrf.csrfCookiePair}`,
          'x-csrf-token': csrf.csrfToken,
        },
      }
    );
    assert.equal(deleteOnHiddenRes.status, 404);
  });

  it('rejects repeated admin review on already-reviewed report with 409', async () => {
    const csrf = await fetchCsrfPair();
    const adminToken = makeAuthToken(1, ['ADMIN']);

    const fake = createFakeConnection(async (sql) => {
      if (sql.includes('FROM reports WHERE id = ? FOR UPDATE')) {
        return [
          [
            {
              id: 502,
              reporter_user_id: 24,
              target_type: 'POST',
              target_id: 10,
              status: 'RESOLVED',
            },
          ],
        ];
      }
      return [[]];
    });
    mock.method(pool, 'getConnection', async () => fake.conn);

    const res = await fetch(`${baseUrl}/api/admin/community/reports/502/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: `${AUTH_COOKIE_NAME}=${adminToken}; ${csrf.csrfCookiePair}`,
        'x-csrf-token': csrf.csrfToken,
      },
      body: JSON.stringify({ decision: 'DISMISSED', remove_target: false }),
    });
    assert.equal(res.status, 409);
    assert.equal(fake.state.rolledBack, true);
  });
});
