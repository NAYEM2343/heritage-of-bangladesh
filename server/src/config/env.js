const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_DEV_CORS_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
];

let warnedShortJwtSecret = false;

/**
 * Return the configured JWT signing secret or throw a 500 configuration error.
 * Never logs or exposes the secret value.
 */
function getJwtSecret() {
    const raw = process.env.JWT_SECRET;
    if (typeof raw !== 'string' || raw.trim() === '') {
        const err = new Error('JWT_SECRET environment variable is not configured.');
        err.statusCode = 500;
        err.code = 'JWT_CONFIG_ERROR';
        throw err;
    }
    return raw;
}

/**
 * Derive a domain-separated HMAC key for signed CSRF tokens without modifying JWT_SECRET.
 */
function getCsrfSecret() {
    const rawCsrf = process.env.CSRF_SECRET;
    if (typeof rawCsrf === 'string' && rawCsrf.trim() !== '') {
        return rawCsrf;
    }
    return crypto
        .createHmac('sha256', getJwtSecret())
        .update('hb-csrf-signing-key-v1')
        .digest();
}

/**
 * Parse a comma-separated CORS origin allowlist safely.
 * Rejects wildcard (`*`) and malformed entries; returns only valid http/https origins.
 */
function parseCorsOrigins(rawValue) {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
        return { configured: false, origins: [], invalid: [] };
    }

    const origins = [];
    const invalid = [];
    const seen = new Set();

    for (const part of rawValue.split(',')) {
        const trimmed = part.trim();
        if (!trimmed) continue;

        if (trimmed === '*') {
            invalid.push('*');
            continue;
        }

        try {
            const parsed = new URL(trimmed);
            if (
                (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
                parsed.origin === 'null'
            ) {
                invalid.push(trimmed);
                continue;
            }
            if (!seen.has(parsed.origin)) {
                seen.add(parsed.origin);
                origins.push(parsed.origin);
            }
        } catch {
            invalid.push(trimmed);
        }
    }

    return { configured: true, origins, invalid };
}

/**
 * Resolve the active CORS origin allowlist.
 * - Uses `CORS_ORIGIN` (or `CORS_ORIGINS`) when set.
 * - Defaults to local Vite origins in non-production when unset.
 * - Defaults to an empty allowlist (deny cross-origin) in production when unset or invalid.
 */
function getAllowedCorsOrigins() {
    const raw =
        process.env.CORS_ORIGIN !== undefined
            ? process.env.CORS_ORIGIN
            : process.env.CORS_ORIGINS;

    const { configured, origins, invalid } = parseCorsOrigins(raw);

    if (configured) {
        if (invalid.length > 0 && process.env.NODE_ENV !== 'test') {
            console.warn(
                `CORS configuration notice: ignored ${invalid.length} invalid/wildcard origin entry(ies).`
            );
        }
        return origins;
    }

    if (process.env.NODE_ENV === 'production') {
        return [];
    }

    return [...DEFAULT_DEV_CORS_ORIGINS];
}

/**
 * Validate required runtime security configuration at startup without exposing secret values.
 */
function validateEnv() {
    const secret = getJwtSecret();

    if (
        !warnedShortJwtSecret &&
        secret.length < 32 &&
        process.env.NODE_ENV !== 'test'
    ) {
        warnedShortJwtSecret = true;
        console.warn(
            'Security notice: configured JWT_SECRET is shorter than 32 characters; rotate to a >= 32-character secret before production deployment.'
        );
    }

    const allowedOrigins = getAllowedCorsOrigins();
    if (
        process.env.NODE_ENV === 'production' &&
        allowedOrigins.length === 0
    ) {
        console.warn(
            'CORS configuration notice: no valid CORS_ORIGIN allowlist is set; cross-origin browser requests will be denied.'
        );
    }

    return {
        jwtConfigured: true,
        allowedOrigins,
    };
}

const ALLOWED_TRUST_PROXY_PRESETS = new Set([
    'loopback',
    'linklocal',
    'uniquelocal',
]);
const MAX_TRUST_PROXY_HOPS = 5;

/**
 * Resolve optional Express 'trust proxy' setting for reverse-proxy deployments.
 * Accepts only safe, documented values (false/0, 1..5 hops, true->1 hop, or loopback/linklocal/uniquelocal).
 */
function getTrustProxySetting() {
    const raw = process.env.TRUST_PROXY;
    if (typeof raw !== 'string' || raw.trim() === '') {
        return false;
    }
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'false' || normalized === '0') return false;
    if (normalized === 'true') return 1;
    if (/^[1-9]\d*$/.test(normalized)) {
        const hops = Number(normalized);
        if (hops <= MAX_TRUST_PROXY_HOPS) {
            return hops;
        }
    }
    if (ALLOWED_TRUST_PROXY_PRESETS.has(normalized)) {
        return normalized;
    }

    if (process.env.NODE_ENV !== 'test') {
        console.warn(
            'Security notice: invalid TRUST_PROXY value ignored; expected integer 1-5, loopback, linklocal, uniquelocal, or false.'
        );
    }
    return false;
}

module.exports = {
    DEFAULT_DEV_CORS_ORIGINS,
    getJwtSecret,
    getCsrfSecret,
    parseCorsOrigins,
    getAllowedCorsOrigins,
    getTrustProxySetting,
    validateEnv,
};
