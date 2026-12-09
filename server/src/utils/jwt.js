const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');

const JWT_ALGORITHM = 'HS256';
const JWT_EXPIRES_IN = '1d';

/**
 * Sign an authentication JWT strictly using HS256.
 */
function signAuthToken(payload, options = {}) {
    const secret = getJwtSecret();
    return jwt.sign(payload, secret, {
        expiresIn: JWT_EXPIRES_IN,
        ...options,
        algorithm: JWT_ALGORITHM,
    });
}

/**
 * Verify an authentication JWT strictly allowing only HS256.
 */
function verifyAuthToken(token) {
    const secret = getJwtSecret();
    return jwt.verify(token, secret, {
        algorithms: [JWT_ALGORITHM],
    });
}

module.exports = {
    JWT_ALGORITHM,
    JWT_EXPIRES_IN,
    signAuthToken,
    verifyAuthToken,
};
