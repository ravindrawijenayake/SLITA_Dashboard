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

// 7. Create Allocation (Supervisor / Top Mgmt allocates a task with timeslots)
async function createAllocation(req, res) {
  try {
    const requester = req.user;
    const { title, description, assignee_id, type, timeslots } = req.body;

    if (!title || !assignee_id || !type) {
      return res.status(400).json({ error: 'Title, assignee_id, and type are required.' });
    }

    const validTypes = ['Class', 'Project', 'Procurement', 'SpecialAssignment'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid allocation type. Allowed: ${validTypes.join(', ')}` });
    }

    // Role-Based Hierarchy check:
    const permitted = await isSubordinate(requester, assignee_id);
    if (!permitted) {
      return res.status(403).json({
        error: 'Hierarchy rule violation: You can only allocate tasks to officers who are strictly your subordinates within your organizational reporting tree.'
      });
    }

    const allocationId = `alloc-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO allocations (id, allocator_id, assignee_id, type, status, title, description, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'Pending', $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [allocationId, requester.id, assignee_id, type, title.trim(), description || '']
    );

    // Insert timeslots if provided
    const insertedTimeslots = [];
    if (Array.isArray(timeslots) && timeslots.length > 0) {
      for (const slot of timeslots) {
        if (slot.start_ts && slot.end_ts) {
          const slotId = `slot-${uuidv4().substring(0, 8)}`;
          await query(
            `INSERT INTO allocation_timeslots (id, allocation_id, start_ts, end_ts)
             VALUES ($1, $2, $3, $4)`,
            [slotId, allocationId, slot.start_ts, slot.end_ts]
          );
          insertedTimeslots.push({ id: slotId, start_ts: slot.start_ts, end_ts: slot.end_ts });
        }
      }
    }

    // Create in-app notification for the assignee
    const notifId = `notif-${uuidv4().substring(0, 8)}`;
    await query(
      `INSERT INTO notifications (id, user_id, allocation_id, title, message, is_read, created_at)
       VALUES ($1, $2, $3, $4, $5, FALSE, CURRENT_TIMESTAMP)`,
      [
        notifId,
        assignee_id,
        allocationId,
        `New ${type} Allocation: ${title}`,
        `${requester.full_name} (${requester.designation}) has assigned you a new ${type} allocation: "${title}". Please review the timeslots and accept or submit an alternative.`
      ]
    );

    await recordAudit(
      requester.id,
      'ALLOCATION_CREATE',
      'ALLOCATION',
      allocationId,
      { title, assignee_id, type, timeslots_count: insertedTimeslots.length },
      req.ip
    );

    return res.status(201).json({
      message: 'Allocation created successfully and notification sent to assignee.',
      allocation: {
        id: allocationId,
        allocator_id: requester.id,
        assignee_id,
        type,
        status: 'Pending',
        title,
        description,
        timeslots: insertedTimeslots
      }
    });
  } catch (err) {
    console.error('createAllocation error:', err);
    return res.status(500).json({ error: 'Failed to create allocation: ' + err.message });
  }
}

// 8. Respond to Allocation (Accept, Refuse with Reason and Alternatives, Complete, Alter)
async function respondAllocation(req, res) {
  try {
    const requester = req.user;
    const allocationId = req.params.allocationId || req.params.id;
    const { action, reason, alternatives } = req.body;

    if (!allocationId) {
      return res.status(400).json({ error: 'Allocation ID is required.' });
    }

    const allocRes = await query(
      `SELECT a.*, u_alloc.full_name as allocator_name, u_assign.full_name as assignee_name
       FROM allocations a
       JOIN users u_alloc ON a.allocator_id = u_alloc.id
       JOIN users u_assign ON a.assignee_id = u_assign.id
       WHERE a.id = $1`,
      [allocationId]
    );

    if (allocRes.rows.length === 0) {
      return res.status(404).json({ error: 'Allocation not found.' });
    }

    const allocation = allocRes.rows[0];

    const isAssignee = allocation.assignee_id === requester.id;
    const isAllocator = allocation.allocator_id === requester.id;
    const isTopMgmt = requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 8;

    if (!isAssignee && !isAllocator && !isTopMgmt) {
      return res.status(403).json({ error: 'You are not authorized to respond to this allocation.' });
    }

    let newStatus = allocation.status;

    if (action === 'accept') {
      if (!isAssignee && !isTopMgmt) {
        return res.status(403).json({ error: 'Only the assigned officer can accept the allocation.' });
      }
      newStatus = 'Accepted';

      // Notify the allocator
      const notifId = `notif-${uuidv4().substring(0, 8)}`;
      await query(
        `INSERT INTO notifications (id, user_id, allocation_id, title, message, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, FALSE, CURRENT_TIMESTAMP)`,
        [
          notifId,
          allocation.allocator_id,
          allocationId,
          `Allocation Accepted: ${allocation.title}`,
          `${requester.full_name} accepted the ${allocation.type} allocation "${allocation.title}".`
        ]
      );
    } else if (action === 'refuse') {
      if (!isAssignee && !isTopMgmt) {
        return res.status(403).json({ error: 'Only the assigned officer can refuse the allocation.' });
      }
      if (!reason || !reason.trim()) {
        return res.status(400).json({ error: 'A valid refusal reason is mandatory when refusing an allocation.' });
      }

      newStatus = 'Refused';

      // Save refusal reason
      await query(
        `INSERT INTO allocation_refusals (allocation_id, reason, created_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (allocation_id) DO UPDATE SET reason = EXCLUDED.reason, created_at = CURRENT_TIMESTAMP`,
        [allocationId, reason.trim()]
      );

      // Save alternative time slots (max 3)
      if (Array.isArray(alternatives) && alternatives.length > 0) {
        await query(`DELETE FROM allocation_alternatives WHERE allocation_id = $1`, [allocationId]);
        const slotsToInsert = alternatives.slice(0, 3);
        for (const alt of slotsToInsert) {
          if (alt.start_ts && alt.end_ts) {
            const altId = `alt-${uuidv4().substring(0, 8)}`;
            await query(
              `INSERT INTO allocation_alternatives (id, allocation_id, start_ts, end_ts, selected)
               VALUES ($1, $2, $3, $4, FALSE)`,
              [altId, allocationId, alt.start_ts, alt.end_ts]
            );
          }
        }
      }

      // Notify allocator of refusal
      const notifId = `notif-${uuidv4().substring(0, 8)}`;
      const altCount = Array.isArray(alternatives) ? Math.min(alternatives.length, 3) : 0;
      await query(
        `INSERT INTO notifications (id, user_id, allocation_id, title, message, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, FALSE, CURRENT_TIMESTAMP)`,
        [
          notifId,
          allocation.allocator_id,
          allocationId,
          `Allocation Refused: ${allocation.title}`,
          `${requester.full_name} refused the allocation. Reason: "${reason.trim()}". ${altCount > 0 ? `${altCount} alternative timeslot(s) were proposed for your review.` : ''}`
        ]
      );
    } else if (action === 'alter') {
      newStatus = 'Altered';
      if (reason) {
        await query(
          `INSERT INTO allocation_refusals (allocation_id, reason, created_at)
           VALUES ($1, $2, CURRENT_TIMESTAMP)
           ON CONFLICT (allocation_id) DO UPDATE SET reason = EXCLUDED.reason, created_at = CURRENT_TIMESTAMP`,
          [allocationId, reason.trim()]
        );
      }
      if (Array.isArray(alternatives) && alternatives.length > 0) {
        await query(`DELETE FROM allocation_alternatives WHERE allocation_id = $1`, [allocationId]);
        for (const alt of alternatives.slice(0, 3)) {
          if (alt.start_ts && alt.end_ts) {
            const altId = `alt-${uuidv4().substring(0, 8)}`;
            await query(
              `INSERT INTO allocation_alternatives (id, allocation_id, start_ts, end_ts, selected)
               VALUES ($1, $2, $3, $4, FALSE)`,
              [altId, allocationId, alt.start_ts, alt.end_ts]
            );
          }
        }
      }
    } else if (action === 'complete') {
      newStatus = 'Completed';
    } else {
      return res.status(400).json({ error: 'Invalid action. Must be accept, refuse, alter, or complete.' });
    }

    await query(
      `UPDATE allocations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [newStatus, allocationId]
    );

    await recordAudit(
      requester.id,
      'ALLOCATION_RESPOND',
      'ALLOCATION',
      allocationId,
      { action, new_status: newStatus, reason: reason || null },
      req.ip
    );

    return res.json({
      message: `Allocation status successfully updated to ${newStatus}.`,
      status: newStatus
    });
  } catch (err) {
    console.error('respondAllocation error:', err);
    return res.status(500).json({ error: 'Failed to respond to allocation: ' + err.message });
  }
}

// 9. List Allocations (Role-Based Visibility Matrix)
async function listAllocations(req, res) {
  try {
    const requester = req.user;
    const { status, type, scope } = req.query;

    let sql = `
      SELECT a.*,
             u_alloc.full_name as allocator_name, u_alloc.designation as allocator_designation, u_alloc.email as allocator_email,
             u_assign.full_name as assignee_name, u_assign.designation as assignee_designation, u_assign.email as assignee_email,
             u_assign.rank_level as assignee_rank, d.name as department_name,
             r.reason as refusal_reason, r.created_at as refused_at
      FROM allocations a
      JOIN users u_alloc ON a.allocator_id = u_alloc.id
      JOIN users u_assign ON a.assignee_id = u_assign.id
      LEFT JOIN departments d ON u_assign.department_id = d.id
      LEFT JOIN allocation_refusals r ON a.id = r.allocation_id
      WHERE 1=1
    `;
    const params = [];

    const isTopMgmt = requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 8;
    const isSupervisor = requester.role_name === 'HEAD_OF_DEPT' || requester.role_name === 'EXECUTIVE_DIRECTOR' || requester.rank_level >= 6;

    if (scope === 'my_allocations') {
      params.push(requester.id);
      sql += ` AND a.assignee_id = $${params.length}`;
    } else if (scope === 'assigned_by_me') {
      params.push(requester.id);
      sql += ` AND a.allocator_id = $${params.length}`;
    } else if (isTopMgmt) {
      // Top management sees all institutional allocations
    } else if (isSupervisor) {
      params.push(requester.id);
      const reqIdParam = params.length;
      if (requester.department_id) {
        params.push(requester.department_id);
        const deptParam = params.length;
        sql += ` AND (a.assignee_id = $${reqIdParam} OR a.allocator_id = $${reqIdParam} OR u_assign.reports_to_id = $${reqIdParam} OR (u_assign.department_id = $${deptParam} AND u_assign.rank_level < ${requester.rank_level}))`;
      } else {
        sql += ` AND (a.assignee_id = $${reqIdParam} OR a.allocator_id = $${reqIdParam} OR u_assign.reports_to_id = $${reqIdParam})`;
      }
    } else {
      params.push(requester.id);
      sql += ` AND a.assignee_id = $${params.length}`;
    }

    if (status) {
      params.push(status);
      sql += ` AND a.status = $${params.length}`;
    }

    if (type) {
      params.push(type);
      sql += ` AND a.type = $${params.length}`;
    }

    sql += ` ORDER BY a.created_at DESC`;

    const allocRows = await query(sql, params);

    if (allocRows.rows.length > 0) {
      const allocIds = allocRows.rows.map(r => r.id);
      const timeslotsRes = await query(
        `SELECT * FROM allocation_timeslots WHERE allocation_id = ANY($1) ORDER BY start_ts ASC`,
        [allocIds]
      );
      const altRes = await query(
        `SELECT * FROM allocation_alternatives WHERE allocation_id = ANY($1) ORDER BY start_ts ASC`,
        [allocIds]
      );

      const timeslotMap = {};
      timeslotsRes.rows.forEach(ts => {
        if (!timeslotMap[ts.allocation_id]) timeslotMap[ts.allocation_id] = [];
        timeslotMap[ts.allocation_id].push(ts);
      });

      const altMap = {};
      altRes.rows.forEach(alt => {
        if (!altMap[alt.allocation_id]) altMap[alt.allocation_id] = [];
        altMap[alt.allocation_id].push(alt);
      });

      const result = allocRows.rows.map(alloc => ({
        ...alloc,
        timeslots: timeslotMap[alloc.id] || [],
        alternatives: altMap[alloc.id] || []
      }));

      return res.json(result);
    }

    return res.json([]);
  } catch (err) {
    console.error('listAllocations error:', err);
    return res.status(500).json({ error: 'Failed to list allocations' });
  }
}

// 10. Get Allocation KPI Metrics
async function getAllocationKpis(req, res) {
  try {
    const requester = req.user;
    const isTopMgmt = requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 8;
    const isSupervisor = requester.role_name === 'HEAD_OF_DEPT' || requester.role_name === 'EXECUTIVE_DIRECTOR' || requester.rank_level >= 6;

    let filterSql = '';
    const params = [];

    if (isTopMgmt) {
      // All institutional allocations
    } else if (isSupervisor) {
      params.push(requester.id);
      const reqIdParam = params.length;
      if (requester.department_id) {
        params.push(requester.department_id);
        const deptParam = params.length;
        filterSql = `WHERE a.assignee_id = $${reqIdParam} OR a.allocator_id = $${reqIdParam} OR u.reports_to_id = $${reqIdParam} OR (u.department_id = $${deptParam} AND u.rank_level < ${requester.rank_level})`;
      } else {
        filterSql = `WHERE a.assignee_id = $${reqIdParam} OR a.allocator_id = $${reqIdParam} OR u.reports_to_id = $${reqIdParam}`;
      }
    } else {
      params.push(requester.id);
      filterSql = `WHERE a.assignee_id = $${params.length}`;
    }

    const countSql = `
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN a.status = 'Pending' THEN 1 END) as pending,
        COUNT(CASE WHEN a.status = 'Accepted' THEN 1 END) as accepted,
        COUNT(CASE WHEN a.status = 'Refused' THEN 1 END) as refused,
        COUNT(CASE WHEN a.status = 'Altered' THEN 1 END) as altered,
        COUNT(CASE WHEN a.status = 'Completed' THEN 1 END) as completed,
        COUNT(CASE WHEN a.type = 'Class' THEN 1 END) as type_class,
        COUNT(CASE WHEN a.type = 'Project' THEN 1 END) as type_project,
        COUNT(CASE WHEN a.type = 'Procurement' THEN 1 END) as type_procurement,
        COUNT(CASE WHEN a.type = 'SpecialAssignment' THEN 1 END) as type_special
      FROM allocations a
      JOIN users u ON a.assignee_id = u.id
      ${filterSql}
    `;

    const result = await query(countSql, params);
    const row = result.rows[0];

    const total = parseInt(row.total || 0, 10);
    const pending = parseInt(row.pending || 0, 10);
    const accepted = parseInt(row.accepted || 0, 10);
    const refused = parseInt(row.refused || 0, 10);
    const altered = parseInt(row.altered || 0, 10);
    const completed = parseInt(row.completed || 0, 10);

    const responded = total - pending;
    const acceptanceRate = responded > 0 ? Math.round(((accepted + completed) / responded) * 100) : 0;
    const refusalRate = responded > 0 ? Math.round((refused / responded) * 100) : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return res.json({
      total,
      pending,
      accepted,
      refused,
      altered,
      completed,
      acceptance_rate: acceptanceRate,
      refusal_rate: refusalRate,
      completion_rate: completionRate,
      by_type: {
        Class: parseInt(row.type_class || 0, 10),
        Project: parseInt(row.type_project || 0, 10),
        Procurement: parseInt(row.type_procurement || 0, 10),
        SpecialAssignment: parseInt(row.type_special || 0, 10)
      }
    });
  } catch (err) {
    console.error('getAllocationKpis error:', err);
    return res.status(500).json({ error: 'Failed to calculate allocation KPIs' });
  }
}

// 11. In-App Notifications
async function getNotifications(req, res) {
  try {
    const requester = req.user;
    const { is_read, limit } = req.query;

    let sql = `
      SELECT n.*, a.title as allocation_title, a.type as allocation_type, a.status as allocation_status
      FROM notifications n
      LEFT JOIN allocations a ON n.allocation_id = a.id
      WHERE n.user_id = $1
    `;
    const params = [requester.id];

    if (is_read !== undefined) {
      params.push(is_read === 'true');
      sql += ` AND n.is_read = $${params.length}`;
    }

    sql += ` ORDER BY n.created_at DESC LIMIT ${parseInt(limit || 30, 10)}`;

    const notifs = await query(sql, params);

    const unreadRes = await query(
      `SELECT count(*) as unread_count FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [requester.id]
    );

    return res.json({
      notifications: notifs.rows,
      unread_count: parseInt(unreadRes.rows[0]?.unread_count || 0, 10)
    });
  } catch (err) {
    console.error('getNotifications error:', err);
    return res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
}

async function markNotificationRead(req, res) {
  try {
    const requester = req.user;
    const { id } = req.params;

    await query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`,
      [id, requester.id]
    );

    return res.json({ message: 'Notification marked as read' });
  } catch (err) {
    console.error('markNotificationRead error:', err);
    return res.status(500).json({ error: 'Failed to mark notification read' });
  }
}

async function markAllNotificationsRead(req, res) {
  try {
    const requester = req.user;

    await query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1`,
      [requester.id]
    );

    return res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('markAllNotificationsRead error:', err);
    return res.status(500).json({ error: 'Failed to mark notifications read' });
  }
}

module.exports = {
  getAssignableSubordinates,
  getTasks,
  createTask,
  updateTaskProgress,
  createPerformanceRecord,
  getPerformanceRecords,
  isSubordinate,
  createAllocation,
  respondAllocation,
  listAllocations,
  getAllocationKpis,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
