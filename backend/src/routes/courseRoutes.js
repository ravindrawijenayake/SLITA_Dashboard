const express = require('express');
const router = express.Router();
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');
const { getCourses, getCourseFinancials, createCourse, updateCourse, deleteCourse, addCourseSession, getCourseSessions } = require('../controllers/courseController');

router.get('/', authenticateToken, getCourses);
router.get('/financials', authenticateToken, getCourseFinancials);
router.post('/', authenticateToken, createCourse);
router.put('/:id', authenticateToken, updateCourse);
router.delete('/:id', authenticateToken, requireSuperAdmin, deleteCourse);
router.get('/:course_id/sessions', authenticateToken, getCourseSessions);
router.post('/:course_id/sessions', authenticateToken, addCourseSession);

module.exports = router;

