const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const requireVerifiedGuide = require('../../middleware/guide.middleware');
const guideController = require('./guide.controller');
const guideApplicationController = require('./guideApplication.controller');

const router = express.Router();

router.get('/', guideController.list);

router.get(
  '/me/application',
  authenticateToken,
  guideApplicationController.getMyApplication
);
router.post('/apply', authenticateToken, guideApplicationController.apply);

router.get('/me/bookings', authenticateToken, guideController.listMyBookings);
router.patch(
  '/me/bookings/:bookingId/cancel',
  authenticateToken,
  guideController.cancelMyBooking
);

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
router.get('/me/inquiries', ...guideGuard, guideController.listMyInquiries);
router.patch(
  '/me/inquiries/:bookingId/status',
  ...guideGuard,
  guideController.updateInquiryStatus
);

router.get(
  '/:id',
  authenticateToken.optionalAuthenticateToken,
  guideController.getById
);
router.post('/:id/bookings', authenticateToken, guideController.createBooking);

module.exports = router;
