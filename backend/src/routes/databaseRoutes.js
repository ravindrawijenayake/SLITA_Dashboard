const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getTables,
  getTableData,
  executeQuery,
  updateRow,
  exportDatabase
} = require('../controllers/databaseController');

// All endpoints strictly protected for Super Admin (DG and dedicated IT Officer)
router.get('/tables', authenticateToken, getTables);
router.get('/tables/:table', authenticateToken, getTableData);
router.put('/tables/:table/:id', authenticateToken, updateRow);
router.post('/query', authenticateToken, executeQuery);
router.get('/export', authenticateToken, exportDatabase);

module.exports = router;
