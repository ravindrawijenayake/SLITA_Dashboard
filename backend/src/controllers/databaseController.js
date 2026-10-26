const { query, exec } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// List all institutional tables, schemas, and live row counts
async function getTables(req, res) {
  try {
    const user = req.user;
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Database access is restricted exclusively to the DG and dedicated IT Officer.' });
    }

    const tablesRes = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name ASC
    `);

    const tables = [];
    for (const r of tablesRes.rows) {
      const tableName = r.table_name;
      // Get count
      const countRes = await query(`SELECT count(*) as count FROM "${tableName}"`);
      // Get columns
      const colsRes = await query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position ASC
      `, [tableName]);

      tables.push({
        name: tableName,
        rowCount: parseInt(countRes.rows[0]?.count || 0, 10),
        columns: colsRes.rows
      });
    }

    return res.json(tables);
  } catch (err) {
    console.error('getTables error:', err);
    return res.status(500).json({ error: 'Failed to retrieve database schema: ' + err.message });
  }
}

// Get rows from a specific table with limit & offset
async function getTableData(req, res) {
  try {
    const user = req.user;
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Database access is restricted exclusively to the DG and dedicated IT Officer.' });
    }

    const { table } = req.params;
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 50);
    const offset = parseInt(req.query.offset, 10) || 0;

    // Validate table name against information_schema to prevent injection
    const checkTable = await query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1",
      [table]
    );

    if (checkTable.rows.length === 0) {
      return res.status(404).json({ error: `Table '${table}' does not exist in SLITA database.` });
    }

    const countRes = await query(`SELECT count(*) as count FROM "${table}"`);
    const totalCount = parseInt(countRes.rows[0]?.count || 0, 10);

    const rowsRes = await query(`SELECT * FROM "${table}" LIMIT $1 OFFSET $2`, [limit, offset]);

    return res.json({
      table,
      totalCount,
      limit,
      offset,
      rows: rowsRes.rows
    });
  } catch (err) {
    console.error('getTableData error:', err);
    return res.status(500).json({ error: 'Failed to read table rows: ' + err.message });
  }
}

// Execute arbitrary SQL statement (SELECT, INSERT, UPDATE, DELETE)
async function executeQuery(req, res) {
  try {
    const user = req.user;
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Database query execution is restricted exclusively to the DG and dedicated IT Officer.' });
    }

    const { sql } = req.body;
    if (!sql || !sql.trim()) {
      return res.status(400).json({ error: 'SQL statement cannot be empty.' });
    }

    const trimmed = sql.trim();
    const startTime = Date.now();
    const result = await query(trimmed);
    const durationMs = Date.now() - startTime;

    // Record immutable audit for any database modification
    const isMutation = /^(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE)/i.test(trimmed);
    await recordAudit(
      user.id,
      isMutation ? 'SUPERADMIN_SQL_MUTATION' : 'SUPERADMIN_SQL_QUERY',
      'DATABASE',
      'pglite',
      { querySnippet: trimmed.substring(0, 300), rowsAffected: result.rowCount, durationMs },
      req.ip
    );

    return res.json({
      success: true,
      command: result.command || (trimmed.split(' ')[0].toUpperCase()),
      rowCount: result.rowCount || (result.rows ? result.rows.length : 0),
      durationMs,
      fields: result.fields ? result.fields.map(f => f.name) : (result.rows && result.rows[0] ? Object.keys(result.rows[0]) : []),
      rows: result.rows || []
    });
  } catch (err) {
    console.error('executeQuery error:', err);
    return res.status(400).json({
      error: 'SQL Execution Error: ' + err.message,
      detail: err.detail || null
    });
  }
}

// Update a specific row in a table by primary key (id)
async function updateRow(req, res) {
  try {
    const user = req.user;
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Database row updates are restricted exclusively to the DG and dedicated IT Officer.' });
    }

    const { table, id } = req.params;
    const data = req.body;

    const checkTable = await query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1",
      [table]
    );
    if (checkTable.rows.length === 0) {
      return res.status(404).json({ error: `Table '${table}' not found.` });
    }

    const keys = Object.keys(data).filter(k => k !== 'id' && k !== 'created_at');
    if (keys.length === 0) {
      return res.status(400).json({ error: 'No fields provided for update.' });
    }

    const setClauses = keys.map((k, idx) => `"${k}" = $${idx + 1}`);
    const values = keys.map(k => (data[k] === '' ? null : data[k]));
    values.push(id);

    const updateSql = `UPDATE "${table}" SET ${setClauses.join(', ')} WHERE id = $${values.length}`;
    await query(updateSql, values);

    await recordAudit(
      user.id,
      'DATABASE_ROW_UPDATED',
      table.toUpperCase(),
      id,
      { table, updatedFields: keys },
      req.ip
    );

    const updatedRow = await query(`SELECT * FROM "${table}" WHERE id = $1`, [id]);
    return res.json({ message: 'Row updated successfully', row: updatedRow.rows[0] });
  } catch (err) {
    console.error('updateRow error:', err);
    return res.status(500).json({ error: 'Failed to update database record: ' + err.message });
  }
}

// Export database snapshot (all tables as structured JSON)
async function exportDatabase(req, res) {
  try {
    const user = req.user;
    if (user.role_name !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Database export is restricted exclusively to the DG and dedicated IT Officer.' });
    }

    const tablesRes = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name ASC
    `);

    const dump = {
      timestamp: new Date().toISOString(),
      institution: 'Sri Lanka Institute of Textile & Apparel (SLITA)',
      exported_by: user.email,
      tables: {}
    };

    for (const r of tablesRes.rows) {
      const tName = r.table_name;
      const rowsRes = await query(`SELECT * FROM "${tName}"`);
      dump.tables[tName] = rowsRes.rows;
    }

    await recordAudit(user.id, 'DATABASE_BACKUP_EXPORT', 'DATABASE', 'snapshot', { tablesCount: Object.keys(dump.tables).length }, req.ip);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=slita_db_backup_${Date.now()}.json`);
    return res.json(dump);
  } catch (err) {
    console.error('exportDatabase error:', err);
    return res.status(500).json({ error: 'Failed to export database snapshot: ' + err.message });
  }
}

module.exports = {
  getTables,
  getTableData,
  executeQuery,
  updateRow,
  exportDatabase
};
