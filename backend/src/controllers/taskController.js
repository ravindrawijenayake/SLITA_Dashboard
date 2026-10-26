const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Helper to determine if target user is subordinate to requester
async function isSubordinate(requester, targetUserId) {
  // DG and Chairman have universal supervisory authority
  if (requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 9) {
    return true;
  }

  // Self is not subordinate for assignment
  if (requester.id === targetUserId) {
    return false;
  }

  const targetRes = await query(
    `SELECT id, rank_level, department_id, wing_id, reports_to_id FROM users WHERE id = $1`,
    [targetUserId]
  );

  if (targetRes.rows.length === 0) return false;
  const target = targetRes.rows[0];

  // Must have strictly lower rank
  if (target.rank_level >= requester.rank_level) {
    return false;
  }

  // Direct report
  if (target.reports_to_id === requester.id) {
    return true;
  }

  // Executive Director (DO, DTT, Dean) supervising whole wing
  if (requester.role_name === 'EXECUTIVE_DIRECTOR' && requester.wing_id && requester.wing_id === target.wing_id) {
    return true;
  }

  // HoD supervising their department
  if (requester.role_name === 'HEAD_OF_DEPT' && requester.department_id && requester.department_id === target.department_id) {
    return true;
  }

  // Same department and lower rank
  if (requester.department_id && requester.department_id === target.department_id && target.rank_level < requester.rank_level) {
    return true;
  }

  return false;
}

// 1. Get eligible subordinates that requester can assign tasks to
async function getAssignableSubordinates(req, res) {
  try {
    const requester = req.user;
    let sql = `
      SELECT u.id, u.employee_id, u.full_name, u.email, u.designation,
             u.salary_cadre, u.rank_level, u.department_id, u.wing_id,
             d.name as department_name, w.name as wing_name
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN wings w ON u.wing_id = w.id
      WHERE u.status = 'ACTIVE' AND u.id != $1
    `;
    const params = [requester.id];

    if (requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 9) {
      // DG and Chairman can assign to any active personnel
    } else if (requester.role_name === 'EXECUTIVE_DIRECTOR' && requester.wing_id) {
      params.push(requester.wing_id);
      params.push(requester.rank_level);
      sql += ` AND u.wing_id = $${params.length - 1} AND u.rank_level < $${params.length}`;
    } else if (requester.role_name === 'HEAD_OF_DEPT' && requester.department_id) {
      params.push(requester.department_id);
      params.push(requester.rank_level);
      sql += ` AND u.department_id = $${params.length - 1} AND u.rank_level < $${params.length}`;
    } else {
      // Senior officers can assign to direct reports or department staff with lower rank
      params.push(requester.id);
      params.push(requester.rank_level);
      sql += ` AND (u.reports_to_id = $${params.length - 1} OR (u.department_id = '${requester.department_id}' AND u.rank_level < $${params.length}))`;
    }

    sql += ` ORDER BY u.rank_level DESC, u.full_name ASC`;
    const subordinates = await query(sql, params);
    return res.json(subordinates.rows);
  } catch (err) {
    console.error('getAssignableSubordinates error:', err);
    return res.status(500).json({ error: 'Failed to fetch assignable subordinates' });
  }
}

