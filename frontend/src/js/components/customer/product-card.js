const DETAILS_URL = '/pages/customer/product-details.html';

function makeActionButton(label, text, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'add-to-cart-btn product-card__action';
  button.setAttribute('aria-label', label);
  const symbol = document.createElement('span');
  symbol.className = 'material-symbols-outlined icon-light product-card__action-icon';
  symbol.setAttribute('aria-hidden', 'true');
  symbol.textContent = icon;
  const caption = document.createElement('span');
  caption.className = 'font-body product-card__action-label';
  caption.dataset.designTextToken = 'label-lg';
  caption.textContent = text;
  button.append(symbol, caption);
  return button;
}

function formatPrice(value) {
  return new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function cardMeta(product) {
  return [product.skinType, product.size].filter(Boolean).join(' · ');
}

export function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card product-card--overlay group relative w-full overflow-hidden rounded-lg aspect-[4/5] transition-shadow duration-card-hover ease-card-hover hover:shadow-2xl hover:shadow-dark-brown/25';
  Object.assign(card.dataset, {
    slug: product.slug,
    name: product.name,
    price: String(product.price),
    order: String(product.id),
    newest: String(product.id),
  });

  const detailsUrl = `${DETAILS_URL}?id=${encodeURIComponent(product.slug)}`;

  const media = document.createElement('div');
  media.className = 'product-card__media absolute inset-0 overflow-hidden';
  media.dataset.cardMedia = '';
  const imageLink = document.createElement('a');
  imageLink.href = detailsUrl;
  imageLink.className = 'block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';
  imageLink.setAttribute('aria-label', `View ${product.name} details`);
  if (product.image) {
    const image = document.createElement('img');
    image.src = product.image;
    image.alt = product.imageAlt || product.name;
    image.loading = 'lazy';
    image.className = 'product-card__image w-full h-full object-cover object-center';
    imageLink.appendChild(image);
  } else {
    imageLink.classList.add('flex', 'items-center', 'justify-center', 'font-body', 'text-body-sm', 'text-on-surface-muted');
    imageLink.textContent = 'Product image unavailable';
  }
  media.appendChild(imageLink);
  card.appendChild(media);

  const scrim = document.createElement('div');
  scrim.className = 'product-card__scrim absolute inset-0 pointer-events-none';
  scrim.setAttribute('aria-hidden', 'true');
  card.appendChild(scrim);

  const meta = cardMeta(product);
  if (meta) {
    const badge = document.createElement('span');
    badge.className = 'product-card__badge absolute top-gutter-md left-gutter-md';
    badge.textContent = meta;
    card.appendChild(badge);
  }

  const wishlistButton = document.createElement('button');
  wishlistButton.type = 'button';
  wishlistButton.className = 'wishlist-toggle product-card__wishlist absolute top-gutter-md right-gutter-md w-10 h-10 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream';
  wishlistButton.setAttribute('aria-label', `Add ${product.name} to wishlist`);
  wishlistButton.setAttribute('aria-pressed', 'false');
  const heart = document.createElement('span');
  heart.className = 'material-symbols-outlined icon-light text-title-md';
  heart.textContent = 'favorite';
  wishlistButton.appendChild(heart);
  card.appendChild(wishlistButton);

  const content = document.createElement('div');
  content.className = 'product-card__content absolute inset-x-0 bottom-0 flex flex-col gap-gutter-sm p-gutter-lg';
  content.dataset.cardContent = '';

  const title = document.createElement('h3');
  title.className = 'product-card__title font-headline text-headline-sm';
  title.dataset.designTextToken = 'headline-sm';
  const titleLink = document.createElement('a');
  titleLink.href = detailsUrl;
  titleLink.className = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream rounded-sm';
  titleLink.textContent = product.name;
  title.appendChild(titleLink);

  const row = document.createElement('div');
  row.className = 'flex items-center justify-between gap-gutter-md';
  const price = document.createElement('p');
  price.className = 'product-card__price font-body';
  price.dataset.designTextToken = 'title-md';
  const currency = document.createElement('span');
  currency.className = 'product-card__currency';
  currency.textContent = 'EGP';
  const amount = document.createElement('span');
  amount.className = 'product-card__amount';
  amount.textContent = formatPrice(product.price);
  price.append(currency, amount);

  row.append(price, makeActionButton('Add to Cart', 'Add to Cart', 'shopping_bag'));
  content.append(title, row);
  card.appendChild(content);

  return card;
}
