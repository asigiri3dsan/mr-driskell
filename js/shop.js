const productsSection = document.querySelector('#products');
const searchForm = document.querySelector('.search');
const searchField = searchForm.elements.q;
const productsStatus = productsSection.querySelector('.products__status');
const moreButton = productsSection.querySelector('.products__more button');
const moreMessage = productsSection.querySelector('.products__more-status');
const smallCatalog = matchMedia('(max-width: 620px)');
const touchScreen = matchMedia('(hover: none)').matches;
const cartDialog = document.querySelector('#cart-dialog');
const favoritesDialog = document.querySelector('#favorites-dialog');
const cartList = cartDialog.querySelector('.shop-dialog__items');
const favoritesList = favoritesDialog.querySelector('.shop-dialog__items');
const cartTotal = cartDialog.querySelector('.shop-dialog__total');
const cartButton = document.querySelector('.header__cart-button');
const itemTemplate = document.querySelector('#shop-item-template');
const storageKey = 'mr-driskell-shop-v1';
const maxQuantity = 99;
const cart = {};
let favorites = [];

// Карточки в HTML уже содержат название, цену и раздел товара.
const products = Array.from(productsSection.querySelectorAll('[data-product]'), (card) => ({
  card,
  id: card.dataset.product,
  category: document.getElementById(card.dataset.category),
  collections: card.dataset.collections.split(' '),
  name: card.querySelector('.card__title').textContent.trim(),
  price: Number(card.querySelector('.card__price').textContent.replace(/\D/g, '')),
  image: card.querySelector('.card__image').getAttribute('src'),
  buy: card.querySelector('.card__buy'),
  heart: card.querySelector('.card__favorite'),
}));

const initialFavorites = products
  .filter((product) => product.heart.classList.contains('card__favorite--active'))
  .map((product) => product.id);

function loadShop() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    // Без доступа к хранилищу магазин работает в открытой вкладке.
  }
  const savedCart = saved.cart || {};
  favorites = Array.isArray(saved.favorites) ? saved.favorites : initialFavorites.slice();
  for (const product of products) {
    const quantity = savedCart[product.id];
    cart[product.id] = Number.isInteger(quantity) ? Math.min(Math.max(quantity, 0), maxQuantity) : 0;
  }
}

function saveShop() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ cart, favorites }));
  } catch {
    // Изменения всё равно появятся на странице.
  }
  updateShop();
}

function rubles(amount) {
  return amount.toLocaleString('ru-RU') + ' ₽';
}

function changeQuantity(product, quantity) {
  cart[product.id] = Math.min(Math.max(quantity, 0), maxQuantity);
  saveShop();
}

function toggleFavorite(product) {
  if (favorites.includes(product.id)) {
    favorites = favorites.filter((id) => id !== product.id);
  } else {
    favorites.push(product.id);
  }
  saveShop();
}

// Строка создаётся по шаблону один раз. Потом меняются только её данные.
function addShopRow(product, list, inCart) {
  const row = itemTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector('img').src = product.image;
  row.querySelector('.shop-item__name').textContent = product.name;

  if (inCart) {
    row.querySelector('[data-cart-actions]').hidden = false;
    row.querySelector('[data-favorites-actions]').remove();
    for (const button of row.querySelectorAll('[data-step]')) {
      button.onclick = () => changeQuantity(product, cart[product.id] + Number(button.dataset.step));
    }
    row.querySelector('[data-remove]').onclick = () => changeQuantity(product, 0);
  } else {
    row.querySelector('[data-favorites-actions]').hidden = false;
    row.querySelector('[data-cart-actions]').remove();
    row.querySelector('.shop-item__price').textContent = rubles(product.price);
    row.querySelector('[data-add]').onclick = () => changeQuantity(product, cart[product.id] + 1);
    row.querySelector('[data-unfavorite]').onclick = () => toggleFavorite(product);
  }

  row.hidden = true;
  list.append(row);
  return row;
}

function updateShop() {
  let count = 0;
  let amount = 0;
  let hasFavorites = false;
  const focusedRow = document.activeElement.closest('.shop-item');

  for (const product of products) {
    const quantity = cart[product.id];
    const favorite = favorites.includes(product.id);
    const limitReached = quantity === maxQuantity;
    count += quantity;
    amount += product.price * quantity;
    if (favorite) hasFavorites = true;

    product.buy.textContent = quantity ? 'В корзине: ' + quantity : 'Добавить в корзину';
    product.buy.disabled = limitReached;
    product.heart.classList.toggle('card__favorite--active', favorite);
    product.heart.title = favorite ? 'Убрать из избранного' : 'Добавить в избранное';
    product.heart.querySelector('span').textContent = product.heart.title;

    product.cartRow.hidden = quantity === 0;
    product.cartRow.querySelector('[data-item-count]').textContent = quantity;
    product.cartRow.querySelector('[data-step="1"]').disabled = limitReached;
    product.cartRow.querySelector('.shop-item__price').textContent = rubles(product.price * quantity);

    product.favoriteRow.hidden = !favorite;
    const add = product.favoriteRow.querySelector('[data-add]');
    add.textContent = quantity ? 'В корзине: ' + quantity : 'В корзину';
    add.disabled = limitReached;
  }

  cartButton.querySelector('.header__count').textContent = count;
  cartButton.querySelector('.header__cart-price').textContent = rubles(amount);
  cartButton.title = 'Корзина: ' + count + ', ' + rubles(amount);
  cartTotal.querySelector('strong').textContent = rubles(amount);
  cartTotal.hidden = count === 0;
  cartList.hidden = count === 0;
  favoritesList.hidden = !hasFavorites;
  cartDialog.querySelector('.shop-dialog__empty').hidden = count > 0;
  favoritesDialog.querySelector('.shop-dialog__empty').hidden = hasFavorites;
  if (focusedRow && focusedRow.hidden) focusedRow.closest('dialog').querySelector('.shop-dialog__close button').focus();
}

