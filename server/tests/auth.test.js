process.env.NODE_ENV = 'test';

const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const pool = require('../src/config/db');
const authService = require('../src/modules/auth/auth.service');
const {
    validateEnv,
    getJwtSecret,
    getAllowedCorsOrigins,
    parseCorsOrigins,
    getTrustProxySetting,
} = require('../src/config/env');
const {
    JWT_ALGORITHM,
    signAuthToken,
    verifyAuthToken,
} = require('../src/utils/jwt');
const {
    AUTH_COOKIE_NAME,
    CSRF_COOKIE_NAME,
} = require('../src/utils/cookies');
const { generateSignedCsrfToken } = require('../src/middleware/csrf.middleware');
const authorizeRoles = require('../src/middleware/role.middleware');

let server;
let baseUrl;

function getSetCookies(res) {
    if (typeof res.headers.getSetCookie === 'function') {
        return res.headers.getSetCookie();
    }
    const raw = res.headers.get('set-cookie');
    return raw ? [raw] : [];
}

function findCookieHeader(setCookies, name) {
    return setCookies.find((entry) => entry.startsWith(`${name}=`)) || null;
}

function extractCookieValue(cookieHeader, name) {
    if (!cookieHeader) return null;
    const prefix = `${name}=`;
    const firstSegment = cookieHeader.split(';')[0];
    if (!firstSegment.startsWith(prefix)) return null;
    return decodeURIComponent(firstSegment.slice(prefix.length));
}

async function fetchCsrfPair() {
    const res = await fetch(`${baseUrl}/api/auth/csrf-token`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(typeof body.csrfToken === 'string' && body.csrfToken.includes('.'));

    const setCookies = getSetCookies(res);
    const csrfCookie = findCookieHeader(setCookies, CSRF_COOKIE_NAME);
    assert.ok(csrfCookie, 'Expected hb_csrf_token Set-Cookie header');
    assert.match(csrfCookie, /HttpOnly/i);
    assert.equal(extractCookieValue(csrfCookie, CSRF_COOKIE_NAME), body.csrfToken);

    return {
        csrfToken: body.csrfToken,
        csrfCookiePair: `${CSRF_COOKIE_NAME}=${encodeURIComponent(body.csrfToken)}`,
        csrfCookieHeader: csrfCookie,
    };
}

before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
});

describe('Environment & CORS configuration', () => {
    it('validates JWT_SECRET presence without failing on valid secret', () => {
        const result = validateEnv();
        assert.equal(result.jwtConfigured, true);
        assert.ok(getJwtSecret().length > 0);
    });

    it('throws configuration error when JWT_SECRET is missing or empty', () => {
        const original = process.env.JWT_SECRET;
        try {
            process.env.JWT_SECRET = '   ';
            assert.throws(() => getJwtSecret(), {
                code: 'JWT_CONFIG_ERROR',
            });
            delete process.env.JWT_SECRET;
            assert.throws(() => validateEnv(), {
                code: 'JWT_CONFIG_ERROR',
            });
        } finally {
            process.env.JWT_SECRET = original;
        }
    });

    it('rejects wildcard and malformed origins in CORS allowlist', () => {
        const parsed = parseCorsOrigins(
            'https://app.example.com, *, not-a-url, ftp://bad.example.com, http://localhost:5173/'
        );
        assert.equal(parsed.configured, true);
        assert.deepEqual(parsed.origins, [
            'https://app.example.com',
            'http://localhost:5173',
        ]);
        assert.equal(parsed.invalid.length, 3);
    });

    it('denies cross-origin requests by default in production when CORS_ORIGIN is unset', () => {
        const origEnv = process.env.NODE_ENV;
        const origCors = process.env.CORS_ORIGIN;
        try {
            process.env.NODE_ENV = 'production';
            delete process.env.CORS_ORIGIN;
            assert.deepEqual(getAllowedCorsOrigins(), []);
        } finally {
            process.env.NODE_ENV = origEnv;
            if (origCors !== undefined) process.env.CORS_ORIGIN = origCors;
        }
    });
});

