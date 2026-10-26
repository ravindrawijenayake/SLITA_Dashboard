const { query } = require('../config/db');

async function getExecutiveKpis(req, res) {
  try {
    // 1. Projects metrics
    const projectsStats = await query(`
      SELECT 
        COUNT(*) as total_projects,
        COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as active_projects,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed_projects,
        COUNT(CASE WHEN status = 'PLANNING' THEN 1 END) as planning_projects,
        COUNT(CASE WHEN status = 'ON_HOLD' THEN 1 END) as on_hold_projects,
        COUNT(CASE WHEN priority = 'CRITICAL' AND status != 'COMPLETED' THEN 1 END) as critical_active_projects,
        COUNT(CASE WHEN target_completion_date < CURRENT_DATE AND status != 'COMPLETED' THEN 1 END) as overdue_projects,
        COALESCE(AVG(completion_percentage), 0) as average_progress,
        COALESCE(SUM(allocated_budget), 0) as total_project_budget,
        COALESCE(SUM(spent_budget), 0) as total_project_spent
      FROM projects
    `);

    // 2. Staff metrics
    const staffStats = await query(`
      SELECT 
        COUNT(*) as total_staff,
        COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active_staff
      FROM users
    `);

    // 3. Department budget totals
    const deptStats = await query(`
      SELECT 
        COUNT(*) as total_departments,
        COALESCE(SUM(budget_allocated), 0) as total_allocated_budget
      FROM departments
      WHERE is_active = TRUE
    `);

    // 4. Resource Allocation distribution
    const allocationStats = await query(`
      SELECT 
        u.id, u.full_name,
        COALESCE(SUM(pm.allocation_percentage), 0) as total_workload
      FROM users u
      LEFT JOIN project_members pm ON pm.user_id = u.id
      WHERE u.status = 'ACTIVE'
      GROUP BY u.id, u.full_name
    `);

    let optimalCount = 0;
    let overallocatedCount = 0;
    let underallocatedCount = 0;

    allocationStats.rows.forEach(staff => {
      const workload = parseInt(staff.total_workload, 10);
      if (workload > 100) {
        overallocatedCount++;
      } else if (workload >= 50) {
        optimalCount++;
      } else {
        underallocatedCount++;
      }
    });

    const pRow = projectsStats.rows[0];
    const sRow = staffStats.rows[0];
    const dRow = deptStats.rows[0];

    const totalAlloc = parseFloat(dRow.total_allocated_budget) || 0;
    const totalSpent = parseFloat(pRow.total_project_spent) || 0;
    const budgetUtilizationPct = totalAlloc > 0 ? ((totalSpent / totalAlloc) * 100).toFixed(1) : '0.0';

    return res.json({
      projects: {
        total: parseInt(pRow.total_projects, 10),
        active: parseInt(pRow.active_projects, 10),
        completed: parseInt(pRow.completed_projects, 10),
        planning: parseInt(pRow.planning_projects, 10),
        on_hold: parseInt(pRow.on_hold_projects, 10),
        critical_active: parseInt(pRow.critical_active_projects, 10),
        overdue: parseInt(pRow.overdue_projects, 10),
        average_progress: parseFloat(parseFloat(pRow.average_progress).toFixed(1))
      },
      budget: {
        total_allocated: totalAlloc,
        total_spent: totalSpent,
        remaining_budget: totalAlloc - totalSpent,
        utilization_percentage: parseFloat(budgetUtilizationPct)
      },
      staff: {
        total: parseInt(sRow.total_staff, 10),
        active: parseInt(sRow.active_staff, 10),
        optimal_workload_count: optimalCount,
        overallocated_count: overallocatedCount,
        underallocated_count: underallocatedCount
      },
      organization: {
        total_departments: parseInt(dRow.total_departments, 10)
      }
    });
  } catch (err) {
    console.error('getExecutiveKpis error:', err);
    return res.status(500).json({ error: 'Failed to compute executive KPIs' });
  }
}

async function getResourceAllocationAnalytics(req, res) {
  try {
    const staffWorkload = await query(`
      SELECT u.id, u.employee_id, u.full_name, u.designation,
             d.name as department_name, d.code as department_code,
             r.display_name as role_name,
             COALESCE(SUM(pm.allocation_percentage), 0) as total_allocation_percentage,
             COUNT(DISTINCT pm.project_id) as active_projects_count
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN project_members pm ON pm.user_id = u.id
      WHERE u.status = 'ACTIVE'
      GROUP BY u.id, d.name, d.code, r.display_name
      ORDER BY total_allocation_percentage DESC, u.full_name ASC
    `);

    const deptWorkload = await query(`
      SELECT d.id, d.code, d.name,
             COUNT(DISTINCT u.id) as staff_count,
             COALESCE(AVG(workload.user_allocation), 0) as avg_department_workload
      FROM departments d
      LEFT JOIN users u ON u.department_id = d.id AND u.status = 'ACTIVE'
      LEFT JOIN (
        SELECT user_id, SUM(allocation_percentage) as user_allocation
        FROM project_members
        GROUP BY user_id
      ) workload ON workload.user_id = u.id
      WHERE d.is_active = TRUE
      GROUP BY d.id
      ORDER BY d.code ASC
    `);

    return res.json({
      staff_allocations: staffWorkload.rows,
      department_allocations: deptWorkload.rows.map(d => ({
        ...d,
        avg_department_workload: parseFloat(parseFloat(d.avg_department_workload).toFixed(1))
      }))
    });
  } catch (err) {
    console.error('getResourceAllocationAnalytics error:', err);
    return res.status(500).json({ error: 'Failed to retrieve resource allocation analytics' });
  }
}

async function getDepartmentBreakdown(req, res) {
  try {
    const breakdown = await query(`
      SELECT d.id, d.code, d.name, d.budget_allocated,
             COUNT(DISTINCT s.id) as sections_count,
             COUNT(DISTINCT u.id) as staff_count,
             COUNT(DISTINCT p.id) as total_projects,
             COUNT(DISTINCT CASE WHEN p.status = 'IN_PROGRESS' THEN p.id END) as active_projects,
             COUNT(DISTINCT CASE WHEN p.status = 'COMPLETED' THEN p.id END) as completed_projects,
             COALESCE(SUM(p.spent_budget), 0) as total_spent,
             COALESCE(AVG(p.completion_percentage), 0) as avg_project_progress
      FROM departments d
      LEFT JOIN sections s ON s.department_id = d.id AND s.is_active = TRUE
      LEFT JOIN users u ON u.department_id = d.id AND u.status = 'ACTIVE'
      LEFT JOIN projects p ON p.department_id = d.id
      WHERE d.is_active = TRUE
      GROUP BY d.id
      ORDER BY d.code ASC
    `);

    return res.json(breakdown.rows);
  } catch (err) {
    console.error('getDepartmentBreakdown error:', err);
    return res.status(500).json({ error: 'Failed to retrieve department breakdown' });
  }
}

async function getAuditLogs(req, res) {
  try {
    const logs = await query(`
      SELECT a.*, u.full_name as user_name, u.email as user_email, u.designation as user_designation
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 50
    `);

    return res.json(logs.rows);
  } catch (err) {
    console.error('getAuditLogs error:', err);
    return res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
}

module.exports = {
  getExecutiveKpis,
  getResourceAllocationAnalytics,
  getDepartmentBreakdown,
  getAuditLogs
};
