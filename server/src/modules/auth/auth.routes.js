
const express = require('express');
const authController = require('./auth.controller');
const authenticateToken = require('../../middleware/auth.middleware');
const { loginLimiter, registerLimiter } = require('../../middleware/rateLimit.middleware');
const { verifyCsrfToken } = require('../../middleware/csrf.middleware');

const router = express.Router();

router.get('/csrf-token', authController.getCsrfToken);
router.post('/register', registerLimiter, verifyCsrfToken, authController.register);
router.post('/login', loginLimiter, verifyCsrfToken, authController.login);
router.post('/logout', verifyCsrfToken, authController.logout);

// Protected route
router.get('/me', authenticateToken, authController.getMe);

module.exports = router;
