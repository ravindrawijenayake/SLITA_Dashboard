const express = require('express');
const router = express.Router();
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');
const {
  getClassrooms,
  createClassroom,
  getTimetables,
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
  getCalendarOverview
} = require('../controllers/timetableController');

// All authenticated staff can view classrooms and academic timetables
router.get('/classrooms', authenticateToken, getClassrooms);
router.get('/', authenticateToken, getTimetables);
router.get('/calendar', authenticateToken, getCalendarOverview);

// Classrooms registration strictly Super Admin
router.post('/classrooms', authenticateToken, requireSuperAdmin, createClassroom);

// Timetable creation & allocation: Training Officers, HoDs, Super Admins
router.post('/', authenticateToken, createTimetableSlot);
router.put('/:id', authenticateToken, updateTimetableSlot);
router.delete('/:id', authenticateToken, deleteTimetableSlot);

module.exports = router;
