import { mountCustomerLayout } from '../../layout.js';
import { addWishlistItem, getWishlist, removeWishlistItem } from '../../services/wishlist.service.js';
import { requireVerifiedWishlistAccess } from '../../services/wishlist-access.service.js';
import { getProduct, getProducts } from '../../services/products.service.js';
import { addCartItem, redirectToCartLogin } from '../../services/cart.service.js';

let PRODUCT = null;
let VIEWS = [];
let activeViewIndex = 0;

const byId = (id) => document.getElementById(id);

function show(element, visible, display = 'flex') {
  if (!element) return;
  element.classList.toggle('hidden', !visible);
  if (visible) element.classList.add(display);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function money(value) {
  return `EGP ${Number(value || 0).toLocaleString('en-EG')}`;
}

function updateHeaderCount(id, value) {
  const badge = byId(id);
  if (badge) badge.textContent = String(value);
}

function normalizeProduct(data) {
  const editorial = data.editorial || {};
  const gallery = (data.gallery || []).map((item) => item.image).filter(Boolean);
  return {
    id: data.slug,
    slug: data.slug,
    name: data.name,
    price: Number(data.price),
    image: data.image || gallery[0],
    gallery,
    stock: Number(data.stock) || 0,
    category: data.category,
    categorySlug: data.categorySlug,
    skinType: data.skinType,
    keyIngredients: data.keyIngredients,
    size: data.size,
    summary: editorial.tagline || data.description,
    description: data.description,
    editorial,
  };
}

function renderBreadcrumb() {
  const nav = byId('product-breadcrumb');
  if (!nav) return;
  const crumb = (label, href, current = false) => {
    const node = href ? el('a', 'hover:text-dark-brown transition-colors duration-state-change', label) : el('span', current ? 'text-dark-brown font-medium' : '', label);
    if (href) node.href = href;
    if (current) node.setAttribute('aria-current', 'page');
    return node;
  };
  const slash = () => el('span', '', '/');
  const parts = [crumb('Home', '/'), slash(), crumb('Shop', '/pages/customer/shop.html'), slash()];
  if (PRODUCT.category) {
    parts.push(crumb(PRODUCT.category, `/pages/customer/shop.html?category=${encodeURIComponent(PRODUCT.categorySlug || '')}`), slash());
  }
  parts.push(crumb(PRODUCT.name, null, true));
  nav.replaceChildren(...parts);
}

function renderStock() {
  const text = byId('stock-text');
  const dot = byId('stock-dot');
  if (!text) return;
  const inStock = PRODUCT.stock > 0;
  text.textContent = inStock ? `In Stock · ${PRODUCT.stock} left` : 'Out of stock';
  if (dot) {
    dot.classList.toggle('bg-success', inStock);
    dot.classList.toggle('bg-error', !inStock);
  }
  const addButton = byId('add-product-to-cart');
  if (addButton && !inStock) {
    addButton.disabled = true;
    addButton.classList.add('opacity-50', 'cursor-not-allowed');
    const label = byId('add-cart-label');
    if (label) label.textContent = 'Out of Stock';
  }
}

function renderHeading() {
  const title = byId('product-title');
  const accent = (PRODUCT.editorial.titleAccent || '').trim();
  if (title) {
    title.replaceChildren();
    if (accent && PRODUCT.name.includes(accent)) {
      const index = PRODUCT.name.indexOf(accent);
      const before = PRODUCT.name.slice(0, index).trim();
      const after = PRODUCT.name.slice(index + accent.length).trim();
      if (before) title.append(document.createTextNode(`${before} `));
      title.append(el('em', 'italic text-cocoa', accent));
      if (after) title.append(document.createTextNode(` ${after}`));
    } else {
      title.textContent = PRODUCT.name;
    }
  }
  const tagline = byId('product-tagline');
  if (tagline && PRODUCT.summary) {
    tagline.textContent = PRODUCT.summary;
    show(tagline, true, 'block');
  }
  const badge = byId('step-badge');
  if (badge && PRODUCT.editorial.stepBadge) {
    byId('step-badge-text').textContent = PRODUCT.editorial.stepBadge;
    show(badge, true, 'inline-flex');
  }
}

function renderActives() {
  const actives = (PRODUCT.editorial.actives || []).filter((item) => item && item.name);
  const card = byId('actives-card');
  if (!card || !actives.length) return;
  show(card, true);

  const pager = byId('active-pager');
  const renderActive = (index) => {
    const item = actives[index];
    byId('active-badge').textContent = `Active ${String(index + 1).padStart(2, '0')} / ${String(actives.length).padStart(2, '0')}`;
    byId('active-title').textContent = item.name || '';
    byId('active-role').textContent = item.role || '';
    const desc = byId('active-desc');
    desc.textContent = item.description || '';
    desc.classList.toggle('hidden', !item.description);
    pager.querySelectorAll('button').forEach((button, buttonIndex) => {
      const isActive = buttonIndex === index;
      button.className = `flex-1 py-2 rounded-full font-label text-label-sm transition-colors duration-state-change ${isActive ? 'bg-ink text-cream' : 'bg-cream text-on-surface-muted hover:text-dark-brown'}`;
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  pager.replaceChildren(...actives.map((item, index) => {
    const button = el('button', '', String(index + 1).padStart(2, '0'));
    button.type = 'button';
    button.addEventListener('click', () => renderActive(index));
    return button;
  }));
  renderActive(0);
}

function renderProfile() {
  const rows = (PRODUCT.editorial.profile || []).filter((row) => row && row.label && row.value);
  const list = byId('profile-list');
  if (!list) return;
  let data = rows;
  if (!data.length) {
    data = [
      PRODUCT.size ? { label: 'Size', value: PRODUCT.size } : null,
      PRODUCT.keyIngredients ? { label: 'Key Ingredients', value: PRODUCT.keyIngredients } : null,
      PRODUCT.skinType ? { label: 'Skin Type', value: PRODUCT.skinType } : null,
    ].filter(Boolean);
  }
  if (!data.length) return;
  list.replaceChildren(...data.map((row, index) => {
    const wrap = el('div', `flex justify-between items-center gap-4 py-2 ${index < data.length - 1 ? 'border-b border-outline-variant' : ''}`);
    wrap.append(el('dt', 'font-body text-body-md text-on-surface-muted', row.label));
    wrap.append(el('dd', 'font-mono text-mono-sm text-dark-brown tabular-nums text-right', row.value));
    return wrap;
  }));
  show(byId('profile-card'), true);
}

function buildViews() {
  const editorial = PRODUCT.editorial;
  const views = [];
  const push = (label, src) => {
    if (!src || views.some((view) => view.src === src)) return;
    views.push({ label, src });
  };
  push('Product', PRODUCT.image);
  push('Texture', editorial.textureImage);
  const extras = (PRODUCT.gallery || []).filter((src) => src && src !== PRODUCT.image);
  extras.forEach((src, index) => push(extras.length === 1 ? 'Detail' : `Detail ${index + 1}`, src));
  return views;
}

function renderStage() {
  VIEWS = buildViews();
  activeViewIndex = 0;
  const image = byId('stage-image');
  const tabs = byId('stage-tabs');
  if (!image) return;
  const applyView = (index) => {
    activeViewIndex = index;
    const view = VIEWS[index];
    if (!view) return;
    image.src = view.src;
    image.alt = `${PRODUCT.name} — ${view.label.toLowerCase()} view`;
    tabs?.querySelectorAll('button').forEach((button, buttonIndex) => {
      const isActive = buttonIndex === index;
      button.className = `px-5 py-2 rounded-full font-label text-label-sm transition-colors duration-state-change ${isActive ? 'bg-ink text-cream' : 'text-on-surface-muted hover:text-dark-brown'}`;
      button.setAttribute('aria-selected', String(isActive));
    });
  };
  if (tabs && VIEWS.length > 1) {
    tabs.replaceChildren(...VIEWS.map((view, index) => {
      const button = el('button', '', view.label);
      button.type = 'button';
      button.setAttribute('role', 'tab');
      button.addEventListener('click', () => applyView(index));
      return button;
    }));
    show(tabs, true, 'inline-flex');
  } else {
    show(tabs, false);
  }
  applyView(0);
}

function renderRoutine() {
  const routine = PRODUCT.editorial.routine || {};
  const steps = (routine.steps || []).filter((step) => step && step.title);
  if (!steps.length) return;
  const card = byId('routine-card');
  const list = byId('routine-steps');
  if (!card || !list) return;
  if (routine.title) byId('routine-title').textContent = routine.title;
  list.replaceChildren(...steps.map((step, index) => {
    const current = Boolean(step.current);
    const row = el('div', `flex items-center justify-between gap-3 p-3 rounded-md ${current ? 'bg-surface-bright text-dark-brown' : 'bg-ink-soft text-cream'}`);
    const left = el('div', 'flex items-center gap-3');
    left.append(el('span', `font-mono text-mono-sm ${current ? 'text-cocoa' : 'text-cream/70'}`, String(index + 1).padStart(2, '0')));
    left.append(el('span', current ? 'font-title text-title-md' : 'font-body text-body-md', step.title));
    row.append(left);
    if (current) row.append(el('span', 'font-label text-label-sm text-cocoa uppercase', 'Here'));
    return row;
  }));
  show(card, true);
}

function renderCompatibility() {
  const chips = (PRODUCT.editorial.compatibility || []).filter(Boolean);
  const card = byId('compat-card');
  const wrap = byId('compat-chips');
  if (!card || !wrap || !chips.length) return;
  wrap.replaceChildren(...chips.map((chip) => el('span', 'px-3 py-1 rounded-full bg-surface-bright border border-outline-variant font-label text-label-sm text-dark-brown', chip)));
  show(card, true);
}

function updateColumns() {
  const isVisible = (id) => {
    const node = byId(id);
    return Boolean(node) && !node.classList.contains('hidden');
  };
  const leftHasCards = isVisible('actives-card') || isVisible('profile-card');
  const rightHasCards = isVisible('routine-card') || isVisible('compat-card');
  show(byId('product-left'), leftHasCards);
  show(byId('product-right'), rightHasCards);
  const stage = byId('stage-column');
  if (stage) {
    stage.classList.remove('lg:col-span-6', 'lg:col-span-9', 'lg:col-span-12');
    stage.classList.add(`lg:col-span-${12 - (leftHasCards ? 3 : 0) - (rightHasCards ? 3 : 0)}`);
  }
}

function renderBuyBar() {
  byId('buy-price').textContent = money(PRODUCT.price);
  const size = byId('buy-size');
  if (PRODUCT.size) size.textContent = PRODUCT.size;
  const authenticity = byId('buy-authenticity');
  if (PRODUCT.editorial.authenticityNote) {
    byId('buy-authenticity-text').textContent = PRODUCT.editorial.authenticityNote;
    show(authenticity, true, 'inline-flex');
  }
  const delivery = byId('buy-delivery');
  if (PRODUCT.editorial.deliveryNote) {
    byId('buy-delivery-text').textContent = PRODUCT.editorial.deliveryNote;
    show(delivery, true, 'inline-flex');
  }
  byId('add-cart-label').textContent = PRODUCT.stock > 0 ? `Add to Bag — ${money(PRODUCT.price)}` : 'Out of Stock';
}

function feedback(message, { link = false, icon = 'check_circle' } = {}) {
  const box = byId('product-feedback');
  if (!box) return;
  byId('feedback-text').textContent = message;
  byId('feedback-icon').textContent = icon;
  show(byId('feedback-link'), link, 'inline');
  show(box, true);
}

function clearFeedback() {
  show(byId('product-feedback'), false);
}

function renderDossier() {
  const editorial = PRODUCT.editorial;
  const formula = editorial.formula || {};
  const layering = (editorial.layering || []).filter((step) => step && step.title);
  const inci = (editorial.inci || '').trim();
  const shippingInfo = (editorial.deliveryInfo || '').trim();
  const storageNote = (editorial.storageNote || '').trim();

  const tabs = [];
  if (formula.title || formula.body || (formula.feel || []).length) tabs.push({ id: 'formula', label: 'Formula & Feel' });
  if (layering.length) tabs.push({ id: 'layering', label: 'How to Layer' });
  if (inci) tabs.push({ id: 'inci', label: 'Full Ingredients' });
  if (shippingInfo || storageNote) tabs.push({ id: 'shipping', label: 'Shipping & Care' });
  if (!tabs.length) return;

  if (tabs.some((tab) => tab.id === 'formula')) {
    byId('formula-title').textContent = formula.title || '';
    const body = byId('formula-body');
    body.textContent = formula.body || '';
    body.classList.toggle('hidden', !formula.body);
    const badges = (formula.badges || []).filter(Boolean);
    byId('formula-badges').replaceChildren(...badges.map((badge) => el('span', 'px-3.5 py-1.5 rounded-full bg-cream border border-outline-variant font-label text-label-sm text-dark-brown', badge)));
    const feel = (formula.feel || []).filter((metric) => metric && metric.label);
    byId('formula-feel').replaceChildren(...feel.map((metric) => {
      const wrap = el('div', 'flex flex-col gap-2');
      const head = el('div', 'flex justify-between font-label text-label-sm text-dark-brown');
      head.append(el('span', '', metric.label), el('span', '', metric.value || ''));
      const track = el('div', 'h-2 rounded-full bg-warm-beige overflow-hidden');
      const percent = Math.max(0, Math.min(100, Number(metric.percent) || 0));
      const fill = el('div', 'h-full rounded-full bg-ink');
      fill.style.width = `${percent}%`;
      track.append(fill);
      wrap.append(head, track);
      return wrap;
    }));
    show(byId('formula-feel'), (formula.feel || []).length > 0);
  }

  if (layering.length) {
    byId('layering-steps').replaceChildren(...layering.map((step) => {
      const current = Boolean(step.current);
      const card = el('div', `p-6 rounded-lg border flex flex-col gap-3 ${current ? 'bg-ink text-cream border-ink' : 'bg-cream border-outline-variant'}`);
      const head = el('div', 'flex items-center justify-between');
      head.append(el('span', `font-label text-label-sm uppercase ${current ? 'text-accent' : 'text-on-surface-muted'}`, step.step || ''));
      head.append(el('span', `material-symbols-outlined icon-light text-title-lg ${current ? 'text-accent' : 'text-dark-brown'}`, step.icon || 'spa'));
      card.append(head);
      card.append(el('h3', `font-headline text-headline-md ${current ? 'text-cream' : 'text-dark-brown'}`, step.title));
      if (step.body) card.append(el('p', `font-body text-body-md ${current ? 'text-cream/80' : 'text-on-surface-muted'}`, step.body));
      return card;
    }));
  }

  if (inci) byId('inci-text').textContent = inci;
  if (shippingInfo) {
    byId('shipping-info').textContent = shippingInfo;
    show(byId('shipping-info-block'), true, 'flex');
  }
  if (storageNote) {
    byId('storage-note').textContent = storageNote;
    show(byId('storage-note-block'), true, 'flex');
  }

  const tabBar = byId('dossier-tabs');
  const activate = (id) => {
    tabBar.querySelectorAll('button').forEach((button) => {
      const isActive = button.dataset.target === id;
      button.className = `px-5 py-2.5 rounded-full font-label text-label-lg transition-colors duration-state-change ${isActive ? 'bg-ink text-cream' : 'text-on-surface-muted hover:text-dark-brown'}`;
      button.setAttribute('aria-selected', String(isActive));
      button.tabIndex = isActive ? 0 : -1;
    });
    tabs.forEach((tab) => show(byId(`panel-${tab.id}`), tab.id === id, tab.id === 'inci' ? 'flex' : 'block'));
  };
  tabBar.replaceChildren(...tabs.map((tab) => {
    const button = el('button', '');
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.id = `tab-${tab.id}`;
    button.dataset.target = tab.id;
    button.append(el('span', '', tab.label));
    button.addEventListener('click', () => activate(tab.id));
    return button;
  }));
  activate(tabs[0].id);
  show(byId('dossier-section'), true, 'block');
}

function relatedCard(product) {
  const editorial = product.editorial || {};
  const card = el('article', 'h-full rounded-lg bg-cream border border-outline-variant p-4 md:p-6 flex items-center gap-4 md:gap-6');
  const media = el('img', 'w-20 h-20 md:w-28 md:h-28 rounded-md object-cover shrink-0');
  media.src = product.image || '';
  media.alt = product.name;
  media.loading = 'lazy';
  card.append(media);

  const body = el('div', 'flex-1 flex flex-col justify-between gap-3 min-w-0');
  const header = el('header', 'flex flex-col gap-1');
  const label = editorial.stepBadge || product.category || '';
  if (label) header.append(el('span', 'font-label text-label-sm text-cocoa uppercase', label));
  header.append(el('h3', 'font-title text-title-md md:text-title-lg text-dark-brown', product.name));
  const summary = editorial.tagline || product.description || '';
  if (summary) header.append(el('p', 'font-body text-body-md text-on-surface-muted', summary));
  body.append(header);

  const footer = el('footer', 'flex items-center justify-between gap-4 pt-1');
  footer.append(el('span', 'font-title text-title-md text-dark-brown tabular-nums', money(product.price)));
  const add = el('button', 'inline-flex items-center gap-1.5 px-3.5 py-1.5 md:px-4 md:py-2 rounded-full border border-outline-variant bg-surface-bright text-dark-brown hover:bg-warm-beige transition-colors duration-state-change');
  add.type = 'button';
  add.append(el('span', 'font-label text-label-sm md:text-label-lg', 'Add'));
  add.addEventListener('click', async () => {
    add.disabled = true;
    try {
      const cart = await addCartItem(product.slug, 1);
      updateHeaderCount('cart-count', cart.count);
      updateHeaderCount('mobile-cart-count', cart.count);
      window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: cart.count } }));
      feedback(`${product.name} added to your bag.`, { link: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (!redirectToCartLogin(error)) feedback(error.message || 'Could not update your bag.', { icon: 'error' });
    } finally {
      add.disabled = false;
    }
  });
  footer.append(add);
  body.append(footer);
  card.append(body);
  return card;
}

async function loadPairs() {
  if (!PRODUCT.categorySlug) return;
  try {
    const result = await getProducts({ types: [PRODUCT.categorySlug] });
    const items = (result.items || []).filter((item) => item.slug !== PRODUCT.slug).slice(0, 2);
    if (!items.length) return;
    byId('pairs-grid').replaceChildren(...items.map(relatedCard));
    const link = byId('pairs-link');
    link.href = `/pages/customer/shop.html?category=${encodeURIComponent(PRODUCT.categorySlug)}`;
    byId('pairs-link-text').textContent = `Explore ${PRODUCT.category}`;
    show(byId('pairs-section'), true);
  } catch {
    // Related products are an enhancement; the page still works without them.
  }
}

function initQuantityAndCart() {
  const output = byId('quantity-value');
  const addButton = byId('add-product-to-cart');
  let quantity = 1;

  byId('quantity-decrease')?.addEventListener('click', () => {
    quantity = Math.max(1, quantity - 1);
    if (output) output.value = String(quantity);
  });
  byId('quantity-increase')?.addEventListener('click', () => {
    quantity = Math.min(PRODUCT.stock, quantity + 1);
    if (output) output.value = String(quantity);
    if (quantity === PRODUCT.stock) feedback(`Only ${PRODUCT.stock} items are available.`, { icon: 'info' });
  });

  addButton?.addEventListener('click', async () => {
    addButton.disabled = true;
    clearFeedback();
    try {
      const cart = await addCartItem(PRODUCT.slug, quantity);
      updateHeaderCount('cart-count', cart.count);
      updateHeaderCount('mobile-cart-count', cart.count);
      window.dispatchEvent(new CustomEvent('skinora:cart-updated', { detail: { count: cart.count } }));
      feedback(`${quantity} ${quantity === 1 ? 'product' : 'products'} added to your bag.`, { link: true });
      const label = byId('add-cart-label');
      if (label) {
        label.textContent = 'Added to Bag';
        window.setTimeout(() => {
          if (label.isConnected) label.textContent = `Add to Bag — ${money(PRODUCT.price)}`;
        }, 1400);
      }
    } catch (error) {
      if (!redirectToCartLogin(error)) feedback(error.message || 'Could not update your bag. Please try again.', { icon: 'error' });
    } finally {
      addButton.disabled = false;
    }
  });
}

function initWishlist() {
  const button = byId('product-wishlist-toggle');
  const icon = byId('wishlist-icon');
  let wishlistSessionAuthorized = false;
  let savedWishlist = [];

  function updateWishlist(items = savedWishlist) {
    savedWishlist = items;
    const isSaved = savedWishlist.some((item) => item.id === PRODUCT.id || item.slug === PRODUCT.slug);
    button?.setAttribute('aria-pressed', String(isSaved));
    button?.setAttribute('aria-label', isSaved ? 'Remove from wishlist' : 'Add to wishlist');
    icon?.classList.toggle('icon-filled', isSaved);
    icon?.classList.toggle('icon-light', !isSaved);
    for (const id of ['wishlist-count', 'mobile-wishlist-count']) {
      const badge = byId(id);
      if (!badge) continue;
      badge.textContent = String(savedWishlist.length);
      badge.classList.toggle('hidden', savedWishlist.length === 0);
    }
  }

  updateWishlist();
  getWishlist().then((wishlist) => {
    wishlistSessionAuthorized = true;
    updateWishlist(wishlist.items);
  }).catch(() => {});

  button?.addEventListener('click', async () => {
    button.disabled = true;
    if (!wishlistSessionAuthorized) {
      try {
        const wishlist = await requireVerifiedWishlistAccess();
        if (!wishlist) return;
        updateWishlist(wishlist.items);
        wishlistSessionAuthorized = true;
      } catch {
        feedback('Wishlist is unavailable right now. Please try again.', { icon: 'error' });
        button.disabled = false;
        return;
      }
    }
    const exists = savedWishlist.some((item) => item.id === PRODUCT.id || item.slug === PRODUCT.slug);
    try {
      const wishlist = exists ? await removeWishlistItem(PRODUCT.id) : await addWishlistItem(PRODUCT.id);
      updateWishlist(wishlist.items);
      feedback(exists ? 'Removed from your wishlist.' : 'Added to your wishlist.');
    } catch (error) {
      feedback(error.message || 'Could not update your wishlist. Please try again.', { icon: 'error' });
    } finally {
      button.disabled = false;
    }
  });
}

function initNavigation() {
  const header = document.querySelector('#customer-navbar > header');
  const updateHeaderOnScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeaderOnScroll();
  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });

  const menuToggle = byId('mobile-menu-toggle');
  const menuIcon = byId('mobile-menu-icon');
  const menuDrawer = byId('mobile-menu-drawer');

  function closeMobileMenu() {
    if (!menuToggle || !menuIcon || !menuDrawer) return;
    menuDrawer.classList.add('hidden');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
    menuIcon.textContent = 'menu';
  }

  menuToggle?.addEventListener('click', () => {
    if (!menuIcon || !menuDrawer) return;
    const open = menuDrawer.classList.contains('hidden');
    menuDrawer.classList.toggle('hidden', !open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuIcon.textContent = open ? 'close' : 'menu';
  });
  menuDrawer?.querySelectorAll('.mobile-nav-link').forEach((link) => link.addEventListener('click', closeMobileMenu));

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeMobileMenu();
  });
}