// 2. Get Tasks (either assigned to user, assigned by user, or department tasks)
async function getTasks(req, res) {
  try {
    const requester = req.user;
    const { scope, department_id, status } = req.query;

    let sql = `
      SELECT t.*,
             assignee.full_name as assignee_name, assignee.designation as assignee_designation,
             assignee.email as assignee_email, assignee.rank_level as assignee_rank,
             assigner.full_name as assigner_name, assigner.designation as assigner_designation,
             d.name as department_name, d.code as department_code
      FROM tasks t
      JOIN users assignee ON t.assigned_to_id = assignee.id
      JOIN users assigner ON t.assigned_by_id = assigner.id
      LEFT JOIN departments d ON t.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (scope === 'my_tasks') {
      // Tasks assigned directly to the logged-in officer
      params.push(requester.id);
      sql += ` AND t.assigned_to_id = $${params.length}`;
    } else if (scope === 'assigned_by_me') {
      // Tasks this supervisor has assigned to subordinates
      params.push(requester.id);
      sql += ` AND t.assigned_by_id = $${params.length}`;
    } else if (scope === 'department' && requester.department_id) {
      // Department-wide tasks
      params.push(requester.department_id);
      sql += ` AND t.department_id = $${params.length}`;
    } else if (requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 9) {
      // Full institutional task visibility
      if (department_id) {
        params.push(department_id);
        sql += ` AND t.department_id = $${params.length}`;
      }
    } else if (requester.role_name === 'EXECUTIVE_DIRECTOR' && requester.wing_id) {
      // Wing visibility
      sql += ` AND assignee.wing_id = '${requester.wing_id}'`;
    } else if (requester.role_name === 'HEAD_OF_DEPT' && requester.department_id) {
      // Dept visibility
      sql += ` AND (t.department_id = '${requester.department_id}' OR t.assigned_by_id = '${requester.id}' OR t.assigned_to_id = '${requester.id}')`;
    } else {
      // Standard officer: only assigned to them or assigned by them
      params.push(requester.id);
      sql += ` AND (t.assigned_to_id = $${params.length} OR t.assigned_by_id = $${params.length})`;
    }

    if (status) {
      params.push(status);
      sql += ` AND t.status = $${params.length}`;
    }

    sql += ` ORDER BY t.created_at DESC`;

    const tasksRes = await query(sql, params);
    return res.json(tasksRes.rows);
  } catch (err) {
    console.error('getTasks error:', err);
    return res.status(500).json({ error: 'Failed to retrieve tasks' });
  }
}

// 3. Create Task (Assigned by superior to subordinate)
async function createTask(req, res) {
  try {
    const requester = req.user;
    const { title, description, assigned_to_id, department_id, priority, due_date } = req.body;

    if (!title || !assigned_to_id) {
      return res.status(400).json({ error: 'Task title and assignee are required.' });
    }

    // Verify hierarchical authority
    const permitted = await isSubordinate(requester, assigned_to_id);
    if (!permitted) {
      return res.status(403).json({
        error: 'Hierarchy rule violation: You can only assign tasks to officers who are strictly your subordinates within your organizational reporting tree.'
      });
    }

    const taskId = `task-${uuidv4().substring(0, 8)}`;
    const taskCode = `TSK-${Math.floor(100 + Math.random() * 900)}`;

    await query(
      `INSERT INTO tasks (
        id, code, title, description, assigned_to_id, assigned_by_id,
        department_id, priority, status, completion_percentage, due_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING', 0, $9)`,
      [
        taskId,
        taskCode,
        title.trim(),
        description || '',
        assigned_to_id,
        requester.id,
        department_id || requester.department_id || null,
        priority || 'MEDIUM',
        due_date || null
      ]
    );

    await recordAudit(
      requester.id,
      'TASK_ASSIGN',
      'TASK',
      taskId,
      { code: taskCode, title, assigned_to_id, priority },
      req.ip
    );

    return res.status(201).json({
      message: 'Task assigned successfully to subordinate.',
      task_id: taskId,
      code: taskCode
    });
  } catch (err) {
    console.error('createTask error:', err);
    return res.status(500).json({ error: 'Failed to assign task: ' + err.message });
  }
}

