import { ApiError } from '../../services/api.service.js';
import { createAdminProduct, getAdminImages, getAdminProduct, updateAdminProduct } from '../../services/admin-products.service.js';

const form = document.getElementById('product-form');
const queryId = new URLSearchParams(location.search).get('id');

const fields = {
  name: document.getElementById('product-name'),
  price: document.getElementById('product-price'),
  description: document.getElementById('product-description'),
  category: document.getElementById('product-category'),
  skinType: document.getElementById('product-skin-type'),
  keyIngredients: document.getElementById('product-ingredients'),
  size: document.getElementById('product-size'),
  stock: document.getElementById('stock-quantity'),
  featured: document.getElementById('featured-product'),
};

const editorialFields = {
  titleAccent: document.getElementById('editorial-title-accent'),
  tagline: document.getElementById('editorial-tagline'),
  stepBadge: document.getElementById('editorial-step-badge'),
  authenticityNote: document.getElementById('editorial-authenticity'),
  deliveryNote: document.getElementById('editorial-delivery'),
  compatibility: document.getElementById('editorial-compatibility'),
  routineTitle: document.getElementById('editorial-routine-title'),
  formulaTitle: document.getElementById('editorial-formula-title'),
  formulaBody: document.getElementById('editorial-formula-body'),
  formulaBadges: document.getElementById('editorial-formula-badges'),
  inci: document.getElementById('editorial-inci'),
  deliveryInfo: document.getElementById('editorial-delivery-info'),
  storageNote: document.getElementById('editorial-storage-note'),
};

const feedback = document.getElementById('form-feedback');
const feedbackText = document.getElementById('form-feedback-text');
const imagePicker = document.getElementById('image-picker');
const imagePickerEmpty = document.getElementById('image-picker-empty');
const textureSelect = document.getElementById('texture-image-select');
const imageError = document.getElementById('image-error');

let product = null;
let busy = false;
let availableImages = [];
let selectedImages = [];
let selectedTexture = '';

const inputClass = 'w-full rounded border border-outline-variant bg-cream px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none';

function feedbackMessage(message) {
  feedbackText.textContent = message;
  feedback.classList.remove('hidden');
  feedback.classList.add('flex');
}

