const express = require('express');
const router = express.Router();
const {
  getAllSections,
  createSection,
  updateSection,
  deleteSection
} = require('../controllers/sectionController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', getAllSections);
router.post('/', authenticateToken, requireRole(['SUPER_ADMIN']), createSection);
router.put('/:id', authenticateToken, requireRole(['SUPER_ADMIN']), updateSection);
router.delete('/:id', authenticateToken, requireRole(['SUPER_ADMIN']), deleteSection);

module.exports = router;
