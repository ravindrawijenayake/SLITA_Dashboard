const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

async function getAllProjects(req, res) {
  try {
    const { department_id, section_id, status, priority, search } = req.query;

    let sql = `
      SELECT p.*, 
             d.name as department_name, d.code as department_code,
             s.name as section_name, s.code as section_code,
             u.full_name as lead_name, u.email as lead_email, u.designation as lead_designation,
             COUNT(DISTINCT pm.user_id) as team_members_count,
             COALESCE(SUM(pm.allocation_percentage), 0) as total_team_allocation_sum
      FROM projects p
      JOIN departments d ON p.department_id = d.id
      LEFT JOIN sections s ON p.section_id = s.id
      JOIN users u ON p.lead_id = u.id
      LEFT JOIN project_members pm ON pm.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (department_id) {
      params.push(department_id);
      sql += ` AND p.department_id = $${params.length}`;
    }

    if (section_id) {
      params.push(section_id);
      sql += ` AND p.section_id = $${params.length}`;
    }

    if (status) {
      params.push(status);
      sql += ` AND p.status = $${params.length}`;
    }

    if (priority) {
      params.push(priority);
      sql += ` AND p.priority = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(p.title) LIKE $${params.length} OR LOWER(p.code) LIKE $${params.length} OR LOWER(p.description) LIKE $${params.length})`;
    }

    sql += `
      GROUP BY p.id, d.name, d.code, s.name, s.code, u.full_name, u.email, u.designation
      ORDER BY 
        CASE 
          WHEN p.priority = 'CRITICAL' THEN 1 
          WHEN p.priority = 'HIGH' THEN 2 
          WHEN p.priority = 'MEDIUM' THEN 3 
          ELSE 4 
        END, p.start_date DESC
    `;

    const projects = await query(sql, params);
    return res.json(projects.rows);
  } catch (err) {
    console.error('getAllProjects error:', err);
    return res.status(500).json({ error: 'Failed to retrieve projects' });
  }
}

async function getProjectById(req, res) {
  try {
    const { id } = req.params;

    const projectRes = await query(
      `SELECT p.*, 
              d.name as department_name, d.code as department_code,
              s.name as section_name, s.code as section_code,
              u.full_name as lead_name, u.email as lead_email, u.designation as lead_designation
       FROM projects p
       JOIN departments d ON p.department_id = d.id
       LEFT JOIN sections s ON p.section_id = s.id
       JOIN users u ON p.lead_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (projectRes.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const project = projectRes.rows[0];

    // Get assigned team members
    const membersRes = await query(
      `SELECT pm.id as assignment_id, pm.role_in_project, pm.allocation_percentage, pm.assigned_at,
              u.id as user_id, u.employee_id, u.full_name, u.email, u.designation,
              d.name as user_department_name
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE pm.project_id = $1
       ORDER BY pm.allocation_percentage DESC`,
      [id]
    );

    project.members = membersRes.rows;

    return res.json(project);
  } catch (err) {
    console.error('getProjectById error:', err);
    return res.status(500).json({ error: 'Failed to retrieve project details' });
  }
}

