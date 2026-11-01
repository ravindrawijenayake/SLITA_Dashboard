const express = require('express');
const router = express.Router();
const {
  getExecutiveKpis,
  getResourceAllocationAnalytics,
  getDepartmentBreakdown,
  getAuditLogs,
  getDashboardSummary,
  getStrategicAlignment,
} = require('../controllers/analyticsController');

router.get('/kpis', getExecutiveKpis);
router.get('/resource-allocation', getResourceAllocationAnalytics);
router.get('/department-breakdown', getDepartmentBreakdown);
router.get('/audit-logs', getAuditLogs);
router.get('/summary', getDashboardSummary);
router.get('/strategic', getStrategicAlignment);

module.exports = router;
