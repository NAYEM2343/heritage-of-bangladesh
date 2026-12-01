
const express = require('express');
const authController = require('./auth.controller');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected route
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Authentication verified successfully',
        user: req.user
    });
});



module.exports = router;
