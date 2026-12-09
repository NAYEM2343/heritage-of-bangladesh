const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const orderController = require('./order.controller');

const router = express.Router();

router.use(authenticateToken);

router.post('/', orderController.createOrder);
router.get('/', orderController.listOrders);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/cancel', orderController.cancelOrder);

module.exports = router;
