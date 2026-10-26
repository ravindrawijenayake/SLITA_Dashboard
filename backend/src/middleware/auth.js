const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const JWT_SECRET = process.env.JWT_SECRET || 'slita_secure_jwt_secret_key_2026';

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // For local prototype convenience, check x-dev-user-id header
    const devUserId = req.headers['x-dev-user-id'];
    if (devUserId) {
      try {
        const uRes = await query(
          `SELECT u.id, u.email, u.full_name, u.designation, u.rank_level, u.wing_id, u.department_id,
                  r.name as role_name, r.permissions
           FROM users u
           JOIN roles r ON u.role_id = r.id
           WHERE u.id = $1`,
          [devUserId]
        );
        if (uRes.rows.length > 0) {
          const user = uRes.rows[0];
          req.user = {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            designation: user.designation,
            rank_level: user.rank_level,
            wing_id: user.wing_id,
            department_id: user.department_id,
            role_name: user.role_name,
            permissions: user.permissions ? JSON.parse(user.permissions) : []
          };
          return next();
        }
      } catch (err) {
        console.error('Error fetching dev user session:', err);
      }
    }
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired authentication token' });
    }
    req.user = decoded;
    next();
  });
}

function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // SUPER_ADMIN has full bypass access
    if (req.user.role_name === 'SUPER_ADMIN') {
      return next();
    }

    if (allowedRoles.includes(req.user.role_name)) {
      return next();
    }

    return res.status(403).json({
      error: `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]. Current role: ${req.user.role_name}`
    });
  };
}

function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Strictly DG and Dedicated IT Officer (Engineer IT)
  if (req.user.role_name === 'SUPER_ADMIN') {
    return next();
  }

  return res.status(403).json({
    error: 'Access denied: Super Admin authority is strictly reserved for the Director General (DG) and dedicated IT Officer.'
  });
}

async function recordAudit(userId, action, entityType, entityId, details = {}, ip = '127.0.0.1') {
  try {
    const id = uuidv4();
    const detailsStr = typeof details === 'string' ? details : JSON.stringify(details);
    await query(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, userId, action, entityType, entityId, detailsStr, ip]
    );
  } catch (err) {
    console.error('Audit recording failed (undeletable space):', err.message);
  }
}

module.exports = {
  JWT_SECRET,
  authenticateToken,
  requireRole,
  requireSuperAdmin,
  recordAudit
};
