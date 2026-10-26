const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Get all KPIs visible to the current user (filtered by hierarchy)
async function getKpis(req, res) {
  try {
    const user = req.user;
    let sql = `
      SELECT k.*, 
             u.full_name as user_name, u.designation as user_designation, u.email as user_email,
             u.salary_cadre, u.rank_level,
             ab.full_name as assigned_by_name,
             d.name as department_name, d.code as department_code,
             CASE 
               WHEN k.target_value > 0 THEN ROUND((k.achieved_value / k.target_value) * 100, 1)
               ELSE 0
             END as achievement_percentage
      FROM kpis k
      JOIN users u ON k.user_id = u.id
      JOIN users ab ON k.assigned_by_id = ab.id
      LEFT JOIN departments d ON k.department_id = d.id
    `;

    const params = [];
    const conditions = [];

    // Super admin and Chairman see all
    if (user.role_name !== 'SUPER_ADMIN' && user.role_name !== 'CHAIRMAN') {
      if (user.role_name === 'EXECUTIVE_DIRECTOR') {
        // See wing-level KPIs
        conditions.push(`(u.wing_id = $${params.length + 1} OR k.user_id = $${params.length + 2})`);
        params.push(user.wing_id, user.id);
      } else if (user.role_name === 'HEAD_OF_DEPT') {
        // See dept-level + own KPIs
        conditions.push(`(k.department_id = $${params.length + 1} OR k.user_id = $${params.length + 2})`);
        params.push(user.department_id, user.id);
      } else {
        // Officers see only their own KPIs
        conditions.push(`k.user_id = $${params.length + 1}`);
        params.push(user.id);
      }
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY achievement_percentage DESC, k.weight DESC, u.rank_level DESC';

    const result = await query(sql, params);
    return res.json(result.rows);
  } catch (err) {
    console.error('getKpis error:', err);
    return res.status(500).json({ error: 'Failed to fetch KPIs' });
  }
}

// Get KPI ranking (for performance-based incentive system alignment)
async function getKpiRanking(req, res) {
  try {
    const { department_id, fiscal_year = '2026' } = req.query;

    let sql = `
      SELECT 
        u.id as user_id,
        u.full_name,
        u.designation,
        u.salary_cadre,
        u.rank_level,
        d.name as department_name,
        d.code as department_code,
        w.name as wing_name,
        COUNT(k.id) as total_kpis,
        COALESCE(SUM(k.weight), 0) as total_weight,
        COALESCE(SUM(
          CASE 
            WHEN k.target_value > 0 
            THEN (k.achieved_value / k.target_value) * k.weight
            ELSE 0
          END
        ), 0) as weighted_achievement_sum,
        CASE 
          WHEN COALESCE(SUM(k.weight), 0) > 0 
          THEN ROUND(
            (COALESCE(SUM(
              CASE 
                WHEN k.target_value > 0 
                THEN (k.achieved_value / k.target_value) * k.weight
                ELSE 0
              END
            ), 0) / SUM(k.weight)) * 100, 1
          )
          ELSE 0
        END as overall_kpi_score
      FROM users u
      LEFT JOIN kpis k ON k.user_id = u.id AND k.fiscal_year = $1 AND k.status = 'ACTIVE'
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN wings w ON u.wing_id = w.id
      WHERE u.status = 'ACTIVE' AND u.rank_level >= 3
    `;

    const params = [fiscal_year];

    if (department_id) {
      sql += ` AND u.department_id = $${params.length + 1}`;
      params.push(department_id);
    }

    sql += ` GROUP BY u.id, d.name, d.code, w.name ORDER BY overall_kpi_score DESC, u.rank_level DESC`;

    const result = await query(sql, params);
    return res.json(result.rows.map((r, idx) => ({
      ...r,
      rank: idx + 1,
      overall_kpi_score: parseFloat(r.overall_kpi_score || 0),
      total_kpis: parseInt(r.total_kpis || 0)
    })));
  } catch (err) {
    console.error('getKpiRanking error:', err);
    return res.status(500).json({ error: 'Failed to compute KPI ranking' });
  }
}

// Create a new KPI (assigned top-down)
async function createKpi(req, res) {
  try {
    const assigner = req.user;
    const { user_id, department_id, title, description, target_value, unit, weight, period, fiscal_year, due_date, target_date } = req.body;
    const targetDueDate = due_date || target_date || null;

    if (!user_id || !title || target_value === undefined) {
      return res.status(400).json({ error: 'user_id, title, and target_value are required.' });
    }

    // Verify the target user is a valid subordinate
    const targetRes = await query('SELECT id, rank_level, department_id, wing_id FROM users WHERE id = $1', [user_id]);
    if (targetRes.rows.length === 0) {
      return res.status(404).json({ error: 'Target user not found.' });
    }

    const target = targetRes.rows[0];

    // Enforcement: assigner must outrank target (unless super admin)
    if (assigner.role_name !== 'SUPER_ADMIN' && assigner.role_name !== 'CHAIRMAN') {
      if (target.rank_level >= assigner.rank_level) {
        return res.status(403).json({ error: 'KPIs can only be assigned to subordinates with a lower rank level.' });
      }
    }

    const kpiId = `kpi-${uuidv4().substring(0, 8)}`;

    await query(
      `INSERT INTO kpis (id, user_id, assigned_by_id, department_id, title, description, target_value, achieved_value, unit, weight, period, fiscal_year, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9, $10, $11, $12, 'ACTIVE')`,
      [kpiId, user_id, assigner.id, department_id || target.department_id, title, description,
       parseFloat(target_value), unit || '%', parseFloat(weight || 1.0),
       period || 'ANNUAL', fiscal_year || '2026', targetDueDate]
    );

    await recordAudit(assigner.id, 'KPI_ASSIGNED', 'KPI', kpiId, { title, user_id, target_value }, req.ip);

    const created = await query(
      `SELECT k.*, u.full_name as user_name, ab.full_name as assigned_by_name, d.name as department_name
       FROM kpis k
       JOIN users u ON k.user_id = u.id
       JOIN users ab ON k.assigned_by_id = ab.id
       LEFT JOIN departments d ON k.department_id = d.id
       WHERE k.id = $1`, [kpiId]
    );

    return res.status(201).json(created.rows[0]);
  } catch (err) {
    console.error('createKpi error:', err);
    return res.status(500).json({ error: 'Failed to create KPI' });
  }
}

// Update KPI achievement (by the KPI owner or their supervisor)
async function updateKpiAchievement(req, res) {
  try {
    const { id } = req.params;
    const { achieved_value, status } = req.body;
    const updater = req.user;

    const kpiRes = await query('SELECT * FROM kpis WHERE id = $1', [id]);
    if (kpiRes.rows.length === 0) return res.status(404).json({ error: 'KPI not found' });
    const kpi = kpiRes.rows[0];

    // Must be the owner, the assigner, or a super admin/chairman
    const canUpdate = updater.id === kpi.user_id || updater.id === kpi.assigned_by_id ||
      updater.role_name === 'SUPER_ADMIN' || updater.role_name === 'CHAIRMAN';
    if (!canUpdate) return res.status(403).json({ error: 'Insufficient authority to update this KPI.' });

    const newAchieved = achieved_value !== undefined ? parseFloat(achieved_value) : kpi.achieved_value;
    const newStatus = status || kpi.status;

    await query(
      `UPDATE kpis SET achieved_value = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [newAchieved, newStatus, id]
    );

    await recordAudit(updater.id, 'KPI_UPDATED', 'KPI', id, { achieved_value: newAchieved, status: newStatus }, req.ip);

    const updated = await query(
      `SELECT k.*, u.full_name as user_name, ab.full_name as assigned_by_name,
              ROUND((k.achieved_value / NULLIF(k.target_value, 0)) * 100, 1) as achievement_percentage
       FROM kpis k
       JOIN users u ON k.user_id = u.id
       JOIN users ab ON k.assigned_by_id = ab.id
       WHERE k.id = $1`, [id]
    );

    return res.json(updated.rows[0]);
  } catch (err) {
    console.error('updateKpiAchievement error:', err);
    return res.status(500).json({ error: 'Failed to update KPI' });
  }
}

module.exports = { getKpis, getKpiRanking, createKpi, updateKpiAchievement };
