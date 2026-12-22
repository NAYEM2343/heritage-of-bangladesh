const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const requireApprovedSeller = require('../../middleware/seller.middleware');
const { productUpload, verifyUploadedImages } = require('../../middleware/upload.middleware');
const sellerController = require('./seller.controller');
const sellerProductController = require('./sellerProduct.controller');
const { MAX_IMAGES_PER_PRODUCT } = require('./sellerProduct.service');
const orderManagementController = require('./orderManagement.controller');

const router = express.Router();

// Authenticated user seller application endpoints
router.get('/me/application', authenticateToken, sellerController.getMyApplication);
router.post('/apply', authenticateToken, sellerController.apply);

// Approved, active SELLER product and order management endpoints
const sellerGuard = [
  authenticateToken,
  authorizeRoles('SELLER'),
  requireApprovedSeller,
];

router.get('/me/products', ...sellerGuard, sellerProductController.listMyProducts);
router.post('/me/products', ...sellerGuard, sellerProductController.createProduct);
router.get('/me/products/:id', ...sellerGuard, sellerProductController.getMyProductById);
router.put('/me/products/:id', ...sellerGuard, sellerProductController.updateProduct);
router.patch(
  '/me/products/:id/publish',
  ...sellerGuard,
  sellerProductController.publishProduct
);
router.patch(
  '/me/products/:id/unpublish',
  ...sellerGuard,
  sellerProductController.unpublishProduct
);
router.post(
  '/me/products/:id/images',
  ...sellerGuard,
  sellerProductController.verifyOwnedProductParam,
  productUpload.array('images', MAX_IMAGES_PER_PRODUCT),
  verifyUploadedImages,
  sellerProductController.uploadImages
);
router.patch(
  '/me/products/:id/images/:imageId/primary',
  ...sellerGuard,
  sellerProductController.setPrimaryImage
);
router.delete(
  '/me/products/:id/images/:imageId',
  ...sellerGuard,
  sellerProductController.deleteImage
);

// Seller order management
router.get('/me/orders', ...sellerGuard, orderManagementController.listSellerOrders);
router.get('/me/orders/:id', ...sellerGuard, orderManagementController.getSellerOrderById);
router.patch(
  '/me/orders/:id/status',
  ...sellerGuard,
  orderManagementController.updateSellerOrderStatus
);

module.exports = router;
