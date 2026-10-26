const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Get all institutional classrooms and specialized laboratories
async function getClassrooms(req, res) {
  try {
    const result = await query('SELECT * FROM classrooms WHERE is_active = TRUE ORDER BY name ASC');
    return res.json(result.rows.map(r => ({
      ...r,
      facilities: r.facilities ? JSON.parse(r.facilities) : []
    })));
  } catch (err) {
    console.error('getClassrooms error:', err);
    return res.status(500).json({ error: 'Failed to retrieve classrooms: ' + err.message });
  }
}

// Create classroom (Super Admin strictly)
async function createClassroom(req, res) {
  try {
    const user = req.user;
    const { code, name, building, floor, capacity, room_type, facilities } = req.body;

    if (!code || !name) {
      return res.status(400).json({ error: 'Room Code and Room Name are required.' });
    }

    const checkCode = await query('SELECT id FROM classrooms WHERE LOWER(code) = LOWER($1)', [code.trim()]);
    if (checkCode.rows.length > 0) {
      return res.status(400).json({ error: `Room code '${code.trim().toUpperCase()}' already exists.` });
    }

    const id = `cr-${uuidv4().substring(0, 8)}`;
    const facJson = typeof facilities === 'string' ? facilities : JSON.stringify(facilities || []);

    await query(
      `INSERT INTO classrooms (id, code, name, building, floor, capacity, room_type, facilities, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
      [
        id,
        code.trim().toUpperCase(),
        name.trim(),
        building || 'Main Academic Complex',
        floor || 'Ground Floor',
        parseInt(capacity, 10) || 30,
        room_type || 'LECTURE_HALL',
        facJson
      ]
    );

    await recordAudit(user.id, 'CREATE_CLASSROOM', 'CLASSROOM', id, { code: code.toUpperCase(), name }, req.ip);

    const created = await query('SELECT * FROM classrooms WHERE id = $1', [id]);
    return res.status(201).json({
      ...created.rows[0],
      facilities: created.rows[0].facilities ? JSON.parse(created.rows[0].facilities) : []
    });
  } catch (err) {
    console.error('createClassroom error:', err);
    return res.status(500).json({ error: 'Failed to register classroom: ' + err.message });
  }
}

// Get all timetable slots with rich stakeholder joins
async function getTimetables(req, res) {
  try {
    const { schedule_type, day_of_week, course_id, lecturer_id, technologist_id, classroom_id } = req.query;

    let sql = `
      SELECT tt.*,
             c.title as course_title, c.code as course_code, c.course_type, c.level as course_level,
             d.name as department_name, d.code as department_code,
             cr.name as classroom_name, cr.code as classroom_code, cr.building as classroom_building, cr.room_type,
             lec.full_name as lecturer_name, lec.designation as lecturer_designation, lec.email as lecturer_email,
             tech.full_name as technologist_name, tech.designation as technologist_designation, tech.email as technologist_email,
             coord.full_name as coordinator_name, coord.designation as coordinator_designation, coord.email as coordinator_email
      FROM course_timetables tt
      JOIN courses c ON tt.course_id = c.id
      JOIN departments d ON c.department_id = d.id
      LEFT JOIN classrooms cr ON tt.classroom_id = cr.id
      LEFT JOIN users lec ON tt.lecturer_id = lec.id
      LEFT JOIN users tech ON tt.technologist_id = tech.id
      LEFT JOIN users coord ON tt.coordinator_id = coord.id
      WHERE 1=1
    `;
    const params = [];

    if (schedule_type) {
      params.push(schedule_type.toUpperCase());
      sql += ` AND tt.schedule_type = $${params.length}`;
    }

    if (day_of_week) {
      params.push(day_of_week.toUpperCase());
      sql += ` AND tt.day_of_week = $${params.length}`;
    }

    if (course_id) {
      params.push(course_id);
      sql += ` AND tt.course_id = $${params.length}`;
    }

    if (lecturer_id) {
      params.push(lecturer_id);
      sql += ` AND tt.lecturer_id = $${params.length}`;
    }

    if (technologist_id) {
      params.push(technologist_id);
      sql += ` AND tt.technologist_id = $${params.length}`;
    }

    if (classroom_id) {
      params.push(classroom_id);
      sql += ` AND tt.classroom_id = $${params.length}`;
    }

    sql += `
      ORDER BY 
        CASE tt.day_of_week
          WHEN 'MONDAY' THEN 1
          WHEN 'TUESDAY' THEN 2
          WHEN 'WEDNESDAY' THEN 3
          WHEN 'THURSDAY' THEN 4
          WHEN 'FRIDAY' THEN 5
          WHEN 'SATURDAY' THEN 6
          WHEN 'SUNDAY' THEN 7
          ELSE 8
        END, tt.start_time ASC
    `;

    const result = await query(sql, params);
    return res.json(result.rows);
  } catch (err) {
    console.error('getTimetables error:', err);
    return res.status(500).json({ error: 'Failed to retrieve timetables: ' + err.message });
  }
}

// Create new timetable slot (Training Officer / HoD / Super Admin)
async function createTimetableSlot(req, res) {
  try {
    const user = req.user;
    const {
      course_id,
      schedule_type,
      day_of_week,
      start_time,
      end_time,
      classroom_id,
      lecturer_id,
      technologist_id,
      coordinator_id,
      topic,
      batch_number,
      recurring
    } = req.body;

    if (!course_id || !day_of_week || !start_time || !end_time) {
      return res.status(400).json({ error: 'Course, Day of Week, Start Time, and End Time are required.' });
    }

    // Role check: Training Officer, HoD, Director, Super Admin
    const allowedRoles = ['SUPER_ADMIN', 'CHAIRMAN', 'EXECUTIVE_DIRECTOR', 'HEAD_OF_DEPT', 'SENIOR_STAFF', 'OFFICER'];
    if (!allowedRoles.includes(user.role_name)) {
      return res.status(403).json({ error: 'Allocating timetable slots requires Training Officer or Super Admin authority.' });
    }

    // Collision Check 1: Classroom availability at the same time
    if (classroom_id) {
      const roomCollision = await query(
        `SELECT tt.*, c.title as course_title
         FROM course_timetables tt
         JOIN courses c ON tt.course_id = c.id
         WHERE tt.classroom_id = $1
           AND tt.day_of_week = $2
           AND tt.status != 'CANCELLED'
           AND (($3 >= tt.start_time AND $3 < tt.end_time) OR ($4 > tt.start_time AND $4 <= tt.end_time) OR ($3 <= tt.start_time AND $4 >= tt.end_time))`,
        [classroom_id, day_of_week.toUpperCase(), start_time, end_time]
      );

      if (roomCollision.rows.length > 0) {
        const conflict = roomCollision.rows[0];
        return res.status(409).json({
          error: `Classroom conflict: Room is already booked for '${conflict.course_title}' on ${day_of_week} from ${conflict.start_time} to ${conflict.end_time}.`
        });
      }
    }

    // Collision Check 2: Lecturer availability
    if (lecturer_id) {
      const lecCollision = await query(
        `SELECT tt.*, c.title as course_title
         FROM course_timetables tt
         JOIN courses c ON tt.course_id = c.id
         WHERE tt.lecturer_id = $1
           AND tt.day_of_week = $2
           AND tt.status != 'CANCELLED'
           AND (($3 >= tt.start_time AND $3 < tt.end_time) OR ($4 > tt.start_time AND $4 <= tt.end_time) OR ($3 <= tt.start_time AND $4 >= tt.end_time))`,
        [lecturer_id, day_of_week.toUpperCase(), start_time, end_time]
      );

      if (lecCollision.rows.length > 0) {
        const conflict = lecCollision.rows[0];
        return res.status(409).json({
          error: `Lecturer schedule conflict: Faculty member is already assigned to '${conflict.course_title}' on ${day_of_week} from ${conflict.start_time} to ${conflict.end_time}.`
        });
      }
    }

    // Auto-detect schedule type if not specified
    const isWeekend = ['SATURDAY', 'SUNDAY'].includes(day_of_week.toUpperCase());
    const resolvedScheduleType = schedule_type ? schedule_type.toUpperCase() : (isWeekend ? 'WEEKEND' : 'WEEKDAY');

    const id = `tt-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO course_timetables (
        id, course_id, schedule_type, day_of_week, start_time, end_time,
        classroom_id, lecturer_id, technologist_id, coordinator_id, topic,
        batch_number, recurring, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'SCHEDULED')`,
      [
        id,
        course_id,
        resolvedScheduleType,
        day_of_week.toUpperCase(),
        start_time,
        end_time,
        classroom_id || null,
        lecturer_id || null,
        technologist_id || null,
        coordinator_id || user.id,
        topic ? topic.trim() : null,
        batch_number || 'Batch 01',
        recurring !== undefined ? Boolean(recurring) : true
      ]
    );

    await recordAudit(user.id, 'ALLOCATE_TIMETABLE_SLOT', 'TIMETABLE', id, { course_id, day_of_week, start_time, end_time }, req.ip);

    const created = await query(
      `SELECT tt.*, c.title as course_title, c.code as course_code,
              cr.name as classroom_name, lec.full_name as lecturer_name,
              tech.full_name as technologist_name, coord.full_name as coordinator_name
       FROM course_timetables tt
       JOIN courses c ON tt.course_id = c.id
       LEFT JOIN classrooms cr ON tt.classroom_id = cr.id
       LEFT JOIN users lec ON tt.lecturer_id = lec.id
       LEFT JOIN users tech ON tt.technologist_id = tech.id
       LEFT JOIN users coord ON tt.coordinator_id = coord.id
       WHERE tt.id = $1`,
      [id]
    );

    return res.status(201).json(created.rows[0]);
  } catch (err) {
    console.error('createTimetableSlot error:', err);
    return res.status(500).json({ error: 'Failed to create timetable slot: ' + err.message });
  }
}

// Update timetable slot
async function updateTimetableSlot(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const {
      schedule_type,
      day_of_week,
      start_time,
      end_time,
      classroom_id,
      lecturer_id,
      technologist_id,
      coordinator_id,
      topic,
      batch_number,
      recurring,
      status
    } = req.body;

    const existing = await query('SELECT * FROM course_timetables WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Timetable slot not found.' });
    }

    const cur = existing.rows[0];
    const updatedDay = day_of_week ? day_of_week.toUpperCase() : cur.day_of_week;
    const updatedStart = start_time || cur.start_time;
    const updatedEnd = end_time || cur.end_time;
    const updatedRoom = classroom_id !== undefined ? (classroom_id || null) : cur.classroom_id;
    const updatedLec = lecturer_id !== undefined ? (lecturer_id || null) : cur.lecturer_id;
    const updatedTech = technologist_id !== undefined ? (technologist_id || null) : cur.technologist_id;
    const updatedCoord = coordinator_id !== undefined ? (coordinator_id || null) : cur.coordinator_id;
    const updatedTopic = topic !== undefined ? topic : cur.topic;
    const updatedBatch = batch_number !== undefined ? batch_number : cur.batch_number;
    const updatedRecurring = recurring !== undefined ? Boolean(recurring) : cur.recurring;
    const updatedStatus = status || cur.status;

    const isWeekend = ['SATURDAY', 'SUNDAY'].includes(updatedDay);
    const updatedSchedType = schedule_type ? schedule_type.toUpperCase() : (isWeekend ? 'WEEKEND' : 'WEEKDAY');

    await query(
      `UPDATE course_timetables
       SET schedule_type = $1, day_of_week = $2, start_time = $3, end_time = $4,
           classroom_id = $5, lecturer_id = $6, technologist_id = $7, coordinator_id = $8,
           topic = $9, batch_number = $10, recurring = $11, status = $12, updated_at = CURRENT_TIMESTAMP
       WHERE id = $13`,
      [
        updatedSchedType,
        updatedDay,
        updatedStart,
        updatedEnd,
        updatedRoom,
        updatedLec,
        updatedTech,
        updatedCoord,
        updatedTopic,
        updatedBatch,
        updatedRecurring,
        updatedStatus,
        id
      ]
    );

    await recordAudit(user.id, 'UPDATE_TIMETABLE_SLOT', 'TIMETABLE', id, { day: updatedDay, status: updatedStatus }, req.ip);

    const updated = await query(
      `SELECT tt.*, c.title as course_title, c.code as course_code,
              cr.name as classroom_name, lec.full_name as lecturer_name,
              tech.full_name as technologist_name, coord.full_name as coordinator_name
       FROM course_timetables tt
       JOIN courses c ON tt.course_id = c.id
       LEFT JOIN classrooms cr ON tt.classroom_id = cr.id
       LEFT JOIN users lec ON tt.lecturer_id = lec.id
       LEFT JOIN users tech ON tt.technologist_id = tech.id
       LEFT JOIN users coord ON tt.coordinator_id = coord.id
       WHERE tt.id = $1`,
      [id]
    );

    return res.json(updated.rows[0]);
  } catch (err) {
    console.error('updateTimetableSlot error:', err);
    return res.status(500).json({ error: 'Failed to update timetable slot: ' + err.message });
  }
}

// Delete timetable slot
async function deleteTimetableSlot(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const existing = await query('SELECT * FROM course_timetables WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Timetable slot not found.' });
    }

    await query('DELETE FROM course_timetables WHERE id = $1', [id]);
    await recordAudit(user.id, 'DELETE_TIMETABLE_SLOT', 'TIMETABLE', id, {}, req.ip);

    return res.json({ message: 'Timetable allocation removed successfully.' });
  } catch (err) {
    console.error('deleteTimetableSlot error:', err);
    return res.status(500).json({ error: 'Failed to remove timetable slot: ' + err.message });
  }
}

// Comprehensive Academic Calendar Overview (Weekly, Monthly, Annual)
async function getCalendarOverview(req, res) {
  try {
    const { period, year } = req.query; // 'weekly' | 'monthly' | 'annually'
    const targetYear = year || new Date().getFullYear().toString();

    // 1. Get all scheduled timetable slots
    const timetablesRes = await query(`
      SELECT tt.*, c.title as course_title, c.code as course_code, c.course_type, c.duration_hours,
             cr.name as classroom_name, cr.code as classroom_code,
             lec.full_name as lecturer_name, tech.full_name as technologist_name, coord.full_name as coordinator_name,
             d.name as department_name, d.code as department_code
      FROM course_timetables tt
      JOIN courses c ON tt.course_id = c.id
      JOIN departments d ON c.department_id = d.id
      LEFT JOIN classrooms cr ON tt.classroom_id = cr.id
      LEFT JOIN users lec ON tt.lecturer_id = lec.id
      LEFT JOIN users tech ON tt.technologist_id = tech.id
      LEFT JOIN users coord ON tt.coordinator_id = coord.id
      WHERE tt.status != 'CANCELLED'
      ORDER BY tt.start_time ASC
    `);

    // 2. Get all courses with dates for annual roadmap
    const coursesRes = await query(`
      SELECT c.*, d.name as department_name, u.full_name as coordinator_name
      FROM courses c
      JOIN departments d ON c.department_id = d.id
      JOIN users u ON c.coordinator_id = u.id
      ORDER BY c.start_date ASC
    `);

    // 3. Aggregate weekly breakdown (Monday - Sunday)
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    const weeklyGrid = {};
    for (const d of days) {
      weeklyGrid[d] = timetablesRes.rows.filter(r => r.day_of_week === d);
    }

    // 4. Summaries by stakeholder (Faculty Teaching Hours, Technologist Lab Hours, Room Utilizations)
    const facultyHours = {};
    const roomUtilization = {};

    for (const slot of timetablesRes.rows) {
      if (slot.lecturer_id) {
        const name = slot.lecturer_name || 'Assigned Faculty';
        facultyHours[name] = (facultyHours[name] || 0) + 4; // average slot length approx 4 hrs
      }
      if (slot.classroom_id) {
        const room = slot.classroom_name || 'Room';
        roomUtilization[room] = (roomUtilization[room] || 0) + 1;
      }
    }

    return res.json({
      period: period || 'weekly',
      year: targetYear,
      weeklyGrid,
      weekdaySlots: timetablesRes.rows.filter(r => r.schedule_type === 'WEEKDAY'),
      weekendSlots: timetablesRes.rows.filter(r => r.schedule_type === 'WEEKEND'),
      annualCourses: coursesRes.rows,
      metrics: {
        totalAllocatedSlots: timetablesRes.rows.length,
        weekdayCount: timetablesRes.rows.filter(r => r.schedule_type === 'WEEKDAY').length,
        weekendCount: timetablesRes.rows.filter(r => r.schedule_type === 'WEEKEND').length,
        facultyLoads: facultyHours,
        roomUtilizations: roomUtilization
      }
    });
  } catch (err) {
    console.error('getCalendarOverview error:', err);
    return res.status(500).json({ error: 'Failed to generate calendar overview: ' + err.message });
  }
}

module.exports = {
  getClassrooms,
  createClassroom,
  getTimetables,
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
  getCalendarOverview
};
