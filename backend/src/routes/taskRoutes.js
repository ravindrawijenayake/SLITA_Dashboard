const express = require('express');
const router = express.Router();
const {
  getAssignableSubordinates,
  getTasks,
  createTask,
  updateTaskProgress,
  createPerformanceRecord,
  getPerformanceRecords
} = require('../controllers/taskController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/assignable-subordinates', getAssignableSubordinates);
router.get('/', getTasks);
router.post('/', createTask);
router.put('/:id/progress', updateTaskProgress);
router.post('/performance-records', createPerformanceRecord);
router.get('/performance-records', getPerformanceRecords);

module.exports = router;
