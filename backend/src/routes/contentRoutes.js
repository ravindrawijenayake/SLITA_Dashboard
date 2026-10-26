const express = require('express');
const router = express.Router();
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');
const {
  getAllContent,
  getContentByKey,
  updateContent
} = require('../controllers/contentController');

// Public/authenticated access to institutional content
router.get('/', getAllContent);
router.get('/:key', getContentByKey);

// Super Admin strictly manages front page imagery & institutional copy
router.put('/:key', authenticateToken, requireSuperAdmin, updateContent);

module.exports = router;