describe('JWT signing and HS256 verification', () => {
    it('signs tokens strictly with HS256 and verifies valid claims', () => {
        const token = signAuthToken({ id: 999, email: 'test@example.com', roles: ['REGISTERED_USER'] });
        const decodedHeader = JSON.parse(
            Buffer.from(token.split('.')[0], 'base64url').toString('utf8')
        );
        assert.equal(decodedHeader.alg, JWT_ALGORITHM);

        const verified = verifyAuthToken(token);
        assert.equal(verified.id, 999);
        assert.deepEqual(verified.roles, ['REGISTERED_USER']);
    });

    it('rejects non-HS256 algorithm tokens and unsigned alg=none tokens', () => {
        const secret = getJwtSecret();
        const hs512Token = jwt.sign(
            { id: 1, email: 'x@example.com', roles: ['ADMIN'] },
            secret,
            { algorithm: 'HS512', expiresIn: '5m' }
        );
        assert.throws(() => verifyAuthToken(hs512Token));

        const headerNone = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
        const payload = Buffer.from(JSON.stringify({ id: 1, roles: ['ADMIN'] })).toString('base64url');
        assert.throws(() => verifyAuthToken(`${headerNone}.${payload}.`));
    });

    it('rejects expired and tampered tokens', () => {
        const expiredToken = signAuthToken(
            { id: 1, email: 'x@example.com', roles: ['REGISTERED_USER'] },
            { expiresIn: '-10s' }
        );
        assert.throws(() => verifyAuthToken(expiredToken));

        const validToken = signAuthToken({ id: 1, roles: ['REGISTERED_USER'] });
        const parts = validToken.split('.');
        const tampered = `${parts[0]}.${parts[1]}.invalid_sig`;
        assert.throws(() => verifyAuthToken(tampered));
    });
});

describe('HTTP security headers and CORS enforcement', () => {
    it('applies Helmet security headers and suppresses X-Powered-By', async () => {
        const res = await fetch(`${baseUrl}/`);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('x-powered-by'), null);
        assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
    });

    it('allows configured local dev origin and blocks disallowed origins', async () => {
        const allowedRes = await fetch(`${baseUrl}/`, {
            headers: { Origin: 'http://localhost:5173' },
        });
        assert.equal(
            allowedRes.headers.get('access-control-allow-origin'),
            'http://localhost:5173'
        );

        const blockedRes = await fetch(`${baseUrl}/`, {
            headers: { Origin: 'https://evil.example.com' },
        });
        assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
    });
});

