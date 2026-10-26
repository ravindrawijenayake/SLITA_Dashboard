const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { JWT_SECRET, recordAudit } = require('../middleware/auth');

const SLITA_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@slita\.ac\.lk$/i;

async function register(req, res) {
  try {
    const {
      employee_id,
      full_name,
      email,
      password,
      phone,
      designation,
      salary_cadre,
      wing_id,
      department_id,
      section_id,
      reports_to_id
    } = req.body;

    if (!full_name || !email || !password || !designation) {
      return res.status(400).json({ error: 'Full name, SLITA email, password, and designation are required.' });
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Enforce official SLITA email domain
    if (!SLITA_EMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({
        error: 'Institutional domain violation: All accounts must use an official SLITA email address (e.g. name@slita.ac.lk).'
      });
    }

    // Check if email already registered
    const existingEmail = await query('SELECT id FROM users WHERE LOWER(email) = $1', [trimmedEmail]);
    if (existingEmail.rows.length > 0) {
      return res.status(409).json({ error: 'This SLITA email is already registered in the system.' });
    }

    // Check Employee ID
    const empId = employee_id?.trim() || `SLITA-${Math.floor(1000 + Math.random() * 9000)}`;
    const existingEmpId = await query('SELECT id FROM users WHERE employee_id = $1', [empId]);
    if (existingEmpId.rows.length > 0) {
      return res.status(409).json({ error: 'Employee ID is already in use.' });
    }

    // Determine default role & rank_level based on designation
    let roleId = 'role-staff';
    let rankLevel = 3;
    const lowerDesig = designation.toLowerCase();

    if (lowerDesig.includes('director general') || lowerDesig.includes('ceo')) {
      // DG super admin
      roleId = 'role-super-admin';
      rankLevel = 9;
    } else if (lowerDesig.includes('engineer (it)') || lowerDesig.includes('it officer')) {
      // Dedicated IT officer super admin
      roleId = 'role-super-admin';
      rankLevel = 6;
    } else if (lowerDesig.includes('chairman') || lowerDesig.includes('board of governor')) {
      roleId = 'role-chairman';
      rankLevel = 10;
    } else if (lowerDesig.includes('director') || lowerDesig.includes('dean')) {
      roleId = 'role-executive-director';
      rankLevel = 8;
    } else if (lowerDesig.includes('chief technologist') || lowerDesig.includes('chief engineer') || lowerDesig.includes('head of department') || lowerDesig.includes('accountant') || lowerDesig.includes('procurement officer') || lowerDesig.includes('registrar')) {
      roleId = 'role-dept-head';
      rankLevel = 7;
    } else if (lowerDesig.includes('senior technologist') || lowerDesig.includes('consultant') || lowerDesig.includes('administrative officer')) {
      roleId = 'role-senior-staff';
      rankLevel = 6;
    } else if (lowerDesig.includes('technologist') || lowerDesig.includes('lecturer') || lowerDesig.includes('assistant engineer') || lowerDesig.includes('accounts assistant')) {
      roleId = 'role-officer';
      rankLevel = 5;
    } else if (lowerDesig.includes('assistant technologist') || lowerDesig.includes('engineering assistant')) {
      roleId = 'role-officer';
      rankLevel = 4;
    } else if (lowerDesig.includes('management assistant')) {
      roleId = 'role-staff';
      rankLevel = 3;
    } else if (lowerDesig.includes('receptionist') || lowerDesig.includes('driver') || lowerDesig.includes('workshop')) {
      roleId = 'role-staff';
      rankLevel = 2;
    } else if (lowerDesig.includes('office aid')) {
      roleId = 'role-staff';
      rankLevel = 1;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = `usr-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO users (
        id, employee_id, full_name, email, password_hash, phone,
        designation, salary_cadre, rank_level, wing_id, department_id, section_id,
        reports_to_id, role_id, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'ACTIVE')`,
      [
        userId,
        empId,
        full_name.trim(),
        trimmedEmail,
        passwordHash,
        phone || null,
        designation.trim(),
        salary_cadre || 'Standard Cadre',
        rankLevel,
        wing_id || null,
        department_id || null,
        section_id || null,
        reports_to_id || null,
        roleId
      ]
    );

    await recordAudit(
      userId,
      'USER_REGISTER',
      'IAM',
      userId,
      { employee_id: empId, email: trimmedEmail, designation, rank_level: rankLevel },
      req.ip
    );

    // Fetch created user
    const newUserRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation,
              u.salary_cadre, u.rank_level, u.wing_id, u.department_id, u.section_id,
              u.role_id, u.status,
              r.name as role_name, r.display_name as role_display_name, r.permissions,
              w.name as wing_name, d.name as department_name, s.name as section_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       WHERE u.id = $1`,
      [userId]
    );

    const user = newUserRes.rows[0];
    const permissions = user.permissions ? JSON.parse(user.permissions) : [];

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role_name: user.role_name,
        rank_level: user.rank_level,
        department_id: user.department_id,
        wing_id: user.wing_id,
        permissions
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    user.permissions = permissions;

    return res.status(201).json({
      message: 'Registration successful. Welcome to SLITA Information System.',
      token,
      user
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error during registration: ' + err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Verify institutional domain
    if (!SLITA_EMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({
        error: 'Institutional domain violation: Please use your official SLITA email address (@slita.ac.lk).'
      });
    }

    const userRes = await query(
      `SELECT u.*, r.name as role_name, r.display_name as role_display_name, r.permissions,
              w.name as wing_name, d.name as department_name, s.name as section_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [trimmedEmail]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid SLITA institutional credentials' });
    }

    const user = userRes.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid SLITA institutional credentials' });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({ error: 'Account is currently suspended. Please contact the Director General or IT Unit.' });
    }

    const permissions = user.permissions ? JSON.parse(user.permissions) : [];

    const payload = {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role_name: user.role_name,
      rank_level: user.rank_level,
      department_id: user.department_id,
      wing_id: user.wing_id,
      permissions
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    delete user.password_hash;
    user.permissions = permissions;

    await recordAudit(user.id, 'USER_LOGIN', 'AUTH', user.id, { email: user.email }, req.ip);

    return res.json({
      message: 'Authentication successful',
      token,
      user
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during authentication' });
  }
}

async function getMe(req, res) {
  try {
    const userRes = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.phone, u.designation,
              u.salary_cadre, u.rank_level, u.wing_id, u.department_id, u.section_id,
              u.reports_to_id, u.role_id, u.status, u.avatar_url,
              r.name as role_name, r.display_name as role_display_name, r.permissions,
              w.name as wing_name, d.name as department_name, s.name as section_name,
              mgr.full_name as supervisor_name, mgr.designation as supervisor_designation
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN sections s ON u.section_id = s.id
       LEFT JOIN users mgr ON u.reports_to_id = mgr.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userRes.rows[0];
    user.permissions = user.permissions ? JSON.parse(user.permissions) : [];
    return res.json(user);
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ error: 'Failed to retrieve profile' });
  }
}

async function getQuickProfiles(req, res) {
  try {
    // Return key persona profiles representing each tier
    const profiles = await query(
      `SELECT u.id, u.employee_id, u.full_name, u.email, u.designation,
              u.salary_cadre, u.rank_level,
              r.name as role_name, r.display_name as role_display_name,
              w.name as wing_name, d.name as department_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN wings w ON u.wing_id = w.id
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.status = 'ACTIVE'
       ORDER BY u.rank_level DESC, u.full_name ASC`
    );

    return res.json(profiles.rows);
  } catch (err) {
    console.error('getQuickProfiles error:', err);
    return res.status(500).json({ error: 'Failed to fetch quick profiles' });
  }
}

module.exports = {
  register,
  login,
  getMe,
  getQuickProfiles
};
