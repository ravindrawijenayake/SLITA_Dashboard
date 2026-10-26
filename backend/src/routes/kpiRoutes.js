const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getKpis, getKpiRanking, createKpi, updateKpiAchievement } = require('../controllers/kpiController');

router.get('/', authenticateToken, getKpis);
router.get('/ranking', authenticateToken, getKpiRanking);
router.post('/', authenticateToken, createKpi);
router.put('/:id', authenticateToken, updateKpiAchievement);

module.exports = router;
