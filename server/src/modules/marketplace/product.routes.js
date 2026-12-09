const express = require('express');
const productController = require('./product.controller');

const router = express.Router();

router.get('/categories', productController.listCategories);
router.get('/slug/:slug', productController.getBySlug);
router.get('/', productController.list);
router.get('/:id', productController.getById);

module.exports = router;
