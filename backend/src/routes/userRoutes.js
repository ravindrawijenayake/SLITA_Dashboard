const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  deleteUser,
  getAllRoles
} = require('../controllers/userController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/roles', getAllRoles);
router.get('/', getAllUsers);
router.get('/:id', getUserById);
router.post('/', authenticateToken, requireRole(['SUPER_ADMIN']), createUser);
router.put('/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'HEAD_OF_DEPT']), updateUser);
router.patch('/:id/role', authenticateToken, requireRole(['SUPER_ADMIN']), updateUserRole);
router.delete('/:id', authenticateToken, requireRole(['SUPER_ADMIN']), deleteUser);

module.exports = router;
