const authService = require('./auth.service');
const {
    AUTH_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    getAuthCookieOptions,
    getClearAuthCookieOptions,
    getCsrfCookieOptions,
} = require('../../utils/cookies');
const { generateSignedCsrfToken } = require('../../middleware/csrf.middleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCsrfToken(req, res) {
    try {
        const csrfToken = generateSignedCsrfToken();
        res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
        return res.status(200).json({
            success: true,
            csrfToken,
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: 'Security configuration error.',
        });
    }
}

async function register(req, res) {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const { full_name, email, phone, password } = body;

        if (typeof full_name !== 'string' || !full_name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Full name, email and password are required'
            });
        }

        const cleanName = full_name.trim();
        if (cleanName.length > 120) {
            return res.status(400).json({
                success: false,
                message: 'Full name must not exceed 120 characters'
            });
        }

        const cleanEmail = email.trim().toLowerCase();
        if (cleanEmail.length > 160 || !EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters'
            });
        }

        let cleanPhone = null;
        if (phone !== undefined && phone !== null) {
            if (typeof phone !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Phone must be a string'
                });
            }
            const trimmedPhone = phone.trim();
            if (trimmedPhone.length > 25) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone must not exceed 25 characters'
                });
            }
            cleanPhone = trimmedPhone === '' ? null : trimmedPhone;
        }

        const user = await authService.registerUser({
            full_name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            password
        });

        return res.status(201).json({
            success: true,
            message: 'Registration successful',
            user
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Registration failed'
        });
    }
}

async function login(req, res) {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const { email, password } = body;

        if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        const result = await authService.loginUser({
            email: email.trim().toLowerCase(),
            password
        });

        res.cookie(AUTH_COOKIE_NAME, result.token, getAuthCookieOptions());

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            user: result.user
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Login failed'
        });
    }
}

function logout(req, res) {
    const clearOpts = getClearAuthCookieOptions();
    res.clearCookie(AUTH_COOKIE_NAME, clearOpts);
    res.clearCookie(CSRF_COOKIE_NAME, clearOpts);
    return res.status(200).json({
        success: true,
        message: 'Logout successful'
    });
}

async function getMe(req, res) {
    try {
        const user = await authService.getAuthenticatedUser(req.user.id);
        if (!user) {
            res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired authentication session.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Authentication verified successfully',
            user
        });
    } catch (error) {
        if (error.statusCode === 403) {
            res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
            return res.status(403).json({
                success: false,
                message: error.message
            });
        }
        return res.status(500).json({
            success: false,
            message: 'Failed to verify authentication session'
        });
    }
}

module.exports = {
    getCsrfToken,
    register,
    login,
    logout,
    getMe
};
