// src/modules/heritage/heritage.routes.js
const express = require('express');
const heritageController = require('./heritage.controller');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');

const router = express.Router();

// Public read endpoints (no auth required for simplicity, but can be kept auth if desired)
router.get('/', heritageController.list); // list published records

router.get('/:id', heritageController.getById); // get single published record

// Admin protected endpoints
router.post('/', authenticateToken, authorizeRoles('ADMIN'), heritageController.create);
router.put('/:id', authenticateToken, authorizeRoles('ADMIN'), heritageController.update);
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN'), heritageController.remove);

module.exports = router;