function slugify(text) {
  return text.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function textInput(placeholder, maxLength = 255) {
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = maxLength;
  input.placeholder = placeholder;
  input.className = inputClass;
  return input;
}

function textArea(placeholder, rows = 2, maxLength = 500) {
  const area = document.createElement('textarea');
  area.rows = rows;
  area.maxLength = maxLength;
  area.placeholder = placeholder;
  area.className = inputClass;
  return area;
}

function rowShell(container, extraClass = '') {
  const row = document.createElement('div');
  row.className = `rounded border border-outline-variant bg-cream p-gutter-md flex flex-col gap-gutter-sm ${extraClass}`;
  row.dataset.row = '';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-muted hover:bg-warm-beige hover:text-dark-brown';
  remove.setAttribute('aria-label', 'Remove');
  remove.innerHTML = '<span class="material-symbols-outlined icon-light text-title-md">close</span>';
  remove.addEventListener('click', () => row.remove());
  container.append(row);
  return { row, remove };
}

function fieldWrap(labelText, control, className = 'flex-1') {
  const wrap = document.createElement('label');
  wrap.className = `${className} flex flex-col gap-1`;
  const span = document.createElement('span');
  span.className = 'font-body text-label-sm text-on-surface-muted';
  span.textContent = labelText;
  wrap.append(span, control);
  return wrap;
}

function checkWrap(labelText) {
  const wrap = document.createElement('label');
  wrap.className = 'inline-flex items-center gap-gutter-sm font-body text-body-md text-dark-brown';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.dataset.field = 'current';
  input.className = 'rounded border-outline text-primary focus:ring-primary';
  const span = document.createElement('span');
  span.textContent = labelText;
  wrap.append(input, span);
  return { wrap, input };
}

/* ---------- Repeatable rows ---------- */

function addActiveRow(data = {}) {
  const container = document.getElementById('actives-rows');
  const { row, remove } = rowShell(container);
  const top = document.createElement('div');
  top.className = 'flex items-start gap-gutter-sm';
  const name = textInput('10% Niacinamide', 80);
  name.dataset.field = 'name';
  name.value = data.name || '';
  const role = textInput('Sebum & pore clarity', 80);
  role.dataset.field = 'role';
  role.value = data.role || '';
  top.append(fieldWrap('Name', name), fieldWrap('Role', role), remove);
  const description = textArea('What this active does…', 2, 400);
  description.dataset.field = 'description';
  description.value = data.description || '';
  row.append(top, fieldWrap('Description', description));
}

function addProfileRow(data = {}) {
  const container = document.getElementById('profile-rows');
  const { row, remove } = rowShell(container);
  const top = document.createElement('div');
  top.className = 'flex items-start gap-gutter-sm';
  const label = textInput('Volume', 60);
  label.dataset.field = 'label';
  label.value = data.label || '';
  const value = textInput('30 ml', 120);
  value.dataset.field = 'value';
  value.value = data.value || '';
  top.append(fieldWrap('Label', label), fieldWrap('Value', value), remove);
  row.append(top);
}

function addRoutineRow(data = {}) {
  const container = document.getElementById('routine-rows');
  const { row, remove } = rowShell(container);
  const top = document.createElement('div');
  top.className = 'flex items-start gap-gutter-sm';
  const title = textInput('Purifying cleanser', 100);
  title.dataset.field = 'title';
  title.value = data.title || '';
  const check = checkWrap('This product');
  check.input.checked = Boolean(data.current);
  top.append(fieldWrap('Step', title), remove);
  row.append(top, check.wrap);
}

function addFeelRow(data = {}) {
  const container = document.getElementById('feel-rows');
  const { row, remove } = rowShell(container);
  const top = document.createElement('div');
  top.className = 'flex items-start gap-gutter-sm';
  const label = textInput('Weightlessness', 60);
  label.dataset.field = 'label';
  label.value = data.label || '';
  const value = textInput('Water-light', 60);
  value.dataset.field = 'value';
  value.value = data.value || '';
  const percent = document.createElement('input');
  percent.type = 'number';
  percent.min = '0';
  percent.max = '100';
  percent.step = '1';
  percent.value = data.percent ?? 80;
  percent.dataset.field = 'percent';
  percent.className = inputClass;
  top.append(fieldWrap('Metric', label), fieldWrap('Value', value), fieldWrap('Strength %', percent), remove);
  row.append(top);
}

function addLayeringRow(data = {}) {
  const container = document.getElementById('layering-rows');
  const { row, remove } = rowShell(container);
  const top = document.createElement('div');
  top.className = 'flex items-start gap-gutter-sm';
  const step = textInput('Step 01', 40);
  step.dataset.field = 'step';
  step.value = data.step || '';
  const title = textInput('Cleanse', 100);
  title.dataset.field = 'title';
  title.value = data.title || '';
  const icon = textInput('water_drop', 40);
  icon.dataset.field = 'icon';
  icon.value = data.icon || '';
  top.append(fieldWrap('Step label', step), fieldWrap('Title', title), fieldWrap('Icon name', icon), remove);
  const body = textArea('What happens in this step…', 2, 500);
  body.dataset.field = 'body';
  body.value = data.body || '';
  const check = checkWrap('This product');
  check.input.checked = Boolean(data.current);
  row.append(top, fieldWrap('Description', body), check.wrap);
}

document.getElementById('add-active-btn').addEventListener('click', () => addActiveRow());
document.getElementById('add-profile-btn').addEventListener('click', () => addProfileRow());
document.getElementById('add-routine-btn').addEventListener('click', () => addRoutineRow());
document.getElementById('add-feel-btn').addEventListener('click', () => addFeelRow());
document.getElementById('add-layering-btn').addEventListener('click', () => addLayeringRow());

function readRows(containerId, keys) {
  return [...document.getElementById(containerId).children].map((row) => {
    const entry = {};
    keys.forEach((key) => {
      const input = row.querySelector(`[data-field="${key}"]`);
      if (!input) return;
      if (input.type === 'checkbox') entry[key] = input.checked;
      else if (input.type === 'number') entry[key] = Number(input.value || 0);
      else entry[key] = input.value.trim();
    });
    return entry;
  });
}

/* ---------- Image picker ---------- */

function renderImagePicker() {
  if (!availableImages.length) {
    imagePickerEmpty.classList.remove('hidden');
    imagePicker.replaceChildren();
    return;
  }
  imagePickerEmpty.classList.add('hidden');
  const items = availableImages.map((image) => {
    const index = selectedImages.indexOf(image.path);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `relative flex flex-col gap-1 rounded border p-1 text-left transition-colors ${index === -1 ? 'border-outline-variant hover:border-outline' : 'border-primary ring-1 ring-primary'}`;
    button.setAttribute('aria-pressed', String(index !== -1));
    const thumb = document.createElement('img');
    thumb.src = image.path;
    thumb.alt = image.name;
    thumb.loading = 'lazy';
    thumb.className = 'w-full h-24 object-cover rounded-sm bg-warm-beige';
    const caption = document.createElement('span');
    caption.className = 'font-body text-[11px] text-on-surface-muted truncate';
    caption.textContent = image.name;
    button.append(thumb, caption);
    if (index !== -1) {
      const badge = document.createElement('span');
      badge.className = 'absolute top-2 right-2 min-w-6 h-6 px-1 rounded-full bg-primary text-on-primary font-body text-label-sm flex items-center justify-center';
      badge.textContent = index === 0 ? 'Main' : String(index + 1);
      button.append(badge);
    }
    button.addEventListener('click', () => {
      const position = selectedImages.indexOf(image.path);
      if (position === -1) selectedImages.push(image.path);
      else selectedImages.splice(position, 1);
      if (selectedTexture && !selectedImages.includes(selectedTexture)) selectedTexture = '';
      renderImagePicker();
      renderTextureOptions();
      renderPreview();
    });
    return button;
  });
  imagePicker.replaceChildren(...items);
}

function renderTextureOptions() {
  const options = [new Option('None — show the main photo only', '')];
  selectedImages.forEach((path) => options.push(new Option(path.split('/').pop(), path)));
  textureSelect.replaceChildren(...options);
  textureSelect.value = selectedImages.includes(selectedTexture) ? selectedTexture : '';
  if (!selectedImages.includes(selectedTexture)) selectedTexture = '';
}

textureSelect.addEventListener('change', () => {
  selectedTexture = textureSelect.value;
});

/* ---------- Values ---------- */

function setValues(p = {}) {
  fields.name.value = p.name || '';
  fields.price.value = p.price ?? '';
  fields.description.value = p.description || '';
  fields.category.value = p.category || '';
  fields.skinType.value = p.skinType || '';
  fields.keyIngredients.value = p.keyIngredients || '';
  fields.size.value = p.size || '';
  fields.stock.value = p.stock ?? 0;
  fields.featured.checked = Boolean(p.isFeatured);

  const editorial = p.editorial || {};
  editorialFields.titleAccent.value = editorial.titleAccent || '';
  editorialFields.tagline.value = editorial.tagline || '';
  editorialFields.stepBadge.value = editorial.stepBadge || '';
  editorialFields.authenticityNote.value = editorial.authenticityNote || '';
  editorialFields.deliveryNote.value = editorial.deliveryNote || '';
  editorialFields.compatibility.value = (editorial.compatibility || []).join(', ');
  editorialFields.routineTitle.value = editorial.routine?.title || '';
  editorialFields.formulaTitle.value = editorial.formula?.title || '';
  editorialFields.formulaBody.value = editorial.formula?.body || '';
  editorialFields.formulaBadges.value = (editorial.formula?.badges || []).join(', ');
  editorialFields.inci.value = editorial.inci || '';
  editorialFields.deliveryInfo.value = editorial.deliveryInfo || '';
  editorialFields.storageNote.value = editorial.storageNote || '';

  document.getElementById('actives-rows').replaceChildren();
  (editorial.actives || []).forEach((item) => addActiveRow(item));
  document.getElementById('profile-rows').replaceChildren();
  (editorial.profile || []).forEach((item) => addProfileRow(item));
  document.getElementById('routine-rows').replaceChildren();
  (editorial.routine?.steps || []).forEach((item) => addRoutineRow(item));
  document.getElementById('feel-rows').replaceChildren();
  (editorial.formula?.feel || []).forEach((item) => addFeelRow(item));
  document.getElementById('layering-rows').replaceChildren();
  (editorial.layering || []).forEach((item) => addLayeringRow(item));

  selectedImages = Array.isArray(p.images) && p.images.length ? [...p.images] : [];
  selectedTexture = editorial.textureImage || '';
  renderImagePicker();
  renderTextureOptions();
}

function splitList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function collectEditorial() {
  const actives = readRows('actives-rows', ['name', 'role', 'description']).filter((item) => item.name);
  const profile = readRows('profile-rows', ['label', 'value']).filter((item) => item.label && item.value);
  const routineSteps = readRows('routine-rows', ['title', 'current']).filter((item) => item.title);
  const feel = readRows('feel-rows', ['label', 'value', 'percent']).filter((item) => item.label);
  const layering = readRows('layering-rows', ['step', 'title', 'body', 'icon', 'current']).filter((item) => item.title);

  return {
    titleAccent: editorialFields.titleAccent.value.trim(),
    tagline: editorialFields.tagline.value.trim(),
    stepBadge: editorialFields.stepBadge.value.trim(),
    authenticityNote: editorialFields.authenticityNote.value.trim(),
    deliveryNote: editorialFields.deliveryNote.value.trim(),
    textureImage: selectedTexture || null,
    actives,
    profile,
    compatibility: splitList(editorialFields.compatibility.value),
    routine: { title: editorialFields.routineTitle.value.trim(), steps: routineSteps },
    formula: {
      title: editorialFields.formulaTitle.value.trim(),
      body: editorialFields.formulaBody.value.trim(),
      badges: splitList(editorialFields.formulaBadges.value),
      feel,
    },
    layering,
    inci: editorialFields.inci.value.trim(),
    deliveryInfo: editorialFields.deliveryInfo.value.trim(),
    storageNote: editorialFields.storageNote.value.trim(),
  };
}

function renderPreview() {
  document.getElementById('preview-name').textContent = fields.name.value || 'Product Name';
  document.getElementById('preview-category').textContent = fields.category.value || 'Category';
  document.getElementById('preview-description').textContent = fields.description.value || 'Product description';
  document.getElementById('preview-price').textContent = `EGP ${Number(fields.price.value || 0).toLocaleString('en-EG')}`;
  const previewImg = document.getElementById('preview-image');
  const main = selectedImages[0];
  if (main) {
    previewImg.src = main;
    previewImg.classList.remove('hidden');
  } else {
    previewImg.classList.add('hidden');
  }
}

for (const field of Object.values(fields)) {
  field.addEventListener('input', renderPreview);
  field.addEventListener('change', renderPreview);
}

async function initialize() {
  try {
    const images = await getAdminImages();
    availableImages = images.items || [];
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) return location.replace('/pages/admin/login.html');
    availableImages = [];
  }
  if (!queryId) {
    setValues();
    renderPreview();
    return;
  }
  try {
    product = await getAdminProduct(queryId);
    setValues(product);
    document.getElementById('page-title').textContent = 'Edit Product';
    document.getElementById('page-subtitle').textContent = `Update details for ${product.name}.`;
    document.getElementById('submit-btn-label').textContent = 'Save Changes';
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) return location.replace('/pages/admin/login.html');
    feedbackMessage(error.message || 'Could not load this product.');
  }
  renderPreview();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  imageError.classList.add('hidden');

  const categoryName = fields.category.value.trim();
  const payload = {
    name: fields.name.value.trim(),
    price: Number(fields.price.value),
    description: fields.description.value.trim(),
    categoryName,
    categorySlug: slugify(categoryName),
    skinType: fields.skinType.value.trim(),
    keyIngredients: fields.keyIngredients.value.trim(),
    size: fields.size.value.trim(),
    stock: Number(fields.stock.value),
    isFeatured: fields.featured.checked,
    images: [...selectedImages],
    editorial: collectEditorial(),
  };

  if (!payload.name || !payload.description || !categoryName || !payload.skinType || !payload.keyIngredients || !payload.size || !payload.price || !Number.isInteger(payload.stock) || payload.stock < 0) {
    feedbackMessage('Complete all product fields with valid values.');
    return;
  }
  if (!payload.images.length) {
    imageError.classList.remove('hidden');
    feedbackMessage('Choose at least one product photo.');
    return;
  }

  busy = true;
  const button = document.getElementById('submit-product-btn');
  button.disabled = true;
  try {
    product = product ? await updateAdminProduct(product.slug, payload) : await createAdminProduct(payload);
    history.replaceState({}, '', `?id=${encodeURIComponent(product.slug)}`);
    document.getElementById('page-title').textContent = 'Edit Product';
    document.getElementById('submit-btn-label').textContent = 'Save Changes';
    feedbackMessage(`${product.name} saved to the Skinora catalog.`);
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) return location.replace('/pages/admin/login.html');
    feedbackMessage(error.message || 'Could not save this product.');
  } finally {
    busy = false;
    button.disabled = false;
  }
});

document.getElementById('toggle-preview-btn')?.addEventListener('click', (event) => {
  const panel = document.getElementById('product-preview-panel');
  const opening = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !opening);
  event.currentTarget.setAttribute('aria-expanded', String(opening));
  renderPreview();
});

initialize();
