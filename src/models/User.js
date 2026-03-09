const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
	{
		username: { type: String, required: true, unique: true, trim: true },
		passwordHash: { type: String, required: true },
		isAdmin: { type: Boolean, default: false }
	},
	{ timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);
