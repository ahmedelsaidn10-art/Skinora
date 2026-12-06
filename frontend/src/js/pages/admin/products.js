import { ApiError } from '../../services/api.service.js';
import { deactivateAdminProduct, getAdminProducts } from '../../services/admin-products.service.js';

let products = [];
let productPendingDelete = null;
let deleteTrigger = null;

const sidebar = document.getElementById('admin-sidebar');
const backdrop = document.getElementById('sidebar-backdrop');
const openButton = document.getElementById('sidebar-open-btn');
const closeButton = document.getElementById('sidebar-close-btn');
const productGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('product-search');
const categoryFilter = document.getElementById('category-filter');
const availabilityFilter = document.getElementById('availability-filter');
const sortSelect = document.getElementById('sort-select');
const countLabel = document.getElementById('products-count-label');
const emptyState = document.getElementById('empty-state');
const deleteModal = document.getElementById('delete-confirm-modal');
const deleteCopy = document.getElementById('delete-dialog-copy');
const feedback = document.getElementById('products-feedback');

function closeSidebar() {
  sidebar.classList.add('-translate-x-full');
  backdrop.classList.add('hidden');
  openButton?.setAttribute('aria-expanded', 'false');
}

function openSidebar() {
  sidebar.classList.remove('-translate-x-full');
  backdrop.classList.remove('hidden');
  openButton?.setAttribute('aria-expanded', 'true');
  closeButton?.focus();
}

openButton?.addEventListener('click', openSidebar);
closeButton?.addEventListener('click', closeSidebar);
backdrop?.addEventListener('click', closeSidebar);
sidebar?.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', closeSidebar));

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function formatPrice(price) {
  return `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 2 }).format(Number(price) || 0)}`;
}

function productCard(product) {
  const available = Number(product.stock) > 0;
  const slug = escapeHtml(product.slug);
  const image = escapeHtml(product.image || '');
  const name = escapeHtml(product.name);
  const category = escapeHtml(product.category);
  return `<article data-product-id="${slug}" class="product-card h-full bg-white border border-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
    <div class="aspect-[4/3] w-full bg-warm-beige overflow-hidden">${image ? `<img src="${image}" alt="${name} product" loading="lazy" class="w-full h-full object-cover">` : ''}</div>
    <div class="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md"><div class="flex flex-col gap-gutter-sm">
      <div class="flex items-center justify-between gap-gutter-sm"><span class="font-body text-label-sm text-on-surface-muted">${category}</span><span class="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full ${available ? 'bg-warm-beige border border-outline text-dark-brown' : 'bg-cream border border-outline-variant text-on-surface-muted'} font-body text-label-sm">${available ? 'In Stock' : 'Out of Stock'}</span></div>
      <h2 class="font-headline text-headline-sm text-dark-brown">${name}</h2>
      <div class="flex items-center justify-between gap-gutter-md pt-gutter-xs"><span class="font-body text-title-md text-dark-brown tabular-nums">${formatPrice(product.price)}</span><span class="font-body text-body-sm text-on-surface-muted tabular-nums">Stock: ${Number(product.stock) || 0}</span></div>
    </div><div class="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
      <a href="/pages/admin/product-form.html?id=${encodeURIComponent(product.slug)}" class="inline-flex items-center justify-center gap-gutter-xs bg-transparent text-dark-brown border border-outline hover:bg-warm-beige px-gutter-md py-gutter-sm rounded"><span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">edit</span><span class="font-body text-label-lg">Edit</span></a>
      <button type="button" data-delete-id="${slug}" class="inline-flex items-center justify-center gap-gutter-xs bg-transparent text-error border border-error hover:bg-cream px-gutter-md py-gutter-sm rounded"><span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">delete</span><span class="font-body text-label-lg">Remove</span></button>
    </div></div>
  </article>`;
}

function updateProductsView() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const category = categoryFilter.value;
  const availability = availabilityFilter.value;
  const sort = sortSelect.value;
  const visibleProducts = products.filter((product) => {
    const matchesSearch = !query || `${product.name} ${product.slug}`.toLocaleLowerCase().includes(query);
    const matchesCategory = category === 'all' || product.category === category;
    const matchesStock = availability === 'all' || (availability === 'in-stock' ? Number(product.stock) > 0 : Number(product.stock) === 0);
    return matchesSearch && matchesCategory && matchesStock;
  });
  visibleProducts.sort((a, b) => {
    if (sort === 'price-asc') return Number(a.price) - Number(b.price);
    if (sort === 'price-desc') return Number(b.price) - Number(a.price);
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  productGrid.innerHTML = visibleProducts.map(productCard).join('');
  countLabel.textContent = `Showing ${visibleProducts.length} ${visibleProducts.length === 1 ? 'product' : 'products'}`;
  productGrid.classList.toggle('hidden', visibleProducts.length === 0);
  emptyState.classList.toggle('hidden', visibleProducts.length !== 0);
  productGrid.querySelectorAll('[data-delete-id]').forEach((button) => button.addEventListener('click', () => {
    productPendingDelete = products.find((product) => product.slug === button.dataset.deleteId);
    deleteTrigger = button;
    deleteCopy.textContent = `Remove “${productPendingDelete.name}” from the storefront? It will remain in past orders.`;
    deleteModal.classList.remove('hidden');
    deleteModal.classList.add('flex');
    document.getElementById('delete-cancel-btn').focus();
  }));
}

function closeDeleteModal() {
  deleteModal.classList.add('hidden');
  deleteModal.classList.remove('flex');
  productPendingDelete = null;
  deleteTrigger?.focus();
  deleteTrigger = null;
}

async function loadProducts() {
  countLabel.textContent = 'Loading products...';
  try {
    const result = await getAdminProducts();
    products = result.items || [];
    const categories = [...new Set(products.map((product) => product.category).filter(Boolean))].sort();
    categoryFilter.replaceChildren(new Option('All Categories', 'all'), ...categories.map((name) => new Option(name, name)));
    updateProductsView();
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      window.location.replace('/pages/admin/login.html');
      return;
    }
    productGrid.replaceChildren();
    productGrid.classList.add('hidden');
    emptyState.classList.add('hidden');
    countLabel.textContent = 'Products could not be loaded';
    feedback.textContent = error.message || 'Could not load products. Please try again.';
    feedback.classList.remove('hidden');
  }
}

searchInput.addEventListener('input', updateProductsView);
categoryFilter.addEventListener('change', updateProductsView);
availabilityFilter.addEventListener('change', updateProductsView);
sortSelect.addEventListener('change', updateProductsView);
document.getElementById('reset-filters-btn').addEventListener('click', () => {
  searchInput.value = '';
  categoryFilter.value = 'all';
  availabilityFilter.value = 'all';
  sortSelect.value = 'newest';
  updateProductsView();
  searchInput.focus();
});
document.getElementById('delete-cancel-btn').addEventListener('click', closeDeleteModal);
document.getElementById('delete-backdrop').addEventListener('click', closeDeleteModal);
document.getElementById('delete-confirm-btn').addEventListener('click', async (event) => {
  if (!productPendingDelete) return;
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await deactivateAdminProduct(productPendingDelete.slug);
    products = products.filter((product) => product.slug !== productPendingDelete.slug);
    closeDeleteModal();
    updateProductsView();
  } catch (error) {
    deleteCopy.textContent = error.message || 'Could not remove this product. Please try again.';
  } finally {
    button.disabled = false;
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeSidebar();
    if (!deleteModal.classList.contains('hidden')) closeDeleteModal();
  }
});

loadProducts();
