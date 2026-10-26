const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Get all courses (filtered by user role/hierarchy)
async function getCourses(req, res) {
  try {
    const user = req.user;
    const { status, department_id } = req.query;

    let sql = `
      SELECT c.*,
             u.full_name as coordinator_name, u.designation as coordinator_designation, u.email as coordinator_email,
             d.name as department_name, d.code as department_code,
             w.name as wing_name,
             COUNT(DISTINCT cs.id) as sessions_delivered,
             COALESCE(SUM(cs.hours_delivered), 0) as total_hours_delivered,
             CASE 
               WHEN c.duration_hours > 0 
               THEN ROUND((COALESCE(SUM(cs.hours_delivered), 0) / c.duration_hours) * 100, 1)
               ELSE 0
             END as progress_percentage
      FROM courses c
      JOIN users u ON c.coordinator_id = u.id
      JOIN departments d ON c.department_id = d.id
      LEFT JOIN wings w ON d.wing_id = w.id
      LEFT JOIN course_sessions cs ON cs.course_id = c.id
    `;

    const params = [];
    const conditions = [];

    // Role-based visibility
    if (user.role_name !== 'SUPER_ADMIN' && user.role_name !== 'CHAIRMAN') {
      if (user.role_name === 'EXECUTIVE_DIRECTOR') {
        conditions.push(`d.wing_id = $${params.length + 1}`);
        params.push(user.wing_id);
      } else if (user.role_name === 'HEAD_OF_DEPT') {
        conditions.push(`c.department_id = $${params.length + 1}`);
        params.push(user.department_id);
      } else {
        // Technical/academic staff see own courses + dept
        conditions.push(`(c.coordinator_id = $${params.length + 1} OR c.department_id = $${params.length + 2})`);
        params.push(user.id, user.department_id);
      }
    }

    if (status) {
      conditions.push(`c.status = $${params.length + 1}`);
      params.push(status);
    }

    if (department_id) {
      conditions.push(`c.department_id = $${params.length + 1}`);
      params.push(department_id);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' GROUP BY c.id, u.full_name, u.designation, u.email, d.name, d.code, w.name ORDER BY c.status DESC, c.start_date DESC';

    const result = await query(sql, params);
    return res.json(result.rows.map(r => ({
      ...r,
      progress_percentage: parseFloat(r.progress_percentage || 0),
      sessions_delivered: parseInt(r.sessions_delivered || 0),
      total_hours_delivered: parseFloat(r.total_hours_delivered || 0)
    })));
  } catch (err) {
    console.error('getCourses error:', err);
    return res.status(500).json({ error: 'Failed to fetch courses' });
  }
}

// Get course financial summary (for Accounts division + management)
async function getCourseFinancials(req, res) {
  try {
    const user = req.user;

    // Accounts division and above can see financial data
    const canView = user.role_name === 'SUPER_ADMIN' || user.role_name === 'CHAIRMAN' ||
      user.role_name === 'EXECUTIVE_DIRECTOR' || user.role_name === 'HEAD_OF_DEPT' ||
      user.department_id === 'dept-accounts';

    if (!canView) {
      return res.status(403).json({ error: 'Financial data access restricted to Accounts division and management.' });
    }

    const result = await query(`
      SELECT 
        d.id as department_id,
        d.name as department_name,
        d.code as department_code,
        w.name as wing_name,
        u.full_name as coordinator_name,
        u.designation as coordinator_designation,
        COUNT(c.id) as total_courses,
        COUNT(CASE WHEN c.status = 'ACTIVE' THEN 1 END) as active_courses,
        COUNT(CASE WHEN c.status = 'COMPLETED' THEN 1 END) as completed_courses,
        COALESCE(SUM(c.enrolled_participants), 0) as total_enrolled,
        COALESCE(SUM(c.total_revenue), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN c.status = 'ACTIVE' THEN c.total_revenue ELSE 0 END), 0) as active_revenue
      FROM courses c
      JOIN users u ON c.coordinator_id = u.id
      JOIN departments d ON c.department_id = d.id
      LEFT JOIN wings w ON d.wing_id = w.id
      GROUP BY d.id, d.name, d.code, w.name, u.full_name, u.designation
      ORDER BY total_revenue DESC
    `);

    const totals = await query(`
      SELECT 
        COUNT(*) as total_courses,
        COALESCE(SUM(enrolled_participants), 0) as total_enrolled,
        COALESCE(SUM(total_revenue), 0) as grand_total_revenue,
        COALESCE(SUM(CASE WHEN status = 'ACTIVE' THEN total_revenue ELSE 0 END), 0) as active_revenue
      FROM courses
    `);

    return res.json({
      by_coordinator: result.rows,
      totals: totals.rows[0]
    });
  } catch (err) {
    console.error('getCourseFinancials error:', err);
    return res.status(500).json({ error: 'Failed to fetch course financials' });
  }
}

// Create a new course (HoDs and technical staff in Training/Tech wing)
async function createCourse(req, res) {
  try {
    const user = req.user;
    const { title, description, course_type, category, code: userCode, level, duration_hours, max_participants, target_students,
      fee_per_participant, fee_per_student, start_date, end_date, venue, department_id, coordinator_id } = req.body;

    const resolvedType = course_type || category;
    if (!title || !resolvedType || !duration_hours) {
      return res.status(400).json({ error: 'title, course_type (or category), and duration_hours are required.' });
    }

    // Allowed roles: HoD+, or Technical/Academic staff
    const allowed = ['SUPER_ADMIN', 'CHAIRMAN', 'EXECUTIVE_DIRECTOR', 'HEAD_OF_DEPT', 'SENIOR_STAFF', 'OFFICER'];
    if (!allowed.includes(user.role_name)) {
      return res.status(403).json({ error: 'Course creation requires at least Officer-level authority.' });
    }

    const courseId = `crs-${uuidv4().substring(0, 8)}`;
    const deptId = department_id || user.department_id;
    const coordId = coordinator_id || user.id;

    // Generate or use provided code
    const codeBase = title.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 10).toUpperCase();
    const code = userCode ? userCode.trim().toUpperCase() : `CRS-${codeBase}-${Date.now().toString().slice(-4)}`;

    await query(
      `INSERT INTO courses (id, code, title, description, coordinator_id, department_id, course_type, level, duration_hours, max_participants, fee_per_participant, status, start_date, end_date, venue)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PLANNED', $12, $13, $14)`,
      [courseId, code, title.trim(), description, coordId, deptId, resolvedType,
       level || 'INTERMEDIATE', parseInt(duration_hours), parseInt(max_participants || target_students || 30),
       parseFloat(fee_per_participant || fee_per_student || 0), start_date || null, end_date || null, venue || null]
    );

    await recordAudit(user.id, 'COURSE_CREATED', 'COURSE', courseId, { title, course_type: resolvedType, department_id: deptId }, req.ip);

    const created = await query(
      `SELECT c.*, u.full_name as coordinator_name, d.name as department_name
       FROM courses c JOIN users u ON c.coordinator_id = u.id JOIN departments d ON c.department_id = d.id
       WHERE c.id = $1`, [courseId]
    );

    return res.status(201).json(created.rows[0]);
  } catch (err) {
    console.error('createCourse error:', err);
    return res.status(500).json({ error: 'Failed to create course: ' + err.message });
  }
}

