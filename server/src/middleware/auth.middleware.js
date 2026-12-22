
const { verifyAuthToken } = require('../utils/jwt');
const { AUTH_COOKIE_NAME, parseCookies } = require('../utils/cookies');
const authService = require('../modules/auth/auth.service');

function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        const bearerToken = authHeader.slice(7).trim();
        if (bearerToken) {
            return bearerToken;
        }
    }

    const cookies = parseCookies(req);
    const cookieToken = cookies[AUTH_COOKIE_NAME];
    if (typeof cookieToken === 'string' && cookieToken.trim() !== '') {
        return cookieToken.trim();
    }

    return null;
}

async function authenticateToken(req, res, next) {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. Authentication token required.'
        });
    }

    let decoded;
    try {
        decoded = verifyAuthToken(token);
    } catch (error) {
        if (error.code === 'JWT_CONFIG_ERROR') {
            console.error('JWT_SECRET environment variable is not configured.');
            return res.status(500).json({
                success: false,
                message: 'Authentication configuration error.'
            });
        }
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired authentication token.'
        });
    }

    try {
        const authState = await authService.getUserAuthState(decoded.id);
        if (!authState) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired authentication token.'
            });
        }
        if (authState.account_status !== 'ACTIVE') {
            return res.status(403).json({
                success: false,
                message: 'Your account is not active'
            });
        }

        req.user = {
            ...decoded,
            roles: authState.roles
        };

        return next();
    } catch (error) {
        console.error('Authentication state lookup failed:', error);
        return res.status(500).json({
            success: false,
            message: 'Authentication verification failed.'
        });
    }
}

function optionalAuthenticateToken(req, _res, next) {
    const token = extractToken(req);
    if (!token) {
        return next();
    }

    try {
        req.user = verifyAuthToken(token);
    } catch {
        // Public endpoint fallback: ignore invalid/expired token and treat request as anonymous
    }
    return next();
}

authenticateToken.optionalAuthenticateToken = optionalAuthenticateToken;

module.exports = authenticateToken;