describe('Authentication and RBAC protection', () => {
    it('returns 401 for unauthenticated protected and admin routes', async () => {
        const endpoints = [
            '/api/auth/me',
            '/api/users/profile',
            '/api/visited',
            '/api/admin/overview',
            '/api/admin/heritage',
            '/api/admin/community/posts',
            '/api/heritage/admin/records',
        ];
        for (const ep of endpoints) {
            const res = await fetch(`${baseUrl}${ep}`);
            assert.equal(res.status, 401, `Expected 401 for ${ep}`);
            const body = await res.json();
            assert.equal(body.success, false);
        }
    });

    it('returns 401 for invalid, expired, and non-HS256 Bearer tokens', async () => {
        const secret = getJwtSecret();
        const expired = signAuthToken({ id: 1, roles: ['ADMIN'] }, { expiresIn: '-5s' });
        const hs512 = jwt.sign({ id: 1, roles: ['ADMIN'] }, secret, { algorithm: 'HS512' });

        for (const badToken of ['not-a-jwt', expired, hs512]) {
            const res = await fetch(`${baseUrl}/api/admin/overview`, {
                headers: { Authorization: `Bearer ${badToken}` },
            });
            assert.equal(res.status, 401);
        }
    });

    it('returns 200 on /api/auth/me and 403 on admin endpoints for non-admin users', async () => {
        const userToken = signAuthToken({
            id: 999,
            email: 'traveler@example.com',
            roles: ['REGISTERED_USER'],
        });

        const authStateStub = mock.method(authService, 'getUserAuthState', async () => ({
            account_status: 'ACTIVE',
            roles: ['REGISTERED_USER'],
        }));
        const authUserStub = mock.method(authService, 'getAuthenticatedUser', async (userId) => ({
            id: userId,
            full_name: 'Traveler Test',
            email: 'traveler@example.com',
            phone: null,
            account_status: 'ACTIVE',
            created_at: '2026-01-01T00:00:00.000Z',
            bio: null,
            avatar_url: null,
            home_district_id: null,
            home_district_name: null,
            home_division_name: null,
            visited_districts_count: 0,
            roles: ['REGISTERED_USER'],
        }));

        try {
            const meRes = await fetch(`${baseUrl}/api/auth/me`, {
                headers: { Authorization: `Bearer ${userToken}` },
            });
            assert.equal(meRes.status, 200);
            const meBody = await meRes.json();
            assert.equal(meBody.success, true);
            assert.equal(meBody.user.id, 999);
            assert.deepEqual(meBody.user.roles, ['REGISTERED_USER']);

            const adminRoutes = [
                { method: 'GET', path: '/api/admin/overview' },
                { method: 'GET', path: '/api/admin/heritage' },
                { method: 'GET', path: '/api/admin/community/posts' },
                { method: 'GET', path: '/api/heritage/admin/records' },
                { method: 'POST', path: '/api/heritage' },
            ];

            for (const route of adminRoutes) {
                const res = await fetch(`${baseUrl}${route.path}`, {
                    method: route.method,
                    headers: {
                        Authorization: `Bearer ${userToken}`,
                        'Content-Type': 'application/json',
                    },
                    body: route.method === 'POST' ? JSON.stringify({}) : undefined,
                });
                assert.equal(res.status, 403, `Expected 403 for ${route.method} ${route.path}`);
                const body = await res.json();
                assert.equal(body.success, false);
            }
        } finally {
            authUserStub.mock.restore();
            authStateStub.mock.restore();
        }
    });

    it('refreshes stale JWT roles from DB and rejects inactive or missing accounts', async () => {
        const staleToken = signAuthToken({
            id: 999,
            email: 'promoted@example.com',
            roles: ['REGISTERED_USER'],
        });

        let state = { account_status: 'ACTIVE', roles: ['REGISTERED_USER', 'ADMIN'] };
        const stateStub = mock.method(authService, 'getUserAuthState', async () => state);
        const poolStub = mock.method(pool, 'query', async () => [[{ total: 0 }]]);
        try {
            const promotedRes = await fetch(`${baseUrl}/api/admin/overview`, {
                headers: { Authorization: `Bearer ${staleToken}` },
            });
            assert.equal(promotedRes.status, 200);

            state = { account_status: 'SUSPENDED', roles: ['REGISTERED_USER'] };
            const suspendedRes = await fetch(`${baseUrl}/api/auth/me`, {
                headers: { Authorization: `Bearer ${staleToken}` },
            });
            assert.equal(suspendedRes.status, 403);

            state = null;
            const missingRes = await fetch(`${baseUrl}/api/auth/me`, {
                headers: { Authorization: `Bearer ${staleToken}` },
            });
            assert.equal(missingRes.status, 401);
        } finally {
            poolStub.mock.restore();
            stateStub.mock.restore();
        }
    });

    it('allows ADMIN role through authorizeRoles middleware and /api/admin/overview', async () => {
        let nextCalled = false;
        const mw = authorizeRoles('ADMIN');
        mw({ user: { id: 1, roles: ['ADMIN'] } }, {}, () => {
            nextCalled = true;
        });
        assert.equal(nextCalled, true);

        const adminToken = signAuthToken({
            id: 999,
            email: 'admin-test@example.com',
            roles: ['ADMIN'],
        });
        const stateStub = mock.method(authService, 'getUserAuthState', async () => ({
            account_status: 'ACTIVE',
            roles: ['ADMIN'],
        }));
        try {
            const res = await fetch(`${baseUrl}/api/admin/overview`, {
                headers: { Authorization: `Bearer ${adminToken}` },
            });
            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
            assert.ok(typeof body.data.districts_count === 'number');
        } finally {
            stateStub.mock.restore();
        }
    });
});

