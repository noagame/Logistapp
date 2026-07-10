// src/middlewares/adminAudit.js
const pool = require('../config/db');

function auditAdminAccess(action) {
  return async (req, res, next) => {
    try {
      await pool.query(
        `INSERT INTO audit_log (admin_id, action, target_user_id, ip_address, user_agent, details)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          req.user.sub,                    // admin autenticado (del JWT)
          action,                           // ej: 'VIEW_USERS_LIST'
          req.params.userId || null,
          req.ip,
          req.headers['user-agent'],
          JSON.stringify({ query: req.query }),
        ]
      );
      next();
    } catch (err) {
      console.error('Fallo al registrar auditoría:', err);
      // Decisión de diseño: si el log falla, ¿bloqueamos el acceso?
      // Para cumplimiento estricto, SÍ — sin trazabilidad no hay acceso.
      return res.status(500).json({ error: 'AUDIT_LOG_FAILED' });
    }
  };
}

module.exports = { auditAdminAccess };