async function requireAdmin() {
	const res = await fetch('/api/auth/me', { credentials: 'include' });
	const data = await res.json();
	if (!data.user || !data.user.isAdmin) {
		window.location.href = '/login.html';
	}
}

requireAdmin();

document.getElementById('logoutBtn').addEventListener('click', async () => {
	await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
	window.location.href = '/';
});

const form = document.getElementById('productForm');
const resetBtn = document.getElementById('resetBtn');
const adminList = document.getElementById('adminList');
const adminSearch = document.getElementById('adminSearch');

function toFormData(obj) {
	const fd = new FormData();
	Object.entries(obj).forEach(([k, v]) => fd.append(k, v));
	return fd;
}

function itemTemplate(p) {
	const price = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(p.priceGBP);
	return `
	<div class="list-group-item list-group-item-action" data-id="${p._id}">
		<div class="d-flex w-100 justify-content-between">
			<h5 class="mb-1">${p.name}</h5>
			<small>${price}</small>
		</div>
		<p class="mb-1 text-muted">Stock: ${p.inStock} • ${p.availability ? 'Available' : 'Unavailable'} • Rating: ${p.avgRating || 0} (${p.numReviews || 0})</p>
		<div class="d-flex gap-2">
			<button class="btn btn-sm btn-outline-primary edit-btn">Edit</button>
			<a class="btn btn-sm btn-outline-secondary view-link" target="_blank" href="/products/${p._id}/view.html">View</a>
			<button class="btn btn-sm btn-outline-danger delete-btn">Delete</button>
		</div>
	</div>`;
}

async function loadList() {
	const q = adminSearch.value;
	const res = await fetch(`/api/products${q ? `?q=${encodeURIComponent(q)}` : ''}`);
	const items = await res.json();
	adminList.innerHTML = items.map(itemTemplate).join('');
}

adminSearch.addEventListener('input', () => {
	clearTimeout(window.__adminQ);
	window.__adminQ = setTimeout(loadList, 200);
});

adminList.addEventListener('click', async (e) => {
	const item = e.target.closest('.list-group-item');
	if (!item) return;
	const id = item.getAttribute('data-id');

	// Allow the native navigation for the view link
	if (e.target.closest('a.view-link')) {
		return;
	}

	if (e.target.classList.contains('edit-btn')) {
		e.preventDefault();
		const res = await fetch(`/api/products/${id}`);
		const p = await res.json();
		form.id.value = p._id;
		form.name.value = p.name;
		form.description.value = p.description;
		form.category.value = p.category || '';
		form.priceGBP.value = p.priceGBP;
		form.inStock.value = p.inStock;
		form.availability.value = p.availability ? 'true' : 'false';
		form.avgRating.value = p.avgRating || 0;
		form.numReviews.value = p.numReviews || 0;
		return;
	}
	if (e.target.classList.contains('delete-btn')) {
		e.preventDefault();
		if (!confirm('Delete this product?')) return;
		try {
			const res = await fetch(`/api/products/${id}`, { method: 'DELETE', credentials: 'include' });
			if (res.ok) {
				loadList();
			} else {
				const err = await res.json().catch(() => ({}));
				alert(`Delete failed: ${err.message || res.status}`);
			}
		} catch (err) {
			alert('Delete failed. Please try again.');
		}
	}
});

form.addEventListener('submit', async (e) => {
	e.preventDefault();
	const id = form.id.value;
	const fd = new FormData(form);
	const method = id ? 'PUT' : 'POST';
	const endpoint = id ? `/api/products/${id}` : '/api/products';
	const res = await fetch(endpoint, {
		method,
		body: fd,
		credentials: 'include'
	});
	if (res.ok) {
		form.reset();
		loadList();
	}
});

resetBtn.addEventListener('click', () => form.reset());

loadList();
