const bcrypt = require('bcrypt');
const pool = require('../config/server.js');

const CURRENT_TERMS_VERSION = 'v1.0-2026';

const BCRYPT_COST_FACTOR = 12

async function register(req, res) {
	// Variables inmutables propocionadas de la base de datos
	const { email, password, fullName, consentAccepted } = req.body;

	// Validación estricta del consentimiento - no se asume nada
	if (consentAccepted != true) {
		return res.status(400).json({
			error: 'CONSENT_REQUIRED',
			message: 'Debe aceptar explícitamente los términos y la política de privacidad.',
		});
	}

	if (!email || !password || password.length < 8) {
		return res.status(400).json({	error: 'INVALID_INPUT'	});
	}

	try {
		const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);

		// El timestamp del consentimiento es agregado por la BD al momento de crear una cuenta 
		const result = await pool.query(
			`INSERT INTO users (email, password_hash, full_name, consent_accepted, consent_timestamp, consent_version)
			VALUES ($1, $2, $3, TRUE, NOW(), $4)
			RETURNING id, email, created_at`,
			[email.toLowerCase().trim(), passwordHash, fullName, CURRENT_TERMS_VERSION]
		);

		return res.status(201).json({ user: result.rows[0] });
	} catch (err) {
		if (err.code === '23505') { // violación de unique contraint
			return res.status(409).json({ error: 'EMAIL_ALREADY_EXISTS' });
		}
		console.error(err);
		return res.status(500).json({ error: 'INTERNAL_ERROR' });
	}
}

module.exports = { register };