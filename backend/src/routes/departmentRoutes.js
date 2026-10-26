const express = require('express');
const router = express.Router();
const {
  getAllWings,
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment
} = require('../controllers/departmentController');
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');

router.get('/wings', getAllWings);
router.get('/', getAllDepartments);
router.get('/:id', getDepartmentById);
router.post('/', authenticateToken, requireSuperAdmin, createDepartment);
router.put('/:id', authenticateToken, requireSuperAdmin, updateDepartment);
router.delete('/:id', authenticateToken, requireSuperAdmin, deleteDepartment);

module.exports = router;