describe('Cookie sessions and signed CSRF protection', () => {
    it('sets an HttpOnly auth cookie on login without exposing JWT in body, authenticates /me, and clears on logout', async () => {
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
        const issuedJwt = signAuthToken({
            id: 999,
            email: 'cookie-user@example.com',
            roles: ['REGISTERED_USER'],
        });

        mock.method(authService, 'loginUser', async () => ({
            user: {
                id: 999,
                full_name: 'Cookie User',
                email: 'cookie-user@example.com',
                roles: ['REGISTERED_USER'],
            },
            token: issuedJwt,
        }));
        mock.method(authService, 'getUserAuthState', async () => ({
            account_status: 'ACTIVE',
            roles: ['REGISTERED_USER'],
        }));
        mock.method(authService, 'getAuthenticatedUser', async (userId) => ({
            id: userId,
            full_name: 'Cookie User',
            email: 'cookie-user@example.com',
            phone: null,
            account_status: 'ACTIVE',
            created_at: '2026-01-01T00:00:00.000Z',
            bio: null,
            avatar_url: null,
            home_district_id: null,
            home_district_name: null,
            home_division_name: null,
            visited_districts_count: 2,
            roles: ['REGISTERED_USER'],
        }));

        try {
            // 1. Login succeeds and sets HttpOnly cookie without JSON token
            const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: csrfCookiePair,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({
                    email: 'cookie-user@example.com',
                    password: 'password123',
                }),
            });
            assert.equal(loginRes.status, 200);
            const loginBody = await loginRes.json();
            assert.equal(loginBody.success, true);
            assert.equal(loginBody.token, undefined);
            assert.equal(loginBody.user.email, 'cookie-user@example.com');

            const authCookieHeader = findCookieHeader(getSetCookies(loginRes), AUTH_COOKIE_NAME);
            assert.ok(authCookieHeader, 'Expected hb_auth_token Set-Cookie header');
            assert.match(authCookieHeader, /HttpOnly/i);
            assert.match(authCookieHeader, /SameSite=Lax/i);
            const authCookieVal = extractCookieValue(authCookieHeader, AUTH_COOKIE_NAME);
            assert.equal(authCookieVal, issuedJwt);

            const authCookiePair = `${AUTH_COOKIE_NAME}=${encodeURIComponent(authCookieVal)}`;

            // 2. /api/auth/me works using only the HttpOnly cookie
            const meRes = await fetch(`${baseUrl}/api/auth/me`, {
                headers: { Cookie: authCookiePair },
            });
            assert.equal(meRes.status, 200);
            const meBody = await meRes.json();
            assert.equal(meBody.success, true);
            assert.equal(meBody.user.id, 999);
            assert.equal(meBody.user.visited_districts_count, 2);

            // 3. Logout clears hb_auth_token and hb_csrf_token cookies when valid CSRF is provided
            const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
                method: 'POST',
                headers: {
                    Cookie: `${authCookiePair}; ${csrfCookiePair}`,
                    'X-CSRF-Token': csrfToken,
                },
            });
            assert.equal(logoutRes.status, 200);
            const logoutSetCookies = getSetCookies(logoutRes);
            const clearHeader = findCookieHeader(logoutSetCookies, AUTH_COOKIE_NAME);
            assert.ok(clearHeader, 'Expected hb_auth_token clear Set-Cookie header');
            assert.equal(extractCookieValue(clearHeader, AUTH_COOKIE_NAME), '');
            const clearCsrfHeader = findCookieHeader(logoutSetCookies, CSRF_COOKIE_NAME);
            assert.ok(clearCsrfHeader, 'Expected hb_csrf_token clear Set-Cookie header');
            assert.equal(extractCookieValue(clearCsrfHeader, CSRF_COOKIE_NAME), '');
        } finally {
            mock.restoreAll();
        }
    });

    it('does not establish a session cookie when login fails', async () => {
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
        mock.method(authService, 'loginUser', async () => {
            const err = new Error('Invalid email or password');
            err.statusCode = 401;
            throw err;
        });

        try {
            const res = await fetch(`${baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: csrfCookiePair,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({
                    email: 'wrong@example.com',
                    password: 'wrongpassword',
                }),
            });
            assert.equal(res.status, 401);
            assert.equal(findCookieHeader(getSetCookies(res), AUTH_COOKIE_NAME), null);
        } finally {
            mock.restoreAll();
        }
    });

    it('rejects missing, invalid, and unsigned double-submit CSRF tokens on protected mutations', async () => {
        const userToken = signAuthToken({
            id: 999,
            email: 'traveler@example.com',
            roles: ['REGISTERED_USER'],
        });
        const authCookiePair = `${AUTH_COOKIE_NAME}=${encodeURIComponent(userToken)}`;
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();

        // Missing CSRF on login, register, logout
        const loginNoCsrf = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'a@b.com', password: 'password123' }),
        });
        assert.equal(loginNoCsrf.status, 403);

        const regNoCsrf = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name: 'A', email: 'a@b.com', password: 'password123' }),
        });
        assert.equal(regNoCsrf.status, 403);

        const logoutNoCsrf = await fetch(`${baseUrl}/api/auth/logout`, {
            method: 'POST',
            headers: { Cookie: authCookiePair },
        });
        assert.equal(logoutNoCsrf.status, 403);

        // Unsigned equality-only double-submit cookie on cookie-authenticated mutation must be rejected
        const unsignedRes = await fetch(`${baseUrl}/api/visited`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: `${authCookiePair}; ${CSRF_COOKIE_NAME}=unsigned-fake-token`,
                'X-CSRF-Token': 'unsigned-fake-token',
            },
            body: JSON.stringify({}),
        });
        assert.equal(unsignedRes.status, 403);

        // Tampered header mismatch must be rejected
        const mismatchRes = await fetch(`${baseUrl}/api/visited`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: `${authCookiePair}; ${csrfCookiePair}`,
                'X-CSRF-Token': generateSignedCsrfToken(),
            },
            body: JSON.stringify({}),
        });
        assert.equal(mismatchRes.status, 403);

        // Valid signed CSRF permits cookie-authenticated request past CSRF & auth middleware (reaches 400 validation)
        const stateStub = mock.method(authService, 'getUserAuthState', async () => ({
            account_status: 'ACTIVE',
            roles: ['REGISTERED_USER'],
        }));
        try {
            const validCsrfRes = await fetch(`${baseUrl}/api/visited`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: `${authCookiePair}; ${csrfCookiePair}`,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({}),
            });
            assert.equal(validCsrfRes.status, 400);
        } finally {
            stateStub.mock.restore();
        }
    });

    it('never assigns ADMIN role during registration even if role is supplied in payload', async () => {
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();
        let capturedPayload = null;
        mock.method(authService, 'registerUser', async (payload) => {
            capturedPayload = payload;
            return {
                id: 500,
                full_name: payload.full_name,
                email: payload.email,
                role: 'REGISTERED_USER',
            };
        });

        try {
            const res = await fetch(`${baseUrl}/api/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: csrfCookiePair,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({
                    full_name: 'Regular User',
                    email: 'regular@example.com',
                    password: 'password123',
                    role: 'ADMIN',
                    roles: ['ADMIN'],
                }),
            });
            assert.equal(res.status, 201);
            const body = await res.json();
            assert.equal(body.user.role, 'REGISTERED_USER');
            assert.equal(capturedPayload.role, undefined);
            assert.equal(capturedPayload.roles, undefined);
        } finally {
            mock.restoreAll();
        }
    });
});

