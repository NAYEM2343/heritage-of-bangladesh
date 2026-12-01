
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }
        // Normalize roles to array
        const userRoles = Array.isArray(req.user.roles) ? req.user.roles : [req.user.roles];
        if (!userRoles.length) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }
        const hasPermission = userRoles.some(role => allowedRoles.includes(role));
        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to access this resource.'
            });
        }
        next();
    };
}

module.exports = authorizeRoles;
