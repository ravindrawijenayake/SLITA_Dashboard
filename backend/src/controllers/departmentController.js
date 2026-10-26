const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

async function getAllWings(req, res) {
  try {
    const wings = await query(`
      SELECT w.*, u.full_name as head_name, u.designation as head_designation,
             COUNT(DISTINCT d.id) as departments_count,
             COUNT(DISTINCT staff.id) as personnel_count
      FROM wings w
      LEFT JOIN users u ON w.head_user_id = u.id
      LEFT JOIN departments d ON d.wing_id = w.id AND d.is_active = TRUE
      LEFT JOIN users staff ON staff.wing_id = w.id AND staff.status = 'ACTIVE'
      GROUP BY w.id, u.full_name, u.designation
      ORDER BY w.code ASC
    `);
    return res.json(wings.rows);
  } catch (err) {
    console.error('getAllWings error:', err);
    return res.status(500).json({ error: 'Failed to retrieve wings' });
  }
}

async function getAllDepartments(req, res) {
  try {
    const depts = await query(
      `SELECT d.*, 
              w.name as wing_name, w.code as wing_code,
              u.full_name as head_name, u.email as head_email, u.designation as head_designation,
              COUNT(DISTINCT s.id) as sections_count,
              COUNT(DISTINCT staff.id) as staff_count,
              COUNT(DISTINCT p.id) as projects_count,
              COALESCE(SUM(p.allocated_budget), 0) as total_projects_budget,
              COALESCE(SUM(p.spent_budget), 0) as total_projects_spent
       FROM departments d
       LEFT JOIN wings w ON d.wing_id = w.id
       LEFT JOIN users u ON d.head_of_department_id = u.id
       LEFT JOIN sections s ON s.department_id = d.id AND s.is_active = TRUE
       LEFT JOIN users staff ON staff.department_id = d.id AND staff.status = 'ACTIVE'
       LEFT JOIN projects p ON p.department_id = d.id
       GROUP BY d.id, w.name, w.code, u.full_name, u.email, u.designation
       ORDER BY d.created_at ASC`
    );

    return res.json(depts.rows);
  } catch (err) {
    console.error('getAllDepartments error:', err);
    return res.status(500).json({ error: 'Failed to retrieve departments' });
  }
}

async function getDepartmentById(req, res) {
  try {
    const { id } = req.params;
    const deptRes = await query(
      `SELECT d.*, w.name as wing_name, w.code as wing_code,
              u.full_name as head_name, u.email as head_email, u.designation as head_designation
       FROM departments d
       LEFT JOIN wings w ON d.wing_id = w.id
       LEFT JOIN users u ON d.head_of_department_id = u.id
       WHERE d.id = $1`,
      [id]
    );

    if (deptRes.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const dept = deptRes.rows[0];

    // Get Sections
    const sectionsRes = await query(
      `SELECT s.*, u.full_name as head_name, COUNT(staff.id) as staff_count
       FROM sections s
       LEFT JOIN users u ON s.head_of_section_id = u.id
       LEFT JOIN users staff ON staff.section_id = s.id AND staff.status = 'ACTIVE'
       WHERE s.department_id = $1
       GROUP BY s.id, u.full_name
       ORDER BY s.created_at ASC`,
      [id]
    );
    dept.sections = sectionsRes.rows;

    // Get Staff
    const staffRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.designation, u.salary_cadre, u.rank_level, u.status,
              r.name as role_name, r.display_name as role_display_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.department_id = $1 AND u.status = 'ACTIVE'
       ORDER BY u.rank_level DESC, u.full_name ASC`,
      [id]
    );
    dept.staff = staffRes.rows;

    return res.json(dept);
  } catch (err) {
    console.error('getDepartmentById error:', err);
    return res.status(500).json({ error: 'Failed to retrieve department details' });
  }
}

async function createDepartment(req, res) {
  try {
    const { code, name, description, wing_id, head_of_department_id, budget_allocated } = req.body;

    if (!code || !name) {
      return res.status(400).json({ error: 'Department Code and Name are required' });
    }

    const checkCode = await query('SELECT id FROM departments WHERE LOWER(code) = LOWER($1)', [code.trim()]);
    if (checkCode.rows.length > 0) {
      return res.status(400).json({ error: 'Department code already exists' });
    }

    const id = `dept-${uuidv4().substring(0, 8)}`;
    await query(
      `INSERT INTO departments (id, wing_id, code, name, description, head_of_department_id, budget_allocated)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        wing_id || null,
        code.trim().toUpperCase(),
        name.trim(),
        description || '',
        head_of_department_id || null,
        budget_allocated ? parseFloat(budget_allocated) : 0.00
      ]
    );

    await recordAudit(
      req.user?.id || 'system',
      'CREATE_DEPARTMENT',
      'DEPARTMENT',
      id,
      { code, name, wing_id },
      req.ip
    );

    const newDept = await query('SELECT * FROM departments WHERE id = $1', [id]);
    return res.status(201).json(newDept.rows[0]);
  } catch (err) {
    console.error('createDepartment error:', err);
    return res.status(500).json({ error: 'Failed to create department' });
  }
}

