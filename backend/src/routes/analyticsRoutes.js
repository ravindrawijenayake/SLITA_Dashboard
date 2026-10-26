const express = require('express');
const router = express.Router();
const {
  getExecutiveKpis,
  getResourceAllocationAnalytics,
  getDepartmentBreakdown,
  getAuditLogs
} = require('../controllers/analyticsController');

router.get('/kpis', getExecutiveKpis);
router.get('/resource-allocation', getResourceAllocationAnalytics);
router.get('/department-breakdown', getDepartmentBreakdown);
router.get('/audit-logs', getAuditLogs);

module.exports = router;
