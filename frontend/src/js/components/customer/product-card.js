const DETAILS_URL = '/pages/customer/product-details.html';

function key(value = '') {
  return String(value).toLowerCase();
}

function makeButton(label, text, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'add-to-cart-btn w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-md rounded-full transition-colors duration-state-change ease-state-change';
  button.setAttribute('aria-label', label);
  const symbol = document.createElement('span');
  symbol.className = 'material-symbols-outlined icon-light text-title-md';
  symbol.setAttribute('aria-hidden', 'true');
  symbol.textContent = icon;
  const caption = document.createElement('span');
  caption.className = 'font-body text-label-lg';
  caption.dataset.designTextToken = 'label-lg';
  caption.textContent = text;
  button.append(symbol, caption);
  return button;
}

export function createProductCard(product, { home = false } = {}) {
  const card = document.createElement('article');
  card.className = 'product-card group h-full bg-surface-bright border border-outline-variant rounded-lg overflow-hidden flex flex-col transition-shadow duration-card-hover ease-card-hover hover:shadow-2xl hover:shadow-dark-brown/10';
  Object.assign(card.dataset, {
    slug: product.slug,
    name: product.name,
    price: String(product.price),
    order: String(product.id),
    newest: String(product.id),
  });

  const detailsUrl = `${DETAILS_URL}?id=${encodeURIComponent(product.slug)}`;
  const imageArea = document.createElement('div');
  imageArea.className = 'relative bg-warm-beige aspect-[4/5] overflow-hidden';
  const imageLink = document.createElement('a');
  imageLink.href = detailsUrl;
  imageLink.className = 'block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';
  imageLink.setAttribute('aria-label', `View ${product.name} details`);
  const image = document.createElement('img');
  if (product.image) {
    image.src = product.image;
    image.alt = product.imageAlt || product.name;
  } else {
    imageArea.textContent = 'Product image unavailable';
    imageArea.classList.add('flex', 'items-center', 'justify-center', 'font-body', 'text-body-sm', 'text-on-surface-muted');
  }
  image.loading = 'lazy';
  image.className = 'w-full h-full object-cover object-center transition-transform duration-card-hover ease-card-hover group-hover:scale-105';
  if (product.image) {
    imageLink.appendChild(image);
    imageArea.appendChild(imageLink);
  }

  const wishlistButton = document.createElement('button');
  wishlistButton.type = 'button';
  wishlistButton.className = 'wishlist-toggle absolute top-gutter-md right-gutter-md w-10 h-10 rounded-full bg-cream/90 backdrop-blur text-dark-brown border border-outline-variant flex items-center justify-center hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change';
  wishlistButton.setAttribute('aria-label', `Add ${product.name} to wishlist`);
  wishlistButton.setAttribute('aria-pressed', 'false');
  const heart = document.createElement('span');
  heart.className = 'material-symbols-outlined icon-light text-title-md';
  heart.textContent = 'favorite';
  wishlistButton.appendChild(heart);
  imageArea.appendChild(wishlistButton);

  const desktopAction = document.createElement('div');
  desktopAction.className = 'p-gutter-md lg:absolute lg:inset-x-0 lg:bottom-0 lg:opacity-0 lg:translate-y-2 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 lg:focus-within:opacity-100 lg:focus-within:translate-y-0 transition-all duration-state-change ease-state-change hidden lg:block';
  desktopAction.appendChild(makeButton('Add to Cart', 'Add to Cart', 'shopping_bag'));
  imageArea.appendChild(desktopAction);

  const content = document.createElement('div');
  content.className = 'p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between';
  const header = document.createElement('header');
  header.className = home ? 'flex items-baseline justify-between gap-gutter-sm' : 'flex flex-col gap-gutter-xs';
  const title = document.createElement('h3');
  title.className = 'font-headline text-headline-sm text-dark-brown';
  title.dataset.designTextToken = 'headline-sm';
  const titleLink = document.createElement('a');
  titleLink.href = detailsUrl;
  titleLink.className = 'hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm';
  titleLink.textContent = product.name;
  title.appendChild(titleLink);
  const price = document.createElement('span');
  price.className = 'font-body text-title-md text-dark-brown tabular-nums';
  price.dataset.designTextToken = 'title-md';
  price.textContent = `EGP ${new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(product.price) || 0)}`;
  header.append(title, price);
  content.appendChild(header);

  const mobileAction = document.createElement('footer');
  mobileAction.className = 'lg:hidden';
  mobileAction.appendChild(makeButton('Add to Cart', 'Add to Cart', 'shopping_bag'));
  content.appendChild(mobileAction);
  card.append(imageArea, content);
  return card;
}
