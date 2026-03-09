const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true },
		description: { type: String, required: true },
		priceGBP: { type: Number, required: true, min: 0 },
		availability: { type: Boolean, default: true },
		inStock: { type: Number, required: true, min: 0 },
		avgRating: { type: Number, default: 0, min: 0, max: 5 },
		numReviews: { type: Number, default: 0, min: 0 },
		imageUrl: { type: String, default: '' },
		category: { type: String, default: 'General' }
	},
	{ timestamps: true }
);

module.exports = mongoose.model('Product', ProductSchema);
