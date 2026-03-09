const grid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const minPrice = document.getElementById('minPrice');
const maxPrice = document.getElementById('maxPrice');
const availability = document.getElementById('availability');
const category = document.getElementById('category');
const minRating = document.getElementById('minRating');
const inStockOnly = document.getElementById('inStockOnly');
const clearFilters = document.getElementById('clearFilters');

document.getElementById('year').textContent = new Date().getFullYear();

function priceGBP(value) {
	return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(value || 0);
}

function card(product) {
	const viewHref = `/products/${product._id}/view.html`;
	return `
	<div class="col-12 col-sm-6 col-md-4 col-lg-3">
		<div class="card h-100">
			<div class="product-image-wrapper">
				<img src="${product.imageUrl || '/icons/guitar.svg'}" alt="${product.name}" />
			</div>
			<div class="card-body d-flex flex-column">
				<h5 class="card-title">${product.name}</h5>
				<p class="card-text small text-muted mb-1">In stock: ${product.inStock} • ${product.availability ? 'Available' : 'Unavailable'}</p>
				<p class="card-text">${priceGBP(product.priceGBP)}</p>
				<p class="card-text small">Rating: ${Number(product.avgRating || 0).toFixed(1)} / 5 (${product.numReviews} reviews)</p>
				<div class="mt-auto">
					<a href="${viewHref}" class="btn btn-primary btn-sm">View</a>
				</div>
			</div>
		</div>
	</div>`;
}

async function loadCategories() {
	try {
		const res = await fetch('/api/products/meta');
		const data = await res.json();
		if (Array.isArray(data.categories)) {
			const options = ['<option value="">Any Category</option>'].concat(
				data.categories.filter(Boolean).sort().map((c) => `<option value="${c}">${c}</option>`) 
			);
			category.innerHTML = options.join('');
		}
	} catch {}
}

async function fetchProducts() {
	const params = new URLSearchParams();
	if (searchInput.value) params.set('q', searchInput.value);
	if (minPrice.value) params.set('minPrice', minPrice.value);
	if (maxPrice.value) params.set('maxPrice', maxPrice.value);
	if (availability.value) params.set('available', availability.value);
	if (category && category.value) params.set('category', category.value);
	if (minRating && minRating.value) params.set('minRating', minRating.value);
	if (inStockOnly && inStockOnly.checked) params.set('inStockOnly', 'true');
	const res = await fetch(`/api/products?${params.toString()}`);
	const list = await res.json();
	grid.innerHTML = list.map(card).join('');
}

[searchInput, minPrice, maxPrice, availability, category, minRating].forEach((el) => {
	el && el.addEventListener('input', () => {
		clearTimeout(window.__q);
		window.__q = setTimeout(fetchProducts, 250);
	});
});

inStockOnly && inStockOnly.addEventListener('change', fetchProducts);

clearFilters && clearFilters.addEventListener('click', () => {
	searchInput.value = '';
	minPrice.value = '';
	maxPrice.value = '';
	availability.value = '';
	if (category) category.value = '';
	if (minRating) minRating.value = '';
	if (inStockOnly) inStockOnly.checked = false;
	fetchProducts();
});

loadCategories();
fetchProducts();
