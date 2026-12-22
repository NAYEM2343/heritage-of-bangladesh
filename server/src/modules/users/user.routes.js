const upload = require('../../middleware/upload.middleware');
const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const userController = require('./user.controller');

const router = express.Router();

// Get logged-in user's profile
router.get('/profile', authenticateToken, userController.getProfile);
router.put('/profile', authenticateToken, userController.updateProfile);
router.post(
    '/profile/avatar',
    authenticateToken,
    upload.single('avatar'),
    upload.verifyUploadedImages,
    userController.uploadAvatar
);
module.exports = router;