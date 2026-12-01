const express = require('express');
const guideController = require('./guide.controller');

const router = express.Router();

router.get('/', guideController.list);
router.get('/:id', guideController.getById);

module.exports = router;
