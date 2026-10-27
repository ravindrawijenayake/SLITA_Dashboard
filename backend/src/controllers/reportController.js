const { query } = require('../config/db');
const { isSubordinate } = require('./taskController');
const { recordAudit } = require('../middleware/auth');

// 1. Officer Individual Progress Report
async function getOfficerReport(req, res) {
  try {
    const requester = req.user;
    let { userId } = req.params;

    if (!userId || userId === 'undefined' || userId === 'null' || userId === 'me') {
      userId = requester.id;
    }

    const targetRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation,
              u.salary_cadre, u.rank_level, u.status,
              w.name as wing_name, d.name as department_name, s.name as section_name,
              mgr.full_name as supervisor_name, mgr.designation as supervisor_designation
       FROM users u
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       LEFT JOIN users mgr ON u.reports_to_id = mgr.id
       WHERE u.id = $1`,
      [userId]
    );

    if (targetRes.rows.length === 0) {
      return res.status(404).json({ error: 'Officer profile not found' });
    }

    const targetUser = targetRes.rows[0];

    // Hierarchy Guardrail
    const isSelf = requester.id === targetUser.id;
    const isApex = requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 8;
    const isSameDeptSuperior = requester.department_id && requester.department_id === targetUser.department_id && requester.rank_level > targetUser.rank_level;

    if (!isSelf && !isApex && !isSameDeptSuperior) {
      const permitted = await isSubordinate(requester, targetUser.id);
      if (!permitted) {
        await recordAudit(
          requester.id,
          'SECURITY_VIOLATION_REPORT_ATTEMPT',
          'REPORT',
          targetUser.id,
          { attempted_target: targetUser.email, target_rank: targetUser.rank_level, requester_rank: requester.rank_level },
          req.ip
        );
        return res.status(403).json({
          error: 'Hierarchy rule violation: Subordinates cannot access progress reports of higher-ranking officers or personnel outside their authorized supervisory capacity.'
        });
      }
    }

    // Tasks for this officer
    const tasksRes = await query(
      `SELECT t.*, assigner.full_name as assigner_name, assigner.designation as assigner_designation
       FROM tasks t
       JOIN users assigner ON t.assigned_by_id = assigner.id
       WHERE t.assigned_to_id = $1
       ORDER BY t.created_at DESC`,
      [userId]
    );

    // Allocations for this officer (Role-Based Task Allocations)
    const allocRes = await query(
      `SELECT a.*, allocator.full_name as allocator_name, allocator.designation as allocator_designation,
              r.reason as refusal_reason
       FROM allocations a
       JOIN users allocator ON a.allocator_id = allocator.id
       LEFT JOIN allocation_refusals r ON a.id = r.allocation_id
       WHERE a.assignee_id = $1
       ORDER BY a.created_at DESC`,
      [userId]
    );

    // Performance logs
    const perfRes = await query(
      `SELECT p.*, t.title as task_title, t.code as task_code
       FROM performance_records p
       LEFT JOIN tasks t ON p.task_id = t.id
       WHERE p.user_id = $1
       ORDER BY p.log_date DESC, p.created_at DESC`,
      [userId]
    );

    const tasks = tasksRes.rows;
    const allocations = allocRes.rows;
    const logs = perfRes.rows;

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const pendingTasks = tasks.filter(t => t.status === 'PENDING').length;

    const totalAllocations = allocations.length;
    const acceptedAllocations = allocations.filter(a => a.status === 'Accepted').length;
    const refusedAllocations = allocations.filter(a => a.status === 'Refused').length;
    const completedAllocations = allocations.filter(a => a.status === 'Completed').length;

    const avgProgress = totalTasks > 0 ? (tasks.reduce((acc, t) => acc + (t.completion_percentage || 0), 0) / totalTasks).toFixed(1) : '100.0';
    const totalHoursLogged = logs.reduce((acc, l) => acc + parseFloat(l.hours_spent || 0), 0).toFixed(1);

    await recordAudit(
      requester.id,
      'GENERATE_OFFICER_REPORT',
      'REPORT',
      userId,
      { officer: targetUser.full_name, designation: targetUser.designation },
      req.ip
    );

    return res.json({
      report_type: 'INDIVIDUAL_OFFICER_PERFORMANCE',
      report_id: `SLITA-REP-IND-${Date.now().toString().slice(-6)}`,
      generated_at: new Date().toISOString(),
      generated_by: {
        id: requester.id,
        name: requester.full_name,
        designation: requester.designation,
        rank_level: requester.rank_level
      },
      officer: targetUser,
      metrics: {
        total_tasks: totalTasks,
        completed_tasks: completedTasks,
        in_progress_tasks: inProgressTasks,
        pending_tasks: pendingTasks,
        total_allocations: totalAllocations,
        accepted_allocations: acceptedAllocations,
        refused_allocations: refusedAllocations,
        completed_allocations: completedAllocations,
        average_progress_percentage: parseFloat(avgProgress),
        total_hours_logged: parseFloat(totalHoursLogged)
      },
      tasks,
      allocations,
      performance_logs: logs
    });
  } catch (err) {
    console.error('getOfficerReport error:', err);
    return res.status(500).json({ error: 'Failed to generate officer report' });
  }
}

// 2. Department Progress Report (HoD / Director / DG / Chairman / Dept Members)
async function getDepartmentReport(req, res) {
  try {
    const requester = req.user;
    let { deptId } = req.params;

    if (!deptId || deptId === 'undefined' || deptId === 'null') {
      deptId = requester.department_id;
    }

    // If still null, try finding first department in user's wing or first department overall
    if (!deptId) {
      if (requester.wing_id) {
        const wingDeptRes = await query(`SELECT id FROM departments WHERE wing_id = $1 LIMIT 1`, [requester.wing_id]);
        if (wingDeptRes.rows.length > 0) deptId = wingDeptRes.rows[0].id;
      }
      if (!deptId) {
        const firstDeptRes = await query(`SELECT id FROM departments LIMIT 1`);
        if (firstDeptRes.rows.length > 0) deptId = firstDeptRes.rows[0].id;
      }
    }

    const deptRes = await query(
      `SELECT d.*, w.name as wing_name,
              COALESCE(hod.full_name, 'Senior Department Coordinator') as hod_name,
              COALESCE(hod.designation, 'Head of Department / Officer-in-Charge') as hod_designation,
              hod.email as hod_email
       FROM departments d
       LEFT JOIN wings w ON d.wing_id = w.id
       LEFT JOIN users hod ON d.head_of_department_id = hod.id
       WHERE d.id = $1`,
      [deptId]
    );

    if (deptRes.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const dept = deptRes.rows[0];

    // Hierarchy Guardrail:
    // - DG & Chairman & IT Admin can access any department
    // - Wing Directors can access any department in their wing (or all if rank >= 8)
    // - HoDs can access their department
    // - Department officers/staff can access their own department report
    const isDGOrChair = requester.role_name === 'SUPER_ADMIN' || requester.role_name === 'CHAIRMAN' || requester.rank_level >= 8;
    const isWingDirector = (requester.role_name === 'EXECUTIVE_DIRECTOR' || requester.rank_level >= 8) && (requester.wing_id === dept.wing_id || requester.rank_level >= 8);
    const isHoDOfDept = (requester.role_name === 'HEAD_OF_DEPT' || requester.rank_level >= 7) && (requester.department_id === dept.id || requester.rank_level >= 8);
    const isDeptStaff = requester.department_id === dept.id;

    if (!isDGOrChair && !isWingDirector && !isHoDOfDept && !isDeptStaff) {
      return res.status(403).json({
        error: 'Hierarchy rule violation: You are not authorized to generate reports for this department. Only the assigned HoD, Wing Director, DG/Chairman, or department members may generate evaluations for this department.'
      });
    }

    // Get staff in department with both task and allocation counts
    const staffRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.designation, u.salary_cadre, u.rank_level, u.email,
              (SELECT COUNT(*) FROM tasks t WHERE t.assigned_to_id = u.id) +
              (SELECT COUNT(*) FROM allocations a WHERE a.assignee_id = u.id) as total_tasks,
              (SELECT COUNT(*) FROM tasks t WHERE t.assigned_to_id = u.id AND t.status = 'COMPLETED') +
              (SELECT COUNT(*) FROM allocations a WHERE a.assignee_id = u.id AND a.status = 'Completed') as completed_tasks,
              COALESCE((SELECT AVG(t.completion_percentage) FROM tasks t WHERE t.assigned_to_id = u.id), 0) as avg_task_completion,
              COALESCE((SELECT SUM(p.hours_spent) FROM performance_records p WHERE p.user_id = u.id), 0) as total_hours
       FROM users u
       WHERE u.department_id = $1 AND u.status = 'ACTIVE'
       ORDER BY u.rank_level DESC, u.full_name ASC`,
      [deptId]
    );

    // Get department tasks
    const tasksRes = await query(
      `SELECT t.*, assignee.full_name as assignee_name, assignee.designation as assignee_designation
       FROM tasks t
       JOIN users assignee ON t.assigned_to_id = assignee.id
       WHERE t.department_id = $1
       ORDER BY t.created_at DESC`,
      [deptId]
    );

    // Get department allocations
    const allocsRes = await query(
      `SELECT a.*,
              u_assign.full_name as assignee_name, u_assign.designation as assignee_designation,
              u_alloc.full_name as allocator_name, u_alloc.designation as allocator_designation
       FROM allocations a
       JOIN users u_assign ON a.assignee_id = u_assign.id
       JOIN users u_alloc ON a.allocator_id = u_alloc.id
       WHERE u_assign.department_id = $1
       ORDER BY a.created_at DESC`,
      [deptId]
    );

    await recordAudit(
      requester.id,
      'GENERATE_DEPARTMENT_REPORT',
      'REPORT',
      deptId,
      { department_name: dept.name, code: dept.code },
      req.ip
    );

    return res.json({
      report_type: 'DEPARTMENTAL_PROGRESS_EVALUATION',
      report_id: `SLITA-REP-DEPT-${dept.code}-${Date.now().toString().slice(-6)}`,
      generated_at: new Date().toISOString(),
      generated_by: {
        id: requester.id,
        name: requester.full_name,
        designation: requester.designation,
        rank_level: requester.rank_level
      },
      department: dept,
      cadre_summary: staffRes.rows.map(s => ({
        ...s,
        total_tasks: parseInt(s.total_tasks || 0, 10),
        completed_tasks: parseInt(s.completed_tasks || 0, 10),
        avg_task_completion: parseFloat(parseFloat(s.avg_task_completion || 0).toFixed(1)),
        total_hours: parseFloat(parseFloat(s.total_hours || 0).toFixed(1))
      })),
      tasks: tasksRes.rows,
      allocations: allocsRes.rows
    });
  } catch (err) {
    console.error('getDepartmentReport error:', err);
    return res.status(500).json({ error: 'Failed to generate department report: ' + err.message });
  }
}

