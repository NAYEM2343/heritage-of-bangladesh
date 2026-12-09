const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { productUpload } = require('../../middleware/upload.middleware');
const sellerController = require('./seller.controller');
const sellerProductController = require('./sellerProduct.controller');

const router = express.Router();

// Authenticated user seller application endpoints
router.get('/me/application', authenticateToken, sellerController.getMyApplication);
router.post('/apply', authenticateToken, sellerController.apply);

// Approved, active SELLER product management endpoints
const sellerGuard = [
  authenticateToken,
  authorizeRoles('SELLER'),
  sellerProductController.requireApprovedSeller,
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
  productUpload.array('images', 6),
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

module.exports = router;
