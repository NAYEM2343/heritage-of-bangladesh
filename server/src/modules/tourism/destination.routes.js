const express = require('express');
const destinationController = require('./destination.controller');

const router = express.Router();

router.get('/categories', destinationController.listCategories);
router.get('/slug/:slug', destinationController.getBySlug);
router.get('/', destinationController.list);
router.get('/:id', destinationController.getById);

module.exports = router;
