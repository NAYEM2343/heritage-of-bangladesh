process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const pool = require('../src/config/db');
const {
    validateEnv,
    getJwtSecret,
    getAllowedCorsOrigins,
    parseCorsOrigins,
} = require('../src/config/env');
const {
    JWT_ALGORITHM,
    signAuthToken,
    verifyAuthToken,
} = require('../src/utils/jwt');
const authorizeRoles = require('../src/middleware/role.middleware');

let server;
let baseUrl;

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

        const meRes = await fetch(`${baseUrl}/api/auth/me`, {
            headers: { Authorization: `Bearer ${userToken}` },
        });
        assert.equal(meRes.status, 200);
        const meBody = await meRes.json();
        assert.equal(meBody.success, true);
        assert.equal(meBody.user.id, 999);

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
        const res = await fetch(`${baseUrl}/api/admin/overview`, {
            headers: { Authorization: `Bearer ${adminToken}` },
        });
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.success, true);
        assert.ok(typeof body.data.districts_count === 'number');
    });
});

describe('Auth endpoint rate limiting', () => {
    it('returns 429 after exceeding login rate limit without limiting public routes', async () => {
        for (let i = 0; i < 10; i += 1) {
            const res = await fetch(`${baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            assert.equal(res.status, 400);
        }

        const limitedRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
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
        for (let i = 0; i < 5; i += 1) {
            const res = await fetch(`${baseUrl}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            assert.equal(res.status, 400);
        }

        const limitedRes = await fetch(`${baseUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        });
        assert.equal(limitedRes.status, 429);
        const limitedBody = await limitedRes.json();
        assert.equal(limitedBody.success, false);
        assert.match(limitedBody.message, /too many registration attempts/i);
    });
});
