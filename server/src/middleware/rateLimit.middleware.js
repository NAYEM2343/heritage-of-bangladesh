const rateLimit = require('express-rate-limit');

function parsePositiveLimit(value, fallback) {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Build a JSON-consistent rate limiter middleware.
 */
function createAuthRateLimiter({ windowMs, max, message }) {
    return rateLimit({
        windowMs,
        limit: max,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: (req, res) => {
            res.status(429).json({
                success: false,
                message,
            });
        },
    });
}

const loginLimiter = createAuthRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parsePositiveLimit(process.env.AUTH_LOGIN_RATE_LIMIT_MAX, 10),
    message: 'Too many login attempts. Please try again later.',
});

const registerLimiter = createAuthRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: parsePositiveLimit(process.env.AUTH_REGISTER_RATE_LIMIT_MAX, 5),
    message: 'Too many registration attempts. Please try again later.',
});

module.exports = {
    createAuthRateLimiter,
    loginLimiter,
    registerLimiter,
};