// Update course status/progress and full metadata
async function updateCourse(req, res) {
  try {
    const { id } = req.params;
    const {
      code,
      title,
      description,
      coordinator_id,
      department_id,
      course_type,
      category,
      level,
      duration_hours,
      max_participants,
      target_students,
      enrolled_participants,
      enrolled_count,
      fee_per_participant,
      fee_per_student,
      total_revenue,
      status,
      start_date,
      end_date,
      venue
    } = req.body;
    const user = req.user;

    const courseRes = await query('SELECT * FROM courses WHERE id = $1', [id]);
    if (courseRes.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
    const course = courseRes.rows[0];

    // Must be coordinator, HoD of dept, supervisor, or super admin
    const canUpdate = user.id === course.coordinator_id || user.role_name === 'SUPER_ADMIN' ||
      user.role_name === 'CHAIRMAN' || user.role_name === 'EXECUTIVE_DIRECTOR' ||
      (user.role_name === 'HEAD_OF_DEPT' && user.department_id === course.department_id);

    if (!canUpdate) return res.status(403).json({ error: 'Insufficient authority to update this course.' });

    const updates = [];
    const params = [];

    if (code !== undefined) {
      const codeTrimmed = String(code).trim().toUpperCase();
      const codeCheck = await query('SELECT id FROM courses WHERE LOWER(code) = LOWER($1) AND id != $2', [codeTrimmed, id]);
      if (codeCheck.rows.length > 0) {
        return res.status(400).json({ error: `Course code '${codeTrimmed}' is already in use.` });
      }
      updates.push(`code = $${params.length + 1}`);
      params.push(codeTrimmed);
    }
    if (title !== undefined) { updates.push(`title = $${params.length + 1}`); params.push(String(title).trim()); }
    if (description !== undefined) { updates.push(`description = $${params.length + 1}`); params.push(description || null); }
    if (coordinator_id !== undefined) { updates.push(`coordinator_id = $${params.length + 1}`); params.push(coordinator_id || null); }
    if (department_id !== undefined) { updates.push(`department_id = $${params.length + 1}`); params.push(department_id || null); }
    
    const resolvedType = course_type !== undefined ? course_type : category;
    if (resolvedType !== undefined) { updates.push(`course_type = $${params.length + 1}`); params.push(resolvedType); }

    if (level !== undefined) { updates.push(`level = $${params.length + 1}`); params.push(level); }
    if (duration_hours !== undefined) { updates.push(`duration_hours = $${params.length + 1}`); params.push(parseInt(duration_hours, 10) || 0); }

    const resolvedMax = max_participants !== undefined ? max_participants : target_students;
    if (resolvedMax !== undefined) { updates.push(`max_participants = $${params.length + 1}`); params.push(parseInt(resolvedMax, 10) || 30); }

    const resolvedEnrolled = enrolled_participants !== undefined ? enrolled_participants : enrolled_count;
    if (resolvedEnrolled !== undefined) { updates.push(`enrolled_participants = $${params.length + 1}`); params.push(parseInt(resolvedEnrolled, 10) || 0); }

    const resolvedFee = fee_per_participant !== undefined ? fee_per_participant : fee_per_student;
    if (resolvedFee !== undefined) { updates.push(`fee_per_participant = $${params.length + 1}`); params.push(parseFloat(resolvedFee) || 0.00); }

    if (total_revenue !== undefined) { updates.push(`total_revenue = $${params.length + 1}`); params.push(parseFloat(total_revenue) || 0.00); }
    if (status !== undefined) { updates.push(`status = $${params.length + 1}`); params.push(status); }
    if (start_date !== undefined) { updates.push(`start_date = $${params.length + 1}`); params.push(start_date ? start_date.slice(0, 10) : null); }
    if (end_date !== undefined) { updates.push(`end_date = $${params.length + 1}`); params.push(end_date ? end_date.slice(0, 10) : null); }
    if (venue !== undefined) { updates.push(`venue = $${params.length + 1}`); params.push(venue || null); }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    if (updates.length > 1) {
      params.push(id);
      await query(`UPDATE courses SET ${updates.join(', ')} WHERE id = $${params.length}`, params);
    }

    await recordAudit(user.id, 'COURSE_UPDATED', 'COURSE', id, { title, status, enrolled_participants: resolvedEnrolled }, req.ip);

    const updatedResult = await query(
      `SELECT c.*, u.full_name as coordinator_name, d.name as department_name
       FROM courses c
       JOIN users u ON c.coordinator_id = u.id
       JOIN departments d ON c.department_id = d.id
       WHERE c.id = $1`,
      [id]
    );

    return res.json({ message: 'Course updated successfully', course: updatedResult.rows[0] });
  } catch (err) {
    console.error('updateCourse error:', err);
    return res.status(500).json({ error: 'Failed to update course: ' + err.message });
  }
}

// Delete course (strictly Super Admin)
async function deleteCourse(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const courseRes = await query('SELECT * FROM courses WHERE id = $1', [id]);
    if (courseRes.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
    const course = courseRes.rows[0];

    // Strictly Super Admin
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only Super Administrators can delete courses.' });
    }

    await query('DELETE FROM course_sessions WHERE course_id = $1', [id]);
    await query('DELETE FROM courses WHERE id = $1', [id]);

    await recordAudit(user.id, 'COURSE_DELETED', 'COURSE', id, { title: course.title, code: course.code }, req.ip);
    return res.json({ message: `Course '${course.title}' deleted successfully` });
  } catch (err) {
    console.error('deleteCourse error:', err);
    return res.status(500).json({ error: 'Failed to delete course: ' + err.message });
  }
}

