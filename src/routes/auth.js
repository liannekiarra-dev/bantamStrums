const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();

router.post('/login', async (req, res) => {
	try {
		const { username, password } = req.body;
		const user = await User.findOne({ username });
		if (!user) return res.status(401).json({ message: 'Invalid credentials' });
		const ok = await bcrypt.compare(password, user.passwordHash);
		if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
		const token = jwt.sign({ id: user._id, username: user.username, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '2d' });
		res.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 2 * 24 * 60 * 60 * 1000 });
		return res.json({ message: 'Logged in', user: { username: user.username, isAdmin: user.isAdmin } });
	} catch (err) {
		return res.status(500).json({ message: 'Login failed' });
	}
});

router.post('/logout', (req, res) => {
	res.clearCookie('token');
	return res.json({ message: 'Logged out' });
});

router.get('/me', (req, res) => {
	try {
		const token = req.cookies && req.cookies.token;
		if (!token) return res.json({ user: null });
		const payload = jwt.verify(token, process.env.JWT_SECRET);
		return res.json({ user: { username: payload.username, isAdmin: payload.isAdmin } });
	} catch (_err) {
		return res.json({ user: null });
	}
});

module.exports = router;
