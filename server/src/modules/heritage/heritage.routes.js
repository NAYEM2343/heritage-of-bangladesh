// src/modules/heritage/heritage.routes.js
const express = require('express');
const heritageController = require('./heritage.controller');
const authenticateToken = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');

const router = express.Router();

// Public read endpoints
router.get('/categories', heritageController.listCategories); // list heritage categories
router.get('/', heritageController.list); // list published records

// Admin read & status endpoints (include Draft/Archived records)
router.get('/admin/records', authenticateToken, authorizeRoles('ADMIN'), heritageController.listAdmin);
router.get('/admin/records/:id', authenticateToken, authorizeRoles('ADMIN'), heritageController.getAdminById);
router.patch('/admin/records/:id/status', authenticateToken, authorizeRoles('ADMIN'), heritageController.updateStatus);

// Public detail endpoint (must follow static subpaths like /categories and /admin/*)
router.get('/:id', heritageController.getById); // get single published record

// Admin protected endpoints
router.post('/', authenticateToken, authorizeRoles('ADMIN'), heritageController.create);
router.put('/:id', authenticateToken, authorizeRoles('ADMIN'), heritageController.update);
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN'), heritageController.remove);

module.exports = router;
