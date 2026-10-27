const express = require('express');
const router = express.Router();
const {
  getAssignableSubordinates,
  getTasks,
  createTask,
  updateTaskProgress,
  createPerformanceRecord,
  getPerformanceRecords,
  createAllocation,
  respondAllocation,
  listAllocations,
  getAllocationKpis,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
} = require('../controllers/taskController');
const { authenticateToken } = require('../middleware/auth');

// All task & allocation routes require authentication
router.use(authenticateToken);

// Hierarchy-based Subordinates & Tasks
router.get('/assignable-subordinates', getAssignableSubordinates);
router.get('/', getTasks);
router.post('/', createTask);
router.put('/:id/progress', updateTaskProgress);
router.post('/performance-records', createPerformanceRecord);
router.get('/performance-records', getPerformanceRecords);

// Role-Based Task Allocations & Workflows
router.post('/allocations', createAllocation);
router.patch('/allocations/:allocationId/respond', respondAllocation);
router.get('/allocations', listAllocations);
router.get('/allocations/kpis', getAllocationKpis);

// In-App Notifications
router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
