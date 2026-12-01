const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const visitedController = require('./visited.controller');

const router = express.Router();

// All visited-district endpoints require authentication
router.use(authenticateToken);

router.get('/', visitedController.list);
router.post('/', visitedController.add);
router.delete('/:districtId', visitedController.remove);

module.exports = router;
