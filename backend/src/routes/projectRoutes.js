const express = require('express');
const router = express.Router();
const {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember
} = require('../controllers/projectController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', getAllProjects);
router.get('/:id', getProjectById);
router.post('/', authenticateToken, requireRole(['SUPER_ADMIN', 'HEAD_OF_DEPT', 'PROJECT_LEAD']), createProject);
router.put('/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'HEAD_OF_DEPT', 'PROJECT_LEAD']), updateProject);
router.delete('/:id', authenticateToken, requireRole(['SUPER_ADMIN']), deleteProject);
router.post('/:id/members', authenticateToken, requireRole(['SUPER_ADMIN', 'HEAD_OF_DEPT', 'PROJECT_LEAD']), addProjectMember);
router.delete('/:id/members/:userId', authenticateToken, requireRole(['SUPER_ADMIN', 'HEAD_OF_DEPT', 'PROJECT_LEAD']), removeProjectMember);

module.exports = router;
