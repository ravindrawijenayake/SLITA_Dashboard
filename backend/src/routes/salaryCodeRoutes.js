const express = require('express');
const router = express.Router();
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');
const {
  getAllSalaryCodes,
  createSalaryCode,
  updateSalaryCode,
  deleteSalaryCode
} = require('../controllers/salaryCodeController');

// All staff can read active salary codes to view scales
router.get('/', authenticateToken, getAllSalaryCodes);

// Super Admin strictly manages salary codes & scales
router.post('/', authenticateToken, requireSuperAdmin, createSalaryCode);
router.put('/:id', authenticateToken, requireSuperAdmin, updateSalaryCode);
router.delete('/:id', authenticateToken, requireSuperAdmin, deleteSalaryCode);

module.exports = router;