describe('Auth endpoint rate limiting', () => {
    it('returns 429 after exceeding login rate limit without limiting public routes', async () => {
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();

        // 3 /api/auth/login calls already executed in cookie/CSRF tests above -> 7 remain before 429 (limit: 10)
        for (let i = 0; i < 7; i += 1) {
            const res = await fetch(`${baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: csrfCookiePair,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({}),
            });
            assert.equal(res.status, 400);
        }

        const limitedRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: csrfCookiePair,
                'X-CSRF-Token': csrfToken,
            },
            body: JSON.stringify({}),
        });
        assert.equal(limitedRes.status, 429);
        const limitedBody = await limitedRes.json();
        assert.equal(limitedBody.success, false);
        assert.match(limitedBody.message, /too many login attempts/i);

        // Public endpoints remain completely unaffected
        const publicHome = await fetch(`${baseUrl}/`);
        assert.equal(publicHome.status, 200);
        const publicCats = await fetch(`${baseUrl}/api/heritage/categories`);
        assert.equal(publicCats.status, 200);
    });

    it('returns 429 after exceeding registration rate limit', async () => {
        const { csrfToken, csrfCookiePair } = await fetchCsrfPair();

        // 2 /api/auth/register calls already executed in cookie/CSRF tests above -> 3 remain before 429 (limit: 5)
        for (let i = 0; i < 3; i += 1) {
            const res = await fetch(`${baseUrl}/api/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: csrfCookiePair,
                    'X-CSRF-Token': csrfToken,
                },
                body: JSON.stringify({}),
            });
            assert.equal(res.status, 400);
        }

        const limitedRes = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: csrfCookiePair,
                'X-CSRF-Token': csrfToken,
            },
            body: JSON.stringify({}),
        });
        assert.equal(limitedRes.status, 429);
        const limitedBody = await limitedRes.json();
        assert.equal(limitedBody.success, false);
        assert.match(limitedBody.message, /too many registration attempts/i);
    });
});

describe('Reverse proxy configuration validation', () => {
    it('accepts only documented safe TRUST_PROXY values and falls back to false otherwise', () => {
        const previousTrustProxy = process.env.TRUST_PROXY;
        try {
            delete process.env.TRUST_PROXY;
            assert.equal(getTrustProxySetting(), false);

            process.env.TRUST_PROXY = 'true';
            assert.equal(getTrustProxySetting(), 1);

            process.env.TRUST_PROXY = '2';
            assert.equal(getTrustProxySetting(), 2);

            process.env.TRUST_PROXY = 'loopback';
            assert.equal(getTrustProxySetting(), 'loopback');

            process.env.TRUST_PROXY = '99';
            assert.equal(getTrustProxySetting(), false);

            process.env.TRUST_PROXY = '*';
            assert.equal(getTrustProxySetting(), false);

            process.env.TRUST_PROXY = 'arbitrary-host';
            assert.equal(getTrustProxySetting(), false);
        } finally {
            if (previousTrustProxy === undefined) {
                delete process.env.TRUST_PROXY;
            } else {
                process.env.TRUST_PROXY = previousTrustProxy;
            }
        }
    });
});
