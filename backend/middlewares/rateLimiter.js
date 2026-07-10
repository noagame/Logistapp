const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
	windowMS: 15 * 60 * 1000,
	max: 5,
	standarHeaders: true,
	legacyHeaders: false,
	message: { error: 'TOO_MANY_ATTEMPS', message: 'Demasiados intentos. Intente nuevamente en 15 minutos.' }
});

module.export = { loginLimiter };