async function createProject(req, res) {
  try {
    const {
      code,
      title,
      description,
      department_id,
      section_id,
      lead_id,
      project_lead_id,
      priority,
      status,
      start_date,
      target_completion_date,
      end_date,
      completion_percentage,
      progress_percentage,
      allocated_budget,
      budget_allocated,
      spent_budget
    } = req.body;

    const resolvedLead = lead_id || project_lead_id;
    const resolvedTargetDate = target_completion_date || end_date;
    const allocBudget = parseFloat(allocated_budget !== undefined ? allocated_budget : budget_allocated) || 0;
    const spentBudget = parseFloat(spent_budget) || 0;
    const compPct = parseInt(completion_percentage !== undefined ? completion_percentage : progress_percentage, 10) || 0;

    if (!code || !title || !department_id || !resolvedLead || !start_date || !resolvedTargetDate) {
      return res.status(400).json({ error: 'Code, Title, Department, Project Lead, Start Date, and Target Date are required' });
    }

    const checkCode = await query('SELECT id FROM projects WHERE LOWER(code) = LOWER($1)', [code.trim()]);
    if (checkCode.rows.length > 0) {
      return res.status(400).json({ error: `Project code '${code}' already exists` });
    }

    const id = uuidv4();

    await query(
      `INSERT INTO projects (
        id, code, title, description, department_id, section_id, lead_id,
        priority, status, start_date, target_completion_date,
        completion_percentage, allocated_budget, spent_budget
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        id,
        code.trim().toUpperCase(),
        title.trim(),
        description || '',
        department_id,
        section_id || null,
        resolvedLead,
        priority || 'MEDIUM',
        status || 'PLANNING',
        start_date,
        resolvedTargetDate,
        compPct,
        allocBudget,
        spentBudget
      ]
    );

    // Also auto-add the Lead as a member with 40% default allocation if not already
    await query(
      `INSERT INTO project_members (id, project_id, user_id, role_in_project, allocation_percentage)
       VALUES ($1, $2, $3, 'Project Lead / Director', 40)`,
      [uuidv4(), id, resolvedLead]
    );

    await recordAudit(
      req.user?.id || 'system',
      'CREATE_PROJECT',
      'PROJECT',
      id,
      { code: code.toUpperCase(), title, allocated_budget: allocBudget },
      req.ip
    );

    const newProject = await query(
      `SELECT p.*, d.name as department_name, u.full_name as lead_name
       FROM projects p
       JOIN departments d ON p.department_id = d.id
       JOIN users u ON p.lead_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    return res.status(201).json(newProject.rows[0]);
  } catch (err) {
    console.error('createProject error:', err);
    return res.status(500).json({ error: 'Failed to create project: ' + err.message });
  }
}

async function updateProject(req, res) {
  try {
    const { id } = req.params;
    const {
      code,
      title,
      description,
      department_id,
      section_id,
      lead_id,
      project_lead_id,
      priority,
      status,
      start_date,
      target_completion_date,
      end_date,
      completion_percentage,
      progress_percentage,
      allocated_budget,
      budget_allocated,
      spent_budget
    } = req.body;

    const existing = await query('SELECT * FROM projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const cur = existing.rows[0];
    const updatedCode = code ? code.trim().toUpperCase() : cur.code;
    const updatedTitle = title ? title.trim() : cur.title;
    const updatedDesc = description !== undefined ? description : cur.description;
    const updatedDept = department_id !== undefined ? (department_id && String(department_id).trim() ? String(department_id).trim() : null) : cur.department_id;
    const updatedSec = section_id !== undefined ? (section_id && String(section_id).trim() ? String(section_id).trim() : null) : cur.section_id;

    const inputLead = lead_id !== undefined ? lead_id : project_lead_id;
    const updatedLead = inputLead !== undefined ? (inputLead && String(inputLead).trim() ? String(inputLead).trim() : null) : cur.lead_id;

    const updatedPriority = priority !== undefined ? priority : cur.priority;
    const updatedStatus = status !== undefined ? status : cur.status;
    const updatedStart = start_date !== undefined ? start_date : cur.start_date;

    const inputTarget = target_completion_date !== undefined ? target_completion_date : end_date;
    const updatedTarget = inputTarget !== undefined ? inputTarget : cur.target_completion_date;

    const inputComp = completion_percentage !== undefined ? completion_percentage : progress_percentage;
    const updatedProgress = inputComp !== undefined ? parseInt(inputComp, 10) : cur.completion_percentage;

    const inputAlloc = allocated_budget !== undefined ? allocated_budget : budget_allocated;
    const updatedAlloc = inputAlloc !== undefined ? parseFloat(inputAlloc) : cur.allocated_budget;

    const updatedSpent = spent_budget !== undefined ? parseFloat(spent_budget) : cur.spent_budget;

    await query(
      `UPDATE projects
       SET code = $1, title = $2, description = $3, department_id = $4, section_id = $5,
           lead_id = $6, priority = $7, status = $8, start_date = $9, target_completion_date = $10,
           completion_percentage = $11, allocated_budget = $12, spent_budget = $13, updated_at = CURRENT_TIMESTAMP
       WHERE id = $14`,
      [
        updatedCode,
        updatedTitle,
        updatedDesc,
        updatedDept,
        updatedSec,
        updatedLead,
        updatedPriority,
        updatedStatus,
        updatedStart,
        updatedTarget,
        updatedProgress,
        updatedAlloc,
        updatedSpent,
        id
      ]
    );

    await recordAudit(
      req.user?.id || 'system',
      'UPDATE_PROJECT',
      'PROJECT',
      id,
      { code: updatedCode, title: updatedTitle, progress: updatedProgress, status: updatedStatus },
      req.ip
    );

    const result = await query(
      `SELECT p.*, d.name as department_name, u.full_name as lead_name
       FROM projects p
       JOIN departments d ON p.department_id = d.id
       JOIN users u ON p.lead_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    return res.json(result.rows[0]);
  } catch (err) {
    console.error('updateProject error:', err);
    return res.status(500).json({ error: 'Failed to update project: ' + err.message });
  }
}

async function deleteProject(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT * FROM projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await query('DELETE FROM project_members WHERE project_id = $1', [id]);
    await query('DELETE FROM projects WHERE id = $1', [id]);

    await recordAudit(
      req.user?.id || 'system',
      'DELETE_PROJECT',
      'PROJECT',
      id,
      { title: existing.rows[0].title, code: existing.rows[0].code },
      req.ip
    );

    return res.json({ message: `Project '${existing.rows[0].title}' deleted successfully` });
  } catch (err) {
    console.error('deleteProject error:', err);
    return res.status(500).json({ error: 'Failed to delete project: ' + err.message });
  }
}

async function addProjectMember(req, res) {
  try {
    const { id } = req.params;
    const { user_id, role_in_project, allocation_percentage } = req.body;

    if (!user_id || !role_in_project) {
      return res.status(400).json({ error: 'User ID and Role in Project are required' });
    }

    const userCheck = await query('SELECT id, full_name FROM users WHERE id = $1', [user_id]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member does not exist' });
    }

    const alloc = parseInt(allocation_percentage, 10) || 50;

    // Check if already allocated
    const existing = await query('SELECT * FROM project_members WHERE project_id = $1 AND user_id = $2', [id, user_id]);
    if (existing.rows.length > 0) {
      // Update allocation
      await query(
        `UPDATE project_members SET role_in_project = $1, allocation_percentage = $2 WHERE project_id = $3 AND user_id = $4`,
        [role_in_project.trim(), alloc, id, user_id]
      );
    } else {
      await query(
        `INSERT INTO project_members (id, project_id, user_id, role_in_project, allocation_percentage)
         VALUES ($1, $2, $3, $4, $5)`,
        [uuidv4(), id, user_id, role_in_project.trim(), alloc]
      );
    }

    await recordAudit(
      req.user?.id || 'system',
      'ASSIGN_PROJECT_RESOURCE',
      'PROJECT',
      id,
      { user_id, staff_name: userCheck.rows[0].full_name, allocation_percentage: alloc, role: role_in_project },
      req.ip
    );

    return res.status(201).json({ message: `Resource ${userCheck.rows[0].full_name} allocated to project at ${alloc}% workload` });
  } catch (err) {
    console.error('addProjectMember error:', err);
    return res.status(500).json({ error: 'Failed to assign resource: ' + err.message });
  }
}

async function removeProjectMember(req, res) {
  try {
    const { id, userId } = req.params;

    await query('DELETE FROM project_members WHERE project_id = $1 AND user_id = $2', [id, userId]);

    await recordAudit(
      req.user?.id || 'system',
      'REMOVE_PROJECT_RESOURCE',
      'PROJECT',
      id,
      { removed_user_id: userId },
      req.ip
    );

    return res.json({ message: 'Resource removed from project' });
  } catch (err) {
    console.error('removeProjectMember error:', err);
    return res.status(500).json({ error: 'Failed to remove member: ' + err.message });
  }
}

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember
};
