const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const sellerController = require('./seller.controller');

const router = express.Router();

router.get('/me/application', authenticateToken, sellerController.getMyApplication);
router.post('/apply', authenticateToken, sellerController.apply);

module.exports = router;