// Add a course session (coordinator marks progress)
async function addCourseSession(req, res) {
  try {
    const { course_id } = req.params;
    const { session_date, topic, topics_covered, hours_delivered, attendance_count, notes } = req.body;
    const user = req.user;

    const resolvedTopic = topic || topics_covered;
    if (!session_date || !resolvedTopic || !hours_delivered) {
      return res.status(400).json({ error: 'session_date, topic (or topics_covered), and hours_delivered are required.' });
    }

    const courseRes = await query('SELECT * FROM courses WHERE id = $1', [course_id]);
    if (courseRes.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
    const course = courseRes.rows[0];

    // Must be coordinator, HoD, or super admin
    const canAdd = user.id === course.coordinator_id || user.role_name === 'SUPER_ADMIN' ||
      user.role_name === 'EXECUTIVE_DIRECTOR' ||
      (user.role_name === 'HEAD_OF_DEPT' && user.department_id === course.department_id);

    if (!canAdd) return res.status(403).json({ error: 'Only the course coordinator or HoD can mark session progress.' });

    // Get next session number
    const lastSession = await query('SELECT MAX(session_number) as max_num FROM course_sessions WHERE course_id = $1', [course_id]);
    const sessionNum = (parseInt(lastSession.rows[0].max_num || 0)) + 1;

    const sessionId = `ses-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO course_sessions (id, course_id, session_date, session_number, topic, hours_delivered, attendance_count, notes, marked_by_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [sessionId, course_id, session_date, sessionNum, resolvedTopic.trim(),
       parseFloat(hours_delivered), parseInt(attendance_count || 0), notes || null, user.id]
    );

    await recordAudit(user.id, 'SESSION_MARKED', 'COURSE_SESSION', sessionId, { course_id, topic: resolvedTopic, hours_delivered }, req.ip);
    return res.status(201).json({ message: 'Session marked successfully', session_id: sessionId, session_number: sessionNum, hours_delivered: parseFloat(hours_delivered), topic: resolvedTopic });
  } catch (err) {
    console.error('addCourseSession error:', err);
    return res.status(500).json({ error: 'Failed to add course session' });
  }
}

// Get sessions for a course
async function getCourseSessions(req, res) {
  try {
    const { course_id } = req.params;
    const result = await query(`
      SELECT cs.*, u.full_name as marked_by_name
      FROM course_sessions cs
      LEFT JOIN users u ON cs.marked_by_id = u.id
      WHERE cs.course_id = $1
      ORDER BY cs.session_number ASC
    `, [course_id]);
    return res.json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch course sessions' });
  }
}

module.exports = { getCourses, getCourseFinancials, createCourse, updateCourse, deleteCourse, addCourseSession, getCourseSessions };