// 4. Update Task Status & Progress (Officer updates their assigned task)
async function updateTaskProgress(req, res) {
  try {
    const requester = req.user;
    const { id } = req.params;
    const { status, completion_percentage, feedback } = req.body;

    const taskRes = await query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (taskRes.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = taskRes.rows[0];

    // Check authority: assignee, assigner, HoD, or DG/Admin
    const isAssignee = task.assigned_to_id === requester.id;
    const isAssigner = task.assigned_by_id === requester.id;
    const isHighSuper = requester.rank_level >= 8;

    if (!isAssignee && !isAssigner && !isHighSuper) {
      return res.status(403).json({ error: 'Not authorized to update this task' });
    }

    const newPct = completion_percentage !== undefined ? Math.min(100, Math.max(0, parseInt(completion_percentage, 10))) : task.completion_percentage;
    const newStatus = status || (newPct === 100 ? 'COMPLETED' : task.status);

    await query(
      `UPDATE tasks
       SET status = $1, completion_percentage = $2, feedback = COALESCE($3, feedback), updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [newStatus, newPct, feedback || null, id]
    );

    await recordAudit(
      requester.id,
      'TASK_UPDATE',
      'TASK',
      id,
      { previous_status: task.status, new_status: newStatus, completion_percentage: newPct },
      req.ip
    );

    return res.json({
      message: 'Task progress updated successfully',
      status: newStatus,
      completion_percentage: newPct
    });
  } catch (err) {
    console.error('updateTaskProgress error:', err);
    return res.status(500).json({ error: 'Failed to update task progress' });
  }
}

// 5. Submit Performance Log Record (Officer logs daily work, achievements, hours)
async function createPerformanceRecord(req, res) {
  try {
    const requester = req.user;
    const { task_id, log_date, hours_spent, progress_percentage, achievements, blockers_challenges, status_marker } = req.body;

    const resolvedAchievements = achievements && achievements.trim() ? achievements.trim() : 'Routine milestone progress logged';
    const logId = `perf-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO performance_records (
        id, task_id, user_id, log_date, hours_spent, progress_percentage,
        achievements, blockers_challenges, status_marker
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        logId,
        task_id || null,
        requester.id,
        log_date || new Date().toISOString().split('T')[0],
        hours_spent ? parseFloat(hours_spent) : 0,
        progress_percentage ? parseInt(progress_percentage, 10) : 0,
        resolvedAchievements,
        blockers_challenges || null,
        status_marker || 'ON_TRACK'
      ]
    );

    // If task_id provided, also update task's completion percentage
    if (task_id && progress_percentage !== undefined) {
      const pct = Math.min(100, Math.max(0, parseInt(progress_percentage, 10)));
      const taskStatus = pct === 100 ? 'COMPLETED' : 'IN_PROGRESS';
      await query(
        `UPDATE tasks SET completion_percentage = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
        [pct, taskStatus, task_id]
      );
    }

    await recordAudit(
      requester.id,
      'PERFORMANCE_LOG_CREATE',
      'PERFORMANCE',
      logId,
      { hours_spent, progress_percentage, status_marker },
      req.ip
    );

    return res.status(201).json({
      message: 'Performance record logged successfully.',
      record_id: logId
    });
  } catch (err) {
    console.error('createPerformanceRecord error:', err);
    return res.status(500).json({ error: 'Failed to record performance progress' });
  }
}

// 6. Get Performance Records for an officer or task
async function getPerformanceRecords(req, res) {
  try {
    const requester = req.user;
    const { user_id, task_id } = req.query;

    const targetUserId = user_id || requester.id;

    // Hierarchy Guardrail: If requesting someone else's performance records, check hierarchy
    if (targetUserId !== requester.id) {
      const permitted = await isSubordinate(requester, targetUserId);
      if (!permitted) {
        return res.status(403).json({
          error: 'Hierarchy rule violation: You cannot view performance records of higher-ranking officers or personnel outside your supervisory authority.'
        });
      }
    }

    let sql = `
      SELECT p.*,
             u.full_name as officer_name, u.designation as officer_designation,
             t.title as task_title, t.code as task_code
      FROM performance_records p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN tasks t ON p.task_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (task_id) {
      params.push(task_id);
      sql += ` AND p.task_id = $${params.length}`;
    } else {
      params.push(targetUserId);
      sql += ` AND p.user_id = $${params.length}`;
    }

    sql += ` ORDER BY p.log_date DESC, p.created_at DESC LIMIT 50`;

    const logs = await query(sql, params);
    return res.json(logs.rows);
  } catch (err) {
    console.error('getPerformanceRecords error:', err);
    return res.status(500).json({ error: 'Failed to retrieve performance logs' });
  }
}

module.exports = {
  getAssignableSubordinates,
  getTasks,
  createTask,
  updateTaskProgress,
  createPerformanceRecord,
  getPerformanceRecords,
  isSubordinate
};
