const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

async function getAllUsers(req, res) {
  try {
    const { department_id, section_id, role_id, status, search } = req.query;

    let sql = `
      SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation,
             u.department_id, u.section_id, u.role_id, u.status, u.avatar_url, u.created_at,
             u.reports_to_id, u.salary_cadre, u.rank_level, u.wing_id,
             r.name as role_name, r.display_name as role_display_name,
             d.name as department_name, d.code as department_code,
             s.name as section_name, s.code as section_code,
             w.name as wing_name,
             sup.full_name as supervisor_name, sup.designation as supervisor_designation,
             COALESCE(SUM(pm.allocation_percentage), 0) as total_workload_percentage,
             COUNT(DISTINCT pm.project_id) as assigned_projects_count
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN sections s ON u.section_id = s.id
      LEFT JOIN wings w ON u.wing_id = w.id
      LEFT JOIN users sup ON u.reports_to_id = sup.id
      LEFT JOIN project_members pm ON pm.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (department_id) {
      params.push(department_id);
      sql += ` AND u.department_id = $${params.length}`;
    }

    if (section_id) {
      params.push(section_id);
      sql += ` AND u.section_id = $${params.length}`;
    }

    if (role_id) {
      params.push(role_id);
      sql += ` AND u.role_id = $${params.length}`;
    }

    if (status) {
      params.push(status);
      sql += ` AND u.status = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(u.full_name) LIKE $${params.length} OR LOWER(u.email) LIKE $${params.length} OR LOWER(u.employee_id) LIKE $${params.length} OR LOWER(u.designation) LIKE $${params.length})`;
    }

    sql += `
      GROUP BY u.id, r.name, r.display_name, d.name, d.code, s.name, s.code, w.name, sup.full_name, sup.designation
      ORDER BY u.created_at DESC
    `;

    const users = await query(sql, params);
    return res.json(users.rows);
  } catch (err) {
    console.error('getAllUsers error:', err);
    return res.status(500).json({ error: 'Failed to retrieve staff directory' });
  }
}

async function getUserById(req, res) {
  try {
    const { id } = req.params;

    const userRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation,
              u.department_id, u.section_id, u.role_id, u.status, u.avatar_url, u.created_at,
              u.reports_to_id, u.salary_cadre, u.rank_level, u.wing_id,
              r.name as role_name, r.display_name as role_display_name, r.permissions,
              d.name as department_name, d.code as department_code,
              s.name as section_name, s.code as section_code,
              w.name as wing_name,
              sup.full_name as supervisor_name, sup.designation as supervisor_designation
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN users sup ON u.reports_to_id = sup.id
       WHERE u.id = $1`,
      [id]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    const user = userRes.rows[0];

    // Get Assigned Projects
    const projectsRes = await query(
      `SELECT p.id, p.code, p.title, p.priority, p.status, p.completion_percentage,
              pm.role_in_project, pm.allocation_percentage, pm.assigned_at
       FROM project_members pm
       JOIN projects p ON pm.project_id = p.id
       WHERE pm.user_id = $1
       ORDER BY p.start_date DESC`,
      [id]
    );

    user.assigned_projects = projectsRes.rows;
    user.total_workload_percentage = projectsRes.rows.reduce((acc, curr) => acc + (parseInt(curr.allocation_percentage, 10) || 0), 0);

    return res.json(user);
  } catch (err) {
    console.error('getUserById error:', err);
    return res.status(500).json({ error: 'Failed to retrieve staff details' });
  }
}