// Подборки, категории и поиск используют один список найденных карточек.
let matches = products;
let visibleCount = smallCatalog.matches ? 4 : 8;

function showCards() {
  const visible = matches.slice(0, visibleCount);
  for (const product of products) product.card.hidden = !visible.includes(product);
  moreButton.parentElement.hidden = matches !== products && matches.length <= visibleCount;
}

function showSelection(items, message = '') {
  matches = items;
  visibleCount = smallCatalog.matches ? 4 : 8;
  productsStatus.textContent = message;
  productsStatus.hidden = message === '';
  moreButton.disabled = false;
  moreMessage.hidden = true;
  showCards();
}

function searchProducts() {
  const query = searchField.value.trim();
  if (!query) {
    showSelection(products);
    return;
  }
  const words = query.toLowerCase().split(/\s+/);
  const items = products.filter((product) => {
    const text = (product.name + ' ' + product.category.innerText).toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const result = items.length ? 'найдено: ' + items.length : 'ничего не найдено';
  showSelection(items, 'По запросу «' + query + '» ' + result + '.');
}

for (const tab of productsSection.querySelectorAll('[data-collection]')) {
  tab.onclick = () => {
    searchField.value = '';
    const collection = tab.dataset.collection;
    const items = collection === 'new' ? products : products.filter((product) => product.collections.includes(collection));
    showSelection(items, items.length ? '' : 'Сейчас акционных товаров нет.');
  };
}

// Меню в шапке использует те же категории, что и каталог на странице.
const categories = document.querySelector('.header__categories');
const catalogButton = categories.querySelector('button');
const dropdown = categories.querySelector('nav');
let pinned = false;

function closeCatalog() {
  pinned = false;
  categories.classList.remove('header__categories--open');
}

categories.onpointerenter = (event) => {
  if (event.pointerType === 'mouse') categories.classList.add('header__categories--open');
};
categories.onpointerleave = () => {
  if (!pinned && !dropdown.contains(document.activeElement)) closeCatalog();
};
catalogButton.onclick = () => {
  pinned = !pinned;
  categories.classList.toggle('header__categories--open', pinned);
};
dropdown.onclick = closeCatalog;
document.addEventListener('click', (event) => {
  if (!categories.contains(event.target)) closeCatalog();
});
categories.onfocusout = (event) => {
  if (!categories.contains(event.relatedTarget)) closeCatalog();
};
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && categories.classList.contains('header__categories--open')) {
    closeCatalog();
    catalogButton.focus();
  }
});

for (const link of document.querySelectorAll('#catalog a.category')) {
  const item = document.createElement('a');
  item.textContent = link.querySelector('h3').innerText.replace(/\s+/g, ' ');
  item.href = link.getAttribute('href');
  dropdown.append(item);
  item.onclick = link.onclick = () => {
    searchField.value = '';
    const items = products.filter((product) => product.category === link);
    const name = item.textContent;
    showSelection(items, items.length ? name + ' · Товаров: ' + items.length : 'В категории «' + name + '» пока нет товаров.');
  };
}

searchField.oninput = searchProducts;
searchForm.onsubmit = (event) => {
  event.preventDefault();
  searchProducts();
  productsSection.scrollIntoView();
};

moreButton.onclick = () => {
  visibleCount += 4;
  showCards();
  moreButton.disabled = visibleCount >= matches.length;
  moreMessage.hidden = !moreButton.disabled;
};
smallCatalog.addEventListener('change', () => {
  if (!smallCatalog.matches) visibleCount = Math.max(visibleCount, 8);
  showCards();
});

for (const product of products) {
  // На широком сенсорном экране касание карточки открывает кнопку покупки через :focus-within.
  if (touchScreen) product.card.tabIndex = -1;
  product.cartRow = addShopRow(product, cartList, true);
  product.favoriteRow = addShopRow(product, favoritesList, false);
  product.buy.onclick = () => changeQuantity(product, cart[product.id] + 1);
  product.heart.onclick = () => toggleFavorite(product);
}

window.addEventListener('storage', (event) => {
  if (event.key === storageKey) {
    loadShop();
    updateShop();
  }
});

loadShop();
updateShop();
showCards();
