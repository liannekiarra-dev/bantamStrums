const jwt = require('jsonwebtoken');

function authRequired(req, res, next) {
	try {
		const token = req.cookies && req.cookies.token;
		if (!token) {
			return res.status(401).json({ message: 'Authentication required' });
		}
		const payload = jwt.verify(token, process.env.JWT_SECRET);
		req.user = payload;
		return next();
	} catch (err) {
		return res.status(401).json({ message: 'Invalid token' });
	}
}

function adminRequired(req, res, next) {
	if (!req.user || !req.user.isAdmin) {
		return res.status(403).json({ message: 'Admin access required' });
	}
	return next();
}

module.exports = { authRequired, adminRequired };
