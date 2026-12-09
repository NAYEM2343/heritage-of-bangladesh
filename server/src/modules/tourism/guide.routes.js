const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const requireVerifiedGuide = require('../../middleware/guide.middleware');
const guideController = require('./guide.controller');
const guideApplicationController = require('./guideApplication.controller');

const router = express.Router();

// Public guide listing
router.get('/', guideController.list);

// Authenticated guide application
router.get(
  '/me/application',
  authenticateToken,
  guideApplicationController.getMyApplication
);
router.post('/apply', authenticateToken, guideApplicationController.apply);

// Verified guide profile management
const guideGuard = [
  authenticateToken,
  authorizeRoles('GUIDE'),
  requireVerifiedGuide,
];
router.get(
  '/me/profile',
  ...guideGuard,
  guideApplicationController.getMyProfile
);
router.put(
  '/me/profile',
  ...guideGuard,
  guideApplicationController.updateMyProfile
);

// Public guide detail
router.get('/:id', guideController.getById);

module.exports = router;
