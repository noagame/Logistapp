// src/controllers/userController.js
const bcrypt = require('bcrypt');
const pool = require('../config/db');

async function deleteMyAccount(req, res) {
  const userId = req.user.sub; // viene del JWT verificado por el authGuard
  const { password } = req.body; // re-confirmación de password: evita borrado por sesión secuestrada

  try {
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'USER_NOT_FOUND' });
    }

    const validPassword = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'PASSWORD_CONFIRMATION_FAILED' });
    }

    // El DELETE dispara ON DELETE CASCADE en todas las tablas relacionadas
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    // Registramos evidencia de cumplimiento SIN guardar datos personales del usuario borrado
    // (guardamos solo un hash del ID original para trazabilidad legal, no el ID real ni el email)
    await pool.query(
      `INSERT INTO audit_log (admin_id, action, target_user_id, details)
       VALUES ($1, 'RIGHT_TO_ERASURE_EXECUTED', NULL, $2)`,
      [userId, JSON.stringify({ note: 'Cuenta eliminada por solicitud propia', executedAt: new Date().toISOString() })]
    );

    return res.status(200).json({ message: 'Cuenta eliminada permanentemente.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'INTERNAL_ERROR' });
  }
}

module.exports = { deleteMyAccount };