function showProductUnavailable(message) {
  const main = document.querySelector('main');
  const details = main?.querySelector('section[aria-labelledby="product-title"]');
  details?.classList.add('hidden');
  byId('dossier-section')?.classList.add('hidden');
  byId('pairs-section')?.classList.add('hidden');
  const panel = el('section', 'mx-auto my-16 max-w-2xl px-page-margin text-center');
  panel.append(el('h1', 'font-headline text-headline-lg text-dark-brown', 'Product unavailable'));
  panel.append(el('p', 'mt-4 font-body text-body-md text-on-surface-muted', message));
  const link = el('a', 'mt-6 inline-flex rounded-full bg-ink px-gutter-lg py-gutter-md text-cream', 'Back to Shop');
  link.href = '/pages/customer/shop.html';
  panel.append(link);
  main?.prepend(panel);
}

async function loadProductDetails() {
  const slug = new URLSearchParams(window.location.search).get('id');
  if (!slug) {
    showProductUnavailable('Choose a product from the shop to see its details.');
    return;
  }
  try {
    PRODUCT = normalizeProduct(await getProduct(slug));
    document.title = `${PRODUCT.name} | Skinora`;
    renderBreadcrumb();
    renderHeading();
    renderStock();
    renderActives();
    renderProfile();
    renderStage();
    renderRoutine();
    renderCompatibility();
    updateColumns();
    renderBuyBar();
    renderDossier();
    initQuantityAndCart();
    initWishlist();
    loadPairs();
  } catch (error) {
    showProductUnavailable(error.message || 'This product could not be loaded.');
  }
}

mountCustomerLayout('shop');
initNavigation();
loadProductDetails();
