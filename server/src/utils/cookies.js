const AUTH_COOKIE_NAME = 'hb_auth_token';
const CSRF_COOKIE_NAME = 'hb_csrf_token';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Parse the HTTP Cookie header safely into a key-value map.
 */
function parseCookies(req) {
    const header = req?.headers?.cookie;
    const cookies = {};
    if (typeof header !== 'string' || header.trim() === '') {
        return cookies;
    }

    for (const pair of header.split(';')) {
        const eqIdx = pair.indexOf('=');
        if (eqIdx <= 0) continue;
        const name = pair.slice(0, eqIdx).trim();
        const rawVal = pair.slice(eqIdx + 1).trim();
        if (!name) continue;
        try {
            cookies[name] = decodeURIComponent(rawVal);
        } catch {
            cookies[name] = rawVal;
        }
    }

    return cookies;
}

function getBaseCookieOptions() {
    const isProduction = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path: '/',
    };
}

function getAuthCookieOptions() {
    return {
        ...getBaseCookieOptions(),
        maxAge: ONE_DAY_MS,
    };
}

function getClearAuthCookieOptions() {
    return getBaseCookieOptions();
}

function getCsrfCookieOptions() {
    return {
        ...getBaseCookieOptions(),
        maxAge: ONE_DAY_MS,
    };
}

module.exports = {
    AUTH_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    ONE_DAY_MS,
    parseCookies,
    getAuthCookieOptions,
    getClearAuthCookieOptions,
    getCsrfCookieOptions,
};
