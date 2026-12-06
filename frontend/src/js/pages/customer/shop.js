import { mountCustomerLayout } from '../../layout.js';
import { getProducts } from '../../services/products.service.js';
import { createProductCard } from '../../components/customer/product-card.js';
import { initProductCardActions, syncWishlistProductCards } from '../../components/customer/product-card-actions.js';

mountCustomerLayout('shop');
initProductCardActions();

const drawer = document.getElementById('mobile-filter-drawer');
document.getElementById('mobile-filters-open')?.addEventListener('click', () => drawer?.classList.remove('hidden'));
for (const id of ['mobile-filters-close', 'mobile-filters-apply', 'mobile-filter-backdrop']) {
  document.getElementById(id)?.addEventListener('click', () => drawer?.classList.add('hidden'));
}

const grid = document.getElementById('products-grid');
const count = document.getElementById('products-count-text');
const empty = document.getElementById('empty-filter-state');
const sort = document.getElementById('sort-select');
const pagination = document.getElementById('products-pagination');
const paginationPages = document.getElementById('pagination-pages');
const previousButton = document.getElementById('page-prev');
const nextButton = document.getElementById('page-next');
const params = new URLSearchParams(window.location.search);
const PRICE_LIMIT = 2_000;
let query = '';
let maxPrice = PRICE_LIMIT;
let sequence = 0;
let skinTypes = params.getAll('skin_type');
let page = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1);
let timer;

function syncSkinTypeControls() {
  document.querySelectorAll('.skin-type-filter').forEach((input) => {
    input.checked = skinTypes.includes(input.value);
  });
}

function updateUrl() {
  params.delete('skin_type');
  skinTypes.forEach((skinType) => params.append('skin_type', skinType));
  if (page > 1) params.set('page', String(page));
  else params.delete('page');
  const search = params.toString();
  window.history.replaceState({}, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
}

function renderPagination(pageCount) {
  if (!pagination || !paginationPages) return;
  pagination.classList.toggle('hidden', pageCount <= 1);
  previousButton.disabled = page <= 1;
  nextButton.disabled = page >= pageCount;
  paginationPages.replaceChildren();

  let visiblePages = Array.from({ length: pageCount }, (_, index) => index + 1);
  if (pageCount > 7) {
    visiblePages = [...new Set([1, page - 1, page, page + 1, pageCount].filter((value) => value >= 1 && value <= pageCount))];
  }

  let previousPage = 0;
  visiblePages.forEach((pageNumber) => {
    if (previousPage && pageNumber - previousPage > 1) {
      const ellipsis = document.createElement('span');
      ellipsis.className = 'px-1 text-on-surface-muted';
      ellipsis.textContent = '…';
      paginationPages.append(ellipsis);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.page = String(pageNumber);
    button.textContent = String(pageNumber);
    button.className = pageNumber === page
      ? 'page-num-btn w-10 h-10 rounded bg-primary text-on-primary font-body text-label-lg tabular-nums'
      : 'page-num-btn w-10 h-10 rounded border border-outline-variant bg-white text-dark-brown hover:bg-warm-beige font-body text-label-lg tabular-nums';
    if (pageNumber === page) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => goToPage(pageNumber));
    paginationPages.append(button);
    previousPage = pageNumber;
  });
}

function goToPage(nextPage) {
  page = Math.max(1, nextPage);
  updateUrl();
  refresh();
}

async function refresh() {
  const request = ++sequence;
  grid?.setAttribute('aria-busy', 'true');
  try {
    const result = await getProducts({
      query,
      skinTypes,
      minPrice: 0,
      maxPrice,
      sort: sort?.value || 'default',
      page,
    });
    if (request !== sequence) return;
    const items = result.items || [];
    const total = Number(result.count) || 0;
    const pageCount = Number(result.pageCount) || 0;
    if (pageCount > 0 && page > pageCount) {
      page = pageCount;
      updateUrl();
      return refresh();
    }
    const firstItem = total ? (page - 1) * 6 + 1 : 0;
    const lastItem = total ? firstItem + items.length - 1 : 0;
    grid?.replaceChildren(...items.map(createProductCard));
    syncWishlistProductCards();
    if (count) count.textContent = `Showing ${firstItem}–${lastItem} of ${total} ${total === 1 ? 'product' : 'products'}`;
    empty?.classList.toggle('hidden', items.length > 0);
    grid?.classList.toggle('hidden', items.length === 0);
    renderPagination(pageCount);
  } catch (error) {
    if (request !== sequence) return;
    const message = document.createElement('p');
    message.className = 'col-span-full py-8 text-center';
    message.textContent = error.message || 'Products could not be loaded.';
    grid?.replaceChildren(message);
    if (count) count.textContent = 'Products unavailable';
  } finally {
    if (request === sequence) grid?.setAttribute('aria-busy', 'false');
  }
}

syncSkinTypeControls();
document.querySelectorAll('.skin-type-filter').forEach((input) => input.addEventListener('change', () => {
  skinTypes = [...new Set([...document.querySelectorAll('.skin-type-filter:checked')].map((item) => item.value))];
  page = 1;
  syncSkinTypeControls();
  updateUrl();
  refresh();
}));

document.querySelectorAll('.filter-search-input').forEach((input) => input.addEventListener('input', () => {
  query = input.value.trim();
  document.querySelectorAll('.filter-search-input').forEach((other) => { other.value = input.value; });
  clearTimeout(timer);
  timer = setTimeout(() => {
    page = 1;
    updateUrl();
    refresh();
  }, 250);
}));

document.querySelectorAll('.filter-price-slider').forEach((input) => input.addEventListener('input', () => {
  maxPrice = Number(input.value);
  document.querySelectorAll('.filter-price-slider').forEach((other) => { other.value = input.value; });
  document.querySelectorAll('.price-range-display').forEach((label) => {
    label.textContent = `EGP 0 – EGP ${maxPrice.toLocaleString('en-EG')}`;
  });
  page = 1;
  updateUrl();
  refresh();
}));
sort?.addEventListener('change', () => {
  page = 1;
  updateUrl();
  refresh();
});
previousButton?.addEventListener('click', () => { if (page > 1) goToPage(page - 1); });
nextButton?.addEventListener('click', () => goToPage(page + 1));

document.querySelectorAll('.reset-filters-btn').forEach((button) => button.addEventListener('click', () => {
  query = '';
  maxPrice = PRICE_LIMIT;
  skinTypes = [];
  page = 1;
  params.delete('skin_type');
  updateUrl();
  document.querySelectorAll('.filter-search-input').forEach((input) => { input.value = ''; });
  document.querySelectorAll('.filter-price-slider').forEach((input) => { input.value = String(PRICE_LIMIT); });
  document.querySelectorAll('.price-range-display').forEach((label) => { label.textContent = `EGP 0 – EGP ${PRICE_LIMIT.toLocaleString('en-EG')}`; });
  syncSkinTypeControls();
  if (sort) sort.value = 'default';
  refresh();
}));

refresh();
