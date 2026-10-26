const express = require('express');
const router = express.Router();
const {
  getOfficerReport,
  getDepartmentReport,
  getInstitutionalReport
} = require('../controllers/reportController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'SLITA Institutional Reporting System',
    endpoints: ['/officer/:userId', '/department/:deptId', '/institutional']
  });
});
router.get('/officer/:userId', getOfficerReport);
router.get('/department/:deptId', getDepartmentReport);
router.get('/institutional', getInstitutionalReport);

module.exports = router;
