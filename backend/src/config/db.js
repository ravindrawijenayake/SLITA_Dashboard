const { PGlite } = require('@electric-sql/pglite');
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

let pgliteInstance = null;
let pgPoolInstance = null;

const isExternalPostgres = Boolean(process.env.DATABASE_URL);

async function getClient() {
  if (isExternalPostgres) {
    if (!pgPoolInstance) {
      pgPoolInstance = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
      });
      console.log('Connected to External PostgreSQL Database');
    }
    return { type: 'pool', client: pgPoolInstance };
  } else {
    if (!pgliteInstance) {
      const dataDir = path.resolve(__dirname, '../../slita_pg_data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      pgliteInstance = new PGlite(dataDir);
      await pgliteInstance.waitReady;
      console.log('Connected to Embedded PostgreSQL Database (PGlite v16) at:', dataDir);
    }
    return { type: 'pglite', client: pgliteInstance };
  }
}

async function query(text, params = []) {
  const { type, client } = await getClient();
  try {
    if (type === 'pool') {
      const res = await client.query(text, params);
      return {
        rows: res.rows || [],
        rowCount: res.rowCount || (res.rows ? res.rows.length : 0),
        fields: res.fields || []
      };
    } else {
      const res = await client.query(text, params);
      return {
        rows: res.rows || [],
        rowCount: res.affectedRows ?? (res.rows ? res.rows.length : 0),
        fields: res.fields || []
      };
    }
  } catch (error) {
    console.error('SQL Error in query:', text, 'params:', params, 'error:', error.message);
    throw error;
  }
}

async function exec(text) {
  const { type, client } = await getClient();
  if (type === 'pool') {
    return await client.query(text);
  } else {
    return await client.exec(text);
  }
}

module.exports = {
  getClient,
  query,
  exec,
  isExternalPostgres
};
