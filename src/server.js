require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const User = require('./models/User');

const app = express();

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bantam-strums';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Static assets
app.use(express.static(path.join(__dirname, '../public')));
app.use('/products', express.static(path.join(__dirname, '../products')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

async function start() {
	try {
		await mongoose.connect(MONGO_URI);
		console.log('Connected to MongoDB');

		// Ensure products directory exists for static view pages
		const productsDir = path.join(__dirname, '../products');
		if (!fs.existsSync(productsDir)) {
			fs.mkdirSync(productsDir, { recursive: true });
		}

		// Seed default admin if none exists
		const adminUsername = process.env.ADMIN_USERNAME || 'admin';
		const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
		const existingAdmin = await User.findOne({ username: adminUsername });
		if (!existingAdmin) {
			const bcrypt = require('bcryptjs');
			const passwordHash = await bcrypt.hash(adminPassword, 10);
			await User.create({ username: adminUsername, passwordHash, isAdmin: true });
			console.log('Seeded default admin:', adminUsername);
		}

		app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
	} catch (err) {
		console.error('Failed to start server', err);
		process.exit(1);
	}
}

start();