async function createUser(req, res) {
  try {
    const {
      employee_id,
      full_name,
      email,
      password,
      phone,
      designation,
      department_id,
      section_id,
      role_id,
      reports_to_id,
      salary_cadre,
      rank_level,
      wing_id
    } = req.body;

    if (!employee_id || !full_name || !email || !designation || !role_id) {
      return res.status(400).json({ error: 'Employee ID, Full Name, Email, Designation, and Role are mandatory' });
    }

    const checkExisting = await query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(employee_id) = LOWER($2)',
      [email.trim(), employee_id.trim()]
    );
    if (checkExisting.rows.length > 0) {
      return res.status(400).json({ error: 'A staff member with this Email or Employee ID already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password || 'Password123!', salt);

    const id = uuidv4();
    const supId = reports_to_id && String(reports_to_id).trim() ? String(reports_to_id).trim() : null;
    const cadre = salary_cadre && String(salary_cadre).trim() ? String(salary_cadre).trim() : null;
    const rank = rank_level !== undefined && rank_level !== null ? parseInt(rank_level, 10) : 5;
    const wing = wing_id && String(wing_id).trim() ? String(wing_id).trim() : null;

    await query(
      `INSERT INTO users (id, employee_id, full_name, email, password_hash, phone, designation, department_id, section_id, role_id, status, reports_to_id, salary_cadre, rank_level, wing_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE', $11, $12, $13, $14)`,
      [id, employee_id.trim().toUpperCase(), full_name.trim(), email.trim().toLowerCase(), passwordHash, phone || '', designation.trim(), department_id || null, section_id || null, role_id, supId, cadre, rank, wing]
    );

    await recordAudit(
      req.user?.id || 'system',
      'CREATE_USER',
      'USER',
      id,
      { employee_id, full_name, email, designation, role_id, reports_to_id: supId },
      req.ip
    );

    const newUser = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation, u.status,
              u.reports_to_id, u.salary_cadre, u.rank_level, u.wing_id,
              r.name as role_name, r.display_name as role_display_name,
              d.name as department_name, s.name as section_name, w.name as wing_name,
              sup.full_name as supervisor_name, sup.designation as supervisor_designation
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN users sup ON u.reports_to_id = sup.id
       WHERE u.id = $1`,
      [id]
    );

    return res.status(201).json(newUser.rows[0]);
  } catch (err) {
    console.error('createUser error:', err);
    return res.status(500).json({ error: 'Failed to create staff account: ' + err.message });
  }
}

async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const {
      employee_id,
      full_name,
      email,
      phone,
      designation,
      department_id,
      section_id,
      role_id,
      status,
      salary_cadre,
      rank_level,
      wing_id,
      reports_to_id,
      password
    } = req.body;

    const existing = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    if (reports_to_id && String(reports_to_id).trim() === String(id)) {
      return res.status(400).json({ error: 'A staff member cannot be designated as their own Immediate Supervisor' });
    }

    if (email) {
      const emailCheck = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id != $2', [email.trim(), id]);
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({ error: 'Email is already used by another staff member' });
      }
    }

    const current = existing.rows[0];
    const updatedEmpId = employee_id ? employee_id.trim().toUpperCase() : current.employee_id;
    const updatedName = full_name ? full_name.trim() : current.full_name;
    const updatedEmail = email ? email.trim().toLowerCase() : current.email;
    const updatedPhone = phone !== undefined ? phone : current.phone;
    const updatedDesignation = designation ? designation.trim() : current.designation;
    const updatedDept = department_id !== undefined ? (department_id && String(department_id).trim() ? String(department_id).trim() : null) : current.department_id;
    const updatedSection = section_id !== undefined ? (section_id && String(section_id).trim() ? String(section_id).trim() : null) : current.section_id;
    const updatedRole = role_id !== undefined ? role_id : current.role_id;
    const updatedStatus = status !== undefined ? status : current.status;
    const updatedCadre = salary_cadre !== undefined ? (salary_cadre && String(salary_cadre).trim() ? String(salary_cadre).trim() : null) : current.salary_cadre;
    const updatedRank = rank_level !== undefined ? parseInt(rank_level, 10) : current.rank_level;
    const updatedSupervisor = reports_to_id !== undefined ? (reports_to_id && String(reports_to_id).trim() ? String(reports_to_id).trim() : null) : current.reports_to_id;

    // Determine wing_id: if wing_id provided use it, else if department changed sync with department wing
    let updatedWing = wing_id !== undefined ? (wing_id && String(wing_id).trim() ? String(wing_id).trim() : null) : current.wing_id;
    if (department_id !== undefined && updatedDept && wing_id === undefined) {
      const dWing = await query('SELECT wing_id FROM departments WHERE id = $1', [updatedDept]);
      if (dWing.rows.length > 0 && dWing.rows[0].wing_id) {
        updatedWing = dWing.rows[0].wing_id;
      }
    }

    let passwordClause = '';
    const params = [
      updatedEmpId,
      updatedName,
      updatedEmail,
      updatedPhone,
      updatedDesignation,
      updatedDept,
      updatedSection,
      updatedRole,
      updatedStatus,
      updatedCadre,
      updatedRank,
      updatedWing,
      updatedSupervisor
    ];

    if (password && password.trim()) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password.trim(), salt);
      params.push(passwordHash);
      passwordClause = `, password_hash = $${params.length}`;
    }

    params.push(id);

    await query(
      `UPDATE users
       SET employee_id = $1, full_name = $2, email = $3, phone = $4, designation = $5,
           department_id = $6, section_id = $7, role_id = $8, status = $9,
           salary_cadre = $10, rank_level = $11, wing_id = $12, reports_to_id = $13${passwordClause}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${params.length}`,
      params
    );

    await recordAudit(
      req.user?.id || 'system',
      'UPDATE_USER',
      'USER',
      id,
      { employee_id: updatedEmpId, full_name: updatedName, role_id: updatedRole, status: updatedStatus, reports_to_id: updatedSupervisor },
      req.ip
    );

    const result = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation, u.status,
              u.reports_to_id, u.salary_cadre, u.rank_level, u.wing_id, u.department_id, u.section_id,
              r.name as role_name, r.display_name as role_display_name,
              d.name as department_name, s.name as section_name, w.name as wing_name,
              sup.full_name as supervisor_name, sup.designation as supervisor_designation
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN users sup ON u.reports_to_id = sup.id
       WHERE u.id = $1`,
      [id]
    );

    return res.json(result.rows[0]);
  } catch (err) {
    console.error('updateUser error:', err);
    return res.status(500).json({ error: 'Failed to update staff account: ' + err.message });
  }
}

async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role_id } = req.body;

    if (!role_id) {
      return res.status(400).json({ error: 'Role ID is required' });
    }

    const roleCheck = await query('SELECT * FROM roles WHERE id = $1', [role_id]);
    if (roleCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Role does not exist' });
    }

    await query('UPDATE users SET role_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [role_id, id]);

    await recordAudit(
      req.user?.id || 'system',
      'CHANGE_USER_ROLE',
      'USER',
      id,
      { new_role: roleCheck.rows[0].name },
      req.ip
    );

    return res.json({ message: `Role updated to ${roleCheck.rows[0].display_name}` });
  } catch (err) {
    console.error('updateUserRole error:', err);
    return res.status(500).json({ error: 'Failed to update role' });
  }
}

async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Rather than hard delete and cascade break project leads, set status to INACTIVE
    await query('UPDATE users SET status = \'INACTIVE\', updated_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);

    await recordAudit(
      req.user?.id || 'system',
      'DEACTIVATE_USER',
      'USER',
      id,
      { email: existing.rows[0].email, full_name: existing.rows[0].full_name },
      req.ip
    );

    return res.json({ message: `Staff member '${existing.rows[0].full_name}' deactivated successfully` });
  } catch (err) {
    console.error('deleteUser error:', err);
    return res.status(500).json({ error: 'Failed to deactivate user: ' + err.message });
  }
}

async function getAllRoles(req, res) {
  try {
    const roles = await query('SELECT * FROM roles ORDER BY CASE WHEN name = \'SUPER_ADMIN\' THEN 1 WHEN name = \'EXECUTIVE\' THEN 2 ELSE 3 END');
    return res.json(roles.rows);
  } catch (err) {
    console.error('getAllRoles error:', err);
    return res.status(500).json({ error: 'Failed to retrieve roles' });
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  deleteUser,
  getAllRoles
};
