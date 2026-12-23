const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const adminController = require('./admin.controller');
const adminManagementController = require('./adminManagement.controller');
const heritageController = require('../heritage/heritage.controller');
const sellerController = require('../marketplace/seller.controller');
const orderManagementController = require('../marketplace/orderManagement.controller');
const guideApplicationController = require('../tourism/guideApplication.controller');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('ADMIN'));

router.get('/overview', adminController.getOverview);

router.get('/heritage', heritageController.listAdmin);
router.get('/heritage/:id', heritageController.getAdminById);
router.post('/heritage', heritageController.create);
router.put('/heritage/:id', heritageController.update);
router.patch('/heritage/:id/status', heritageController.updateStatus);
router.delete('/heritage/:id', heritageController.remove);

router.get('/users/roles', adminManagementController.listRoles);
router.get('/users', adminManagementController.listUsers);
router.patch('/users/:id/status', adminManagementController.updateUserStatus);
router.patch('/users/:id/roles', adminManagementController.updateUserRoles);

router.get('/destinations', adminManagementController.listDestinations);
router.get('/destinations/:id', adminManagementController.getDestinationById);
router.post('/destinations', adminManagementController.createDestination);
router.put('/destinations/:id', adminManagementController.updateDestination);
router.patch('/destinations/:id/publish', adminManagementController.updateDestinationPublish);
router.delete('/destinations/:id', adminManagementController.deleteDestination);

router.get('/products', adminManagementController.listProducts);
router.patch('/products/:id/publish', adminManagementController.updateProductPublish);
router.delete('/products/:id', adminManagementController.deleteProduct);

router.get('/community/posts', adminController.listCommunityPosts);
router.get('/community/posts/:id', adminController.getCommunityPostById);
router.patch('/community/posts/:id/moderate', adminController.moderateCommunityPost);
router.get('/community/reports', adminController.listCommunityReports);
router.patch('/community/reports/:id/review', adminController.reviewCommunityReport);

router.get('/sellers/list', adminManagementController.listSellersSummary);
router.get('/sellers/applications', sellerController.listApplicationsAdmin);
router.get('/sellers/applications/:id', sellerController.getApplicationByIdAdmin);
router.patch('/sellers/applications/:id/review', sellerController.reviewApplicationAdmin);
router.patch('/sellers/:sellerId/active', adminManagementController.updateSellerActive);

router.get('/guides/directory', adminManagementController.listVerifiedGuides);
router.get('/guides/bookings', adminManagementController.listGuideBookings);
router.get('/guides/applications', guideApplicationController.listApplicationsAdmin);
router.get('/guides/applications/:id', guideApplicationController.getApplicationByIdAdmin);
router.patch('/guides/applications/:id/review', guideApplicationController.reviewApplicationAdmin);
router.patch('/guides/:guideId/active', adminManagementController.updateGuideActive);

router.get('/orders', orderManagementController.listAdminOrders);
router.get('/orders/:id', orderManagementController.getAdminOrderById);
router.patch('/orders/:id/status', orderManagementController.updateAdminOrderStatus);

module.exports = router;