async function updateDepartment(req, res) {
  try {
    const { id } = req.params;
    const { code, name, description, wing_id, head_of_department_id, budget_allocated, is_active } = req.body;

    const existing = await query('SELECT * FROM departments WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    if (code) {
      const checkCode = await query('SELECT id FROM departments WHERE LOWER(code) = LOWER($1) AND id != $2', [code.trim(), id]);
      if (checkCode.rows.length > 0) {
        return res.status(400).json({ error: 'Department code already in use' });
      }
    }

    await query(
      `UPDATE departments 
       SET code = COALESCE($1, code),
           name = COALESCE($2, name),
           description = COALESCE($3, description),
           wing_id = CASE WHEN $4::text IS NOT NULL THEN (CASE WHEN $4 = '' THEN NULL ELSE $4 END) ELSE wing_id END,
           head_of_department_id = CASE WHEN $5::text IS NOT NULL THEN (CASE WHEN $5 = '' THEN NULL ELSE $5 END) ELSE head_of_department_id END,
           budget_allocated = COALESCE($6, budget_allocated),
           is_active = COALESCE($7, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8`,
      [
        code ? code.trim().toUpperCase() : null,
        name ? name.trim() : null,
        description !== undefined ? description : null,
        wing_id !== undefined ? (wing_id ? String(wing_id).trim() : '') : null,
        head_of_department_id !== undefined ? (head_of_department_id ? String(head_of_department_id).trim() : '') : null,
        budget_allocated !== undefined && budget_allocated !== '' ? parseFloat(budget_allocated) : null,
        is_active !== undefined ? is_active : null,
        id
      ]
    );

    await recordAudit(
      req.user?.id || 'system',
      'UPDATE_DEPARTMENT',
      'DEPARTMENT',
      id,
      { code, name },
      req.ip
    );

    const updated = await query('SELECT * FROM departments WHERE id = $1', [id]);
    return res.json(updated.rows[0]);
  } catch (err) {
    console.error('updateDepartment error:', err);
    return res.status(500).json({ error: 'Failed to update department' });
  }
}

async function deleteDepartment(req, res) {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM departments WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    await query('DELETE FROM departments WHERE id = $1', [id]);

    await recordAudit(
      req.user?.id || 'system',
      'DELETE_DEPARTMENT',
      'DEPARTMENT',
      id,
      { department: existing.rows[0].name },
      req.ip
    );

    return res.json({ message: 'Department deleted successfully' });
  } catch (err) {
    console.error('deleteDepartment error:', err);
    return res.status(500).json({ error: 'Failed to delete department' });
  }
}

module.exports = {
  getAllWings,
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment
};
