
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || req.user.roles === undefined || req.user.roles === null) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        // Normalize roles to array (supports array or single non-empty string)
        let userRoles;
        if (Array.isArray(req.user.roles)) {
            userRoles = req.user.roles;
        } else if (typeof req.user.roles === 'string' && req.user.roles.trim() !== '') {
            userRoles = [req.user.roles.trim()];
        } else {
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
