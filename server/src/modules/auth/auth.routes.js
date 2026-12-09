
const express = require('express');
const authController = require('./auth.controller');
const authenticateToken = require('../../middleware/auth.middleware');
const { loginLimiter, registerLimiter } = require('../../middleware/rateLimit.middleware');

const router = express.Router();

router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);

// Protected route
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Authentication verified successfully',
        user: req.user
    });
});

module.exports = router;
