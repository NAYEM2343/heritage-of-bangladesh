const express = require('express');
const authenticateToken = require('../../middleware/auth.middleware');
const postController = require('./post.controller');

const router = express.Router();

// Public post & comment read endpoints (APPROVED posts only)
router.get('/', postController.list);
router.get('/:id', postController.getById);
router.get('/:id/comments', postController.listComments);

// Authenticated post CRUD (owner-scoped for updates/deletes)
router.post('/', authenticateToken, postController.create);
router.put('/:id', authenticateToken, postController.update);
router.delete('/:id', authenticateToken, postController.remove);

// Authenticated comments
router.post('/:id/comments', authenticateToken, postController.addComment);
router.delete('/:id/comments/:commentId', authenticateToken, postController.removeComment);

// Authenticated likes
router.post('/:id/like', authenticateToken, postController.like);
router.delete('/:id/like', authenticateToken, postController.unlike);

module.exports = router;
