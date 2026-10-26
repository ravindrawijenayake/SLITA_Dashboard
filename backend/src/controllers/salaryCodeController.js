const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Get all salary codes
async function getAllSalaryCodes(req, res) {
  try {
    const { all } = req.query;
    let sql = 'SELECT * FROM salary_codes';
    if (!all || all !== 'true') {
      sql += ' WHERE is_active = TRUE';
    }
    sql += ' ORDER BY minimum_basic DESC, code ASC';

    const result = await query(sql);
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllSalaryCodes error:', err);
    return res.status(500).json({ error: 'Failed to retrieve salary codes: ' + err.message });
  }
}

// Create new salary code (Super Admin strictly)
async function createSalaryCode(req, res) {
  try {
    const user = req.user;
    const { code, title, category, salary_scale, minimum_basic, maximum_basic, description } = req.body;

    if (!code || !title) {
      return res.status(400).json({ error: 'Salary Code and Title are mandatory.' });
    }

    const checkCode = await query('SELECT id FROM salary_codes WHERE LOWER(code) = LOWER($1)', [code.trim()]);
    if (checkCode.rows.length > 0) {
      return res.status(400).json({ error: `Salary Code '${code.trim().toUpperCase()}' already exists.` });
    }

    const id = `sc-${uuidv4().substring(0, 8)}`;
    const minVal = parseFloat(minimum_basic) || 0.00;
    const maxVal = parseFloat(maximum_basic) || 0.00;

    await query(
      `INSERT INTO salary_codes (id, code, title, category, salary_scale, minimum_basic, maximum_basic, description, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
      [
        id,
        code.trim().toUpperCase(),
        title.trim(),
        category || 'OPERATIONAL_SUPPORT',
        salary_scale ? salary_scale.trim() : null,
        minVal,
        maxVal,
        description ? description.trim() : null
      ]
    );

    await recordAudit(user.id, 'CREATE_SALARY_CODE', 'SALARY_CODE', id, { code: code.toUpperCase(), title }, req.ip);

    const created = await query('SELECT * FROM salary_codes WHERE id = $1', [id]);
    return res.status(201).json(created.rows[0]);
  } catch (err) {
    console.error('createSalaryCode error:', err);
    return res.status(500).json({ error: 'Failed to create salary code: ' + err.message });
  }
}

// Update salary code (Super Admin strictly)
async function updateSalaryCode(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const { code, title, category, salary_scale, minimum_basic, maximum_basic, description, is_active } = req.body;

    const existing = await query('SELECT * FROM salary_codes WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Salary Code record not found.' });
    }

    if (code) {
      const codeCheck = await query('SELECT id FROM salary_codes WHERE LOWER(code) = LOWER($1) AND id != $2', [code.trim(), id]);
      if (codeCheck.rows.length > 0) {
        return res.status(400).json({ error: `Salary Code '${code.trim().toUpperCase()}' is already in use.` });
      }
    }

    const cur = existing.rows[0];
    const updatedCode = code ? code.trim().toUpperCase() : cur.code;
    const updatedTitle = title ? title.trim() : cur.title;
    const updatedCategory = category !== undefined ? category : cur.category;
    const updatedScale = salary_scale !== undefined ? salary_scale : cur.salary_scale;
    const updatedMin = minimum_basic !== undefined ? parseFloat(minimum_basic) : cur.minimum_basic;
    const updatedMax = maximum_basic !== undefined ? parseFloat(maximum_basic) : cur.maximum_basic;
    const updatedDesc = description !== undefined ? description : cur.description;
    const updatedActive = is_active !== undefined ? Boolean(is_active) : cur.is_active;

    await query(
      `UPDATE salary_codes
       SET code = $1, title = $2, category = $3, salary_scale = $4, minimum_basic = $5,
           maximum_basic = $6, description = $7, is_active = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9`,
      [updatedCode, updatedTitle, updatedCategory, updatedScale, updatedMin, updatedMax, updatedDesc, updatedActive, id]
    );

    await recordAudit(user.id, 'UPDATE_SALARY_CODE', 'SALARY_CODE', id, { code: updatedCode, title: updatedTitle }, req.ip);

    const updated = await query('SELECT * FROM salary_codes WHERE id = $1', [id]);
    return res.json(updated.rows[0]);
  } catch (err) {
    console.error('updateSalaryCode error:', err);
    return res.status(500).json({ error: 'Failed to update salary code: ' + err.message });
  }
}

// Delete / Deactivate salary code (Super Admin strictly)
async function deleteSalaryCode(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const existing = await query('SELECT * FROM salary_codes WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Salary Code record not found.' });
    }

    const targetCode = existing.rows[0].code;

    // Check if any users currently assigned this salary code/cadre
    const staffCheck = await query(
      'SELECT count(*) as count FROM users WHERE LOWER(salary_cadre) LIKE LOWER($1)',
      [`%${targetCode}%`]
    );
    const assignedStaff = parseInt(staffCheck.rows[0]?.count || 0, 10);

    if (assignedStaff > 0) {
      // Soft-deactivate to avoid breaking existing staff records
      await query('UPDATE salary_codes SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);
      await recordAudit(user.id, 'DEACTIVATE_SALARY_CODE', 'SALARY_CODE', id, { code: targetCode, assignedStaff }, req.ip);
      return res.json({
        message: `Salary Code '${targetCode}' has been deactivated (archived) rather than deleted because ${assignedStaff} staff member(s) are assigned to it.`
      });
    }

    // Hard delete if no staff reference
    await query('DELETE FROM salary_codes WHERE id = $1', [id]);
    await recordAudit(user.id, 'DELETE_SALARY_CODE', 'SALARY_CODE', id, { code: targetCode }, req.ip);

    return res.json({ message: `Salary Code '${targetCode}' removed successfully.` });
  } catch (err) {
    console.error('deleteSalaryCode error:', err);
    return res.status(500).json({ error: 'Failed to delete salary code: ' + err.message });
  }
}

module.exports = {
  getAllSalaryCodes,
  createSalaryCode,
  updateSalaryCode,
  deleteSalaryCode
};
