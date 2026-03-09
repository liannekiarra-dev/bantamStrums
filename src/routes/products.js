const express = require('express');
const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const upload = require('../middleware/upload');
const { authRequired, adminRequired } = require('../middleware/auth');

const router = express.Router();

function ensureDirSync(dir) {
	if (!fs.existsSync(dir)) {
		fs.mkdirSync(dir, { recursive: true });
	}
}

function productViewHtml(product) {
	const price = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(product.priceGBP);
	const availability = product.availability ? 'Available' : 'Unavailable';
	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${product.name} | Bantam Strums</title>
<link rel="icon" href="/icons/guitar.svg" type="image/svg+xml">
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
<link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
<header class="bsq-header py-4 mb-4">
	<div class="container d-flex align-items-center gap-2">
		<img src="/icons/guitar.svg" alt="Guitar" width="32" height="32" />
		<h1 class="m-0 brand">Bantam Strums</h1>
	</div>
</header>
<main class="container">
	<a class="btn btn-primary mb-3" href="/">Back to Catalogue</a>
	<div class="row g-4">
		<div class="col-12 col-md-6">
			<div class="product-image-wrapper">
				<img src="${product.imageUrl || '/icons/guitar.svg'}" class="img-fluid" alt="${product.name}" />
			</div>
		</div>
		<div class="col-12 col-md-6">
			<h2>${product.name}</h2>
			<p class="text-muted mb-1">Category: ${product.category || 'General'}</p>
			<p class="mb-1">${availability} • In stock: ${product.inStock}</p>
			<p class="h4">${price}</p>
			<p>${product.description || ''}</p>
			<p>Average Rating: ${Number(product.avgRating || 0).toFixed(1)} / 5 (${product.numReviews} reviews)</p>
		</div>
	</div>
</main>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>`;
}

async function writeProductView(product) {
	const productDir = path.join(__dirname, '../../products', String(product._id));
	ensureDirSync(productDir);
	const filePath = path.join(productDir, 'view.html');
	fs.writeFileSync(filePath, productViewHtml(product), 'utf-8');
	return `/products/${product._id}/view.html`;
}

// List with search and filters
router.get('/', async (req, res) => {
	try {
		const { q, category, available, minPrice, maxPrice, minRating, inStockOnly } = req.query;
		const filter = {};
		if (q) {
			filter.$or = [
				{ name: { $regex: q, $options: 'i' } },
				{ description: { $regex: q, $options: 'i' } }
			];
		}
		if (category) filter.category = category;
		if (available === 'true') filter.availability = true;
		if (available === 'false') filter.availability = false;
		if (minPrice || maxPrice) {
			filter.priceGBP = {};
			if (minPrice) filter.priceGBP.$gte = Number(minPrice);
			if (maxPrice) filter.priceGBP.$lte = Number(maxPrice);
		}
		if (typeof minRating !== 'undefined' && minRating !== '') {
			filter.avgRating = { $gte: Number(minRating) };
		}
		if (inStockOnly === 'true') {
			filter.inStock = { $gt: 0 };
		}
		const products = await Product.find(filter).sort({ createdAt: -1 });
		return res.json(products);
	} catch (err) {
		return res.status(500).json({ message: 'Failed to fetch products' });
	}
});

router.get('/meta', async (_req, res) => {
	try {
		const categories = await Product.distinct('category');
		return res.json({ categories });
	} catch (err) {
		return res.status(500).json({ message: 'Failed to fetch meta' });
	}
});

router.get('/:id', async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ message: 'Not found' });
		return res.json(product);
	} catch (err) {
		return res.status(400).json({ message: 'Invalid id' });
	}
});

router.post('/', authRequired, adminRequired, upload.single('image'), async (req, res) => {
	try {
		const body = req.body;
		const data = {
			name: body.name,
			description: body.description,
			priceGBP: Number(body.priceGBP),
			availability: body.availability === 'true' || body.availability === true,
			inStock: Number(body.inStock),
			avgRating: Number(body.avgRating || 0),
			numReviews: Number(body.numReviews || 0),
			category: body.category || 'General'
		};
		if (req.file) {
			data.imageUrl = `/img/${req.file.filename}`;
		}
		const product = await Product.create(data);
		await writeProductView(product);
		return res.status(201).json(product);
	} catch (err) {
		return res.status(400).json({ message: 'Create failed', error: String(err) });
	}
});

router.put('/:id', authRequired, adminRequired, upload.single('image'), async (req, res) => {
	try {
		const updates = { ...req.body };
		if (updates.priceGBP) updates.priceGBP = Number(updates.priceGBP);
		if (updates.inStock) updates.inStock = Number(updates.inStock);
		if (typeof updates.availability !== 'undefined') {
			updates.availability = updates.availability === 'true' || updates.availability === true;
		}
		if (updates.avgRating) updates.avgRating = Number(updates.avgRating);
		if (updates.numReviews) updates.numReviews = Number(updates.numReviews);
		if (req.file) updates.imageUrl = `/img/${req.file.filename}`;
		const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true });
		if (!product) return res.status(404).json({ message: 'Not found' });
		await writeProductView(product);
		return res.json(product);
	} catch (err) {
		return res.status(400).json({ message: 'Update failed' });
	}
});

router.delete('/:id', authRequired, adminRequired, async (req, res) => {
	try {
		const product = await Product.findByIdAndDelete(req.params.id);
		if (!product) return res.status(404).json({ message: 'Not found' });
		// Remove static view directory if exists
		const dir = path.join(__dirname, '../../products', String(product._id));
		if (fs.existsSync(dir)) {
			fs.rmSync(dir, { recursive: true, force: true });
		}
		return res.json({ message: 'Deleted' });
	} catch (err) {
		return res.status(400).json({ message: 'Delete failed' });
	}
});

module.exports = router;
