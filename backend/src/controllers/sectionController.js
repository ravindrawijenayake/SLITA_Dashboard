const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

async function getAllSections(req, res) {
  try {
    const { department_id } = req.query;
    let sql = `
      SELECT s.*, d.name as department_name, d.code as department_code,
             u.full_name as head_name,
             COUNT(DISTINCT staff.id) as staff_count,
             COUNT(DISTINCT p.id) as projects_count
      FROM sections s
      JOIN departments d ON s.department_id = d.id
      LEFT JOIN users u ON s.head_of_section_id = u.id
      LEFT JOIN users staff ON staff.section_id = s.id AND staff.status = 'ACTIVE'
      LEFT JOIN projects p ON p.section_id = s.id
    `;
    const params = [];

    if (department_id) {
      sql += ` WHERE s.department_id = $1`;
      params.push(department_id);
    }

    sql += ` GROUP BY s.id, d.name, d.code, u.full_name ORDER BY d.name ASC, s.name ASC`;

    const sections = await query(sql, params);
    return res.json(sections.rows);
  } catch (err) {
    console.error('getAllSections error:', err);
    return res.status(500).json({ error: 'Failed to retrieve sections' });
  }
}

async function createSection(req, res) {
  try {
    const { department_id, code, name, description, head_of_section_id } = req.body;
    if (!department_id || !code || !name) {
      return res.status(400).json({ error: 'Department ID, section code, and name are required' });
    }

    const deptCheck = await query('SELECT id FROM departments WHERE id = $1', [department_id]);
    if (deptCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Target Department does not exist' });
    }

    const codeCheck = await query('SELECT id FROM sections WHERE LOWER(code) = LOWER($1)', [code.trim()]);
    if (codeCheck.rows.length > 0) {
      return res.status(400).json({ error: `Section code '${code}' is already registered` });
    }

    const id = uuidv4();
    await query(
      `INSERT INTO sections (id, department_id, code, name, description, head_of_section_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
      [id, department_id, code.trim().toUpperCase(), name.trim(), description || '', head_of_section_id || null]
    );

    await recordAudit(
      req.user?.id || 'system',
      'CREATE_SECTION',
      'SECTION',
      id,
      { code: code.toUpperCase(), name, department_id },
      req.ip
    );

    const newSec = await query(
      `SELECT s.*, d.name as department_name FROM sections s JOIN departments d ON s.department_id = d.id WHERE s.id = $1`,
      [id]
    );
    return res.status(201).json(newSec.rows[0]);
  } catch (err) {
    console.error('createSection error:', err);
    return res.status(500).json({ error: 'Failed to create section: ' + err.message });
  }
}

async function updateSection(req, res) {
  try {
    const { id } = req.params;
    const { department_id, code, name, description, head_of_section_id, is_active } = req.body;

    const existing = await query('SELECT * FROM sections WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (code) {
      const codeCheck = await query('SELECT id FROM sections WHERE LOWER(code) = LOWER($1) AND id != $2', [code.trim(), id]);
      if (codeCheck.rows.length > 0) {
        return res.status(400).json({ error: `Code '${code}' is already registered to another section` });
      }
    }

    const current = existing.rows[0];
    const updatedDept = department_id || current.department_id;
    const updatedCode = code ? code.trim().toUpperCase() : current.code;
    const updatedName = name ? name.trim() : current.name;
    const updatedDesc = description !== undefined ? description : current.description;
    const updatedHead = head_of_section_id !== undefined ? (head_of_section_id && String(head_of_section_id).trim() ? String(head_of_section_id).trim() : null) : current.head_of_section_id;
    const updatedActive = is_active !== undefined ? Boolean(is_active) : current.is_active;

    await query(
      `UPDATE sections
       SET department_id = $1, code = $2, name = $3, description = $4, head_of_section_id = $5, is_active = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7`,
      [updatedDept, updatedCode, updatedName, updatedDesc, updatedHead, updatedActive, id]
    );

    await recordAudit(
      req.user?.id || 'system',
      'UPDATE_SECTION',
      'SECTION',
      id,
      { code: updatedCode, name: updatedName },
      req.ip
    );

    const result = await query(
      `SELECT s.*, d.name as department_name FROM sections s JOIN departments d ON s.department_id = d.id WHERE s.id = $1`,
      [id]
    );
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('updateSection error:', err);
    return res.status(500).json({ error: 'Failed to update section: ' + err.message });
  }
}

async function deleteSection(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT * FROM sections WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Section not found' });
    }

    const staffCheck = await query('SELECT count(*) as count FROM users WHERE section_id = $1 AND status = \'ACTIVE\'', [id]);
    const activeStaff = parseInt(staffCheck.rows[0].count, 10);

    if (activeStaff > 0) {
      return res.status(400).json({
        error: `Cannot delete section: There are currently ${activeStaff} staff member(s) assigned to this section. Please reassign them first.`
      });
    }

    await query('DELETE FROM sections WHERE id = $1', [id]);

    await recordAudit(
      req.user?.id || 'system',
      'DELETE_SECTION',
      'SECTION',
      id,
      { name: existing.rows[0].name, code: existing.rows[0].code },
      req.ip
    );

    return res.json({ message: `Section '${existing.rows[0].name}' deleted successfully` });
  } catch (err) {
    console.error('deleteSection error:', err);
    return res.status(500).json({ error: 'Failed to delete section: ' + err.message });
  }
}

module.exports = {
  getAllSections,
  createSection,
  updateSection,
  deleteSection
};