// 3. Master Institutional Summary Report (DG & Chairman)
async function getInstitutionalReport(req, res) {
  try {
    const requester = req.user;

    // Only DG, Chairman, IT Admin, Internal Auditor
    const isAuthorized = requester.role_name === 'SUPER_ADMIN' ||
                         requester.role_name === 'CHAIRMAN' ||
                         requester.rank_level >= 9 ||
                         requester.role_name === 'HEAD_OF_DEPT' && requester.department_id === 'dept-audit';

    if (!isAuthorized) {
      return res.status(403).json({
        error: 'Access denied: Master institutional report generation is strictly reserved for the Director General (DG), Chairman & Board of Governors, and Internal Auditor.'
      });
    }

    // 1. Wings rollup
    const wingsRes = await query(`
      SELECT w.id, w.code, w.name,
             COUNT(DISTINCT d.id) as total_departments,
             COUNT(DISTINCT u.id) as total_personnel,
             COUNT(DISTINCT t.id) as total_tasks,
             COUNT(DISTINCT CASE WHEN t.status = 'COMPLETED' THEN t.id END) as completed_tasks,
             COALESCE(AVG(t.completion_percentage), 0) as avg_progress,
             COALESCE(SUM(d.budget_allocated), 0) as allocated_budget
      FROM wings w
      LEFT JOIN departments d ON d.wing_id = w.id AND d.is_active = TRUE
      LEFT JOIN users u ON u.wing_id = w.id AND u.status = 'ACTIVE'
      LEFT JOIN tasks t ON t.department_id = d.id
      GROUP BY w.id
      ORDER BY w.code ASC
    `);

    // 2. Department Breakdown
    const deptsRes = await query(`
      SELECT d.id, d.code, d.name, d.budget_allocated,
             w.name as wing_name,
             hod.full_name as hod_name,
             COUNT(DISTINCT u.id) as staff_count,
             COUNT(DISTINCT t.id) as tasks_count,
             COUNT(DISTINCT CASE WHEN t.status = 'COMPLETED' THEN t.id END) as completed_tasks_count,
             COALESCE(AVG(t.completion_percentage), 0) as avg_progress
      FROM departments d
      LEFT JOIN wings w ON d.wing_id = w.id
      LEFT JOIN users hod ON d.head_of_department_id = hod.id
      LEFT JOIN users u ON u.department_id = d.id AND u.status = 'ACTIVE'
      LEFT JOIN tasks t ON t.department_id = d.id
      WHERE d.is_active = TRUE
      GROUP BY d.id, w.name, hod.full_name
      ORDER BY d.code ASC
    `);

    // 3. High-level aggregates
    const totalStaffRes = await query(`SELECT count(*) as count FROM users WHERE status = 'ACTIVE'`);
    const totalTasksRes = await query(`
      SELECT count(*) as total,
             count(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed,
             count(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as in_progress,
             count(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
             count(CASE WHEN priority = 'CRITICAL' THEN 1 END) as critical_count,
             COALESCE(AVG(completion_percentage), 0) as avg_progress
      FROM tasks
    `);

    const tRow = totalTasksRes.rows[0];

    await recordAudit(
      requester.id,
      'GENERATE_INSTITUTIONAL_MASTER_REPORT',
      'REPORT',
      'SLITA_GLOBAL_2026',
      { generated_by: requester.full_name, role: requester.role_name },
      req.ip
    );

    return res.json({
      report_type: 'INSTITUTIONAL_EXECUTIVE_MASTER_REPORT',
      report_id: `SLITA-INST-FORMAL-${Date.now().toString().slice(-6)}`,
      title: 'Sri Lanka Institute of Textile & Apparel (SLITA) Institutional Performance & Operations Report',
      institution: {
        name: 'Sri Lanka Institute of Textile & Apparel (SLITA)',
        parent_ministry: 'Ministry of Industry',
        address: 'No. 02, Kandawala Estate, Ratmalana, Sri Lanka',
        website: 'www.slita.ac.lk'
      },
      generated_at: new Date().toISOString(),
      generated_by: {
        id: requester.id,
        name: requester.full_name,
        designation: requester.designation,
        role: requester.role_name
      },
      summary: {
        total_active_staff: parseInt(totalStaffRes.rows[0].count, 10),
        total_tasks: parseInt(tRow.total, 10),
        completed_tasks: parseInt(tRow.completed, 10),
        in_progress_tasks: parseInt(tRow.in_progress, 10),
        pending_tasks: parseInt(tRow.pending, 10),
        critical_priority_tasks: parseInt(tRow.critical_count, 10),
        institutional_avg_progress: parseFloat(parseFloat(tRow.avg_progress).toFixed(1)),
        wings_count: wingsRes.rows.length,
        departments_count: deptsRes.rows.length
      },
      wings: wingsRes.rows.map(w => ({
        ...w,
        avg_progress: parseFloat(parseFloat(w.avg_progress).toFixed(1)),
        allocated_budget: parseFloat(w.allocated_budget)
      })),
      departments: deptsRes.rows.map(d => ({
        ...d,
        avg_progress: parseFloat(parseFloat(d.avg_progress).toFixed(1)),
        budget_allocated: parseFloat(d.budget_allocated)
      }))
    });
  } catch (err) {
    console.error('getInstitutionalReport error:', err);
    return res.status(500).json({ error: 'Failed to generate institutional report' });
  }
}

module.exports = {
  getOfficerReport,
  getDepartmentReport,
  getInstitutionalReport
};
