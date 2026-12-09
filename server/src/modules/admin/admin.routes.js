const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const adminController = require('./admin.controller');
const heritageController = require('../heritage/heritage.controller');
const sellerController = require('../marketplace/seller.controller');
const orderManagementController = require('../marketplace/orderManagement.controller');
const guideApplicationController = require('../tourism/guideApplication.controller');

const router = express.Router();

// Protect all admin endpoints with authentication and ADMIN role check
router.use(authenticateToken, authorizeRoles('ADMIN'));

// Basic platform overview
router.get('/overview', adminController.getOverview);

// Heritage management shortcuts (reusing heritage controller & service)
router.get('/heritage', heritageController.listAdmin);
router.get('/heritage/:id', heritageController.getAdminById);
router.post('/heritage', heritageController.create);
router.put('/heritage/:id', heritageController.update);
router.patch('/heritage/:id/status', heritageController.updateStatus);

// Community moderation
router.get('/community/posts', adminController.listCommunityPosts);
router.get('/community/posts/:id', adminController.getCommunityPostById);
router.patch('/community/posts/:id/moderate', adminController.moderateCommunityPost);
router.get('/community/reports', adminController.listCommunityReports);
router.patch('/community/reports/:id/review', adminController.reviewCommunityReport);

// Seller registration verification
router.get('/sellers/applications', sellerController.listApplicationsAdmin);
router.get('/sellers/applications/:id', sellerController.getApplicationByIdAdmin);
router.patch('/sellers/applications/:id/review', sellerController.reviewApplicationAdmin);

// Guide verification
router.get('/guides/applications', guideApplicationController.listApplicationsAdmin);
router.get('/guides/applications/:id', guideApplicationController.getApplicationByIdAdmin);
router.patch('/guides/applications/:id/review', guideApplicationController.reviewApplicationAdmin);

// Order management
router.get('/orders', orderManagementController.listAdminOrders);
router.get('/orders/:id', orderManagementController.getAdminOrderById);
router.patch('/orders/:id/status', orderManagementController.updateAdminOrderStatus);

module.exports = router;
