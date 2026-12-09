const crypto = require('crypto');
const { getCsrfSecret } = require('../config/env');
const { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME, parseCookies } = require('../utils/cookies');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Create an HMAC-SHA256 signed CSRF token (`nonce.signature`).
 */
function generateSignedCsrfToken() {
    const nonce = crypto.randomBytes(32).toString('hex');
    const sig = crypto
        .createHmac('sha256', getCsrfSecret())
        .update(nonce)
        .digest('hex');
    return `${nonce}.${sig}`;
}

/**
 * Constant-time verification of a signed CSRF token (`nonce.signature`).
 */
function isValidSignedCsrfToken(token) {
    if (typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [nonce, providedSig] = parts;
    if (!/^[a-f0-9]{64}$/i.test(nonce) || !/^[a-f0-9]{64}$/i.test(providedSig)) {
        return false;
    }

    const expectedSig = crypto
        .createHmac('sha256', getCsrfSecret())
        .update(nonce)
        .digest('hex');

    const providedBuf = Buffer.from(providedSig, 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function tokensMatch(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Strictly enforce signed double-submit CSRF validation (cookie + X-CSRF-Token header).
 */
function verifyCsrfToken(req, res, next) {
    try {
        const cookies = parseCookies(req);
        const cookieToken = cookies[CSRF_COOKIE_NAME];
        const headerToken = req.get(CSRF_HEADER_NAME);

        if (
            !isValidSignedCsrfToken(cookieToken) ||
            !isValidSignedCsrfToken(headerToken) ||
            !tokensMatch(cookieToken, headerToken)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Invalid or missing CSRF token.',
            });
        }

        return next();
    } catch (error) {
        if (error.code === 'JWT_CONFIG_ERROR') {
            return res.status(500).json({
                success: false,
                message: 'Security configuration error.',
            });
        }
        return res.status(403).json({
            success: false,
            message: 'Invalid or missing CSRF token.',
        });
    }
}

/**
 * Enforce CSRF validation on all cookie-authenticated state-changing `/api` requests
 * (while letting `/api/auth/*` mount `verifyCsrfToken` after its rate limiters, and
 * allowing stateless Bearer-only API consumers without an auth cookie).
 */
function protectCookieMutations(req, res, next) {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    // Auth mutation routes run rate limiters first, then verifyCsrfToken directly in auth.routes.js
    if (
        req.path === '/auth/login' ||
        req.path === '/auth/register' ||
        req.path === '/auth/logout'
    ) {
        return next();
    }

    const cookies = parseCookies(req);
    const hasAuthCookie = Boolean(cookies[AUTH_COOKIE_NAME]);
    if (hasAuthCookie) {
        return verifyCsrfToken(req, res, next);
    }

    return next();
}

module.exports = {
    CSRF_HEADER_NAME,
    generateSignedCsrfToken,
    isValidSignedCsrfToken,
    verifyCsrfToken,
    protectCookieMutations,
};
