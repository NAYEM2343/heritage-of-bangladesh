
const { verifyAuthToken } = require('../utils/jwt');

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. Authentication token required.'
        });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. Authentication token required.'
        });
    }

    try {
        const decoded = verifyAuthToken(token);

        req.user = decoded;

        next();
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
}

module.exports = authenticateToken;
