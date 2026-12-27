const noCarouselMotion = matchMedia('(prefers-reduced-motion: reduce)');

function wrapIndex(index, count) {
  return (index + count) % count;
}

function showCarouselItems(track, items, animate) {
  track.replaceChildren(...items);
  if (animate && !noCarouselMotion.matches) track.animate([{ opacity: 0.6 }, { opacity: 1 }], 200);
}

function bindCarousel(section, name, track, move) {
  section.querySelector('.' + name + '__arrow--prev').onclick = () => move(-1);
  section.querySelector('.' + name + '__arrow--next').onclick = () => move(1);

  let start;
  track.onpointerdown = (event) => {
    if (event.pointerType === 'touch' && event.isPrimary) start = event;
  };
  track.onpointerup = (event) => {
    if (!start || event.pointerId !== start.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  };
  track.onpointercancel = () => { start = null; };
}

const reviewsSection = document.querySelector('.reviews');
const reviewsTrack = reviewsSection.querySelector('.reviews__track');
const reviews = [...reviewsTrack.querySelectorAll('.review-card--active')];
const reviewDots = [...reviewsSection.querySelectorAll('.reviews__pagination button')];
let firstReview = 0;

// По бокам видны уменьшенные копии соседних отзывов.
function showReviews(index, animate = true) {
  firstReview = wrapIndex(index, reviews.length);
  const items = ['review-card--ghost', 'review-card--active', 'review-card--active review-card--secondary', 'review-card--ghost'];
  const cards = items.map((classes, position) => {
    const card = reviews[wrapIndex(firstReview + position - 1, reviews.length)].cloneNode(true);
    card.className = 'review-card ' + classes;
    return card;
  });
  showCarouselItems(reviewsTrack, cards, animate);
  reviewDots.forEach((dot, i) => dot.classList.toggle('square-dot--active', i === firstReview));
}

bindCarousel(reviewsSection, 'reviews', reviewsTrack, (step) => showReviews(firstReview + step));
reviewDots.forEach((dot, index) => { dot.onclick = () => showReviews(index); });
showReviews(0, false);

const brandsSection = document.querySelector('.brands');
const brandsTrack = brandsSection.querySelector('.brands__list');
const brandTiles = [...brandsTrack.children];
const brandColumns = brandTiles.length / 2;
const smallBrands = matchMedia('(max-width: 700px)');
const brandsDialogList = document.querySelector('.shop-dialog__brands');
let firstBrand = 0;

for (const tile of brandTiles) {
  const item = document.createElement('li');
  const logo = tile.querySelector('img');
  item.append(logo.cloneNode(true), logo.alt);
  brandsDialogList.append(item);
}

function showBrands(index, animate = true) {
  firstBrand = wrapIndex(index, brandColumns);
  const columns = smallBrands.matches ? 2 : brandColumns;
  const items = [];
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < columns; column++) {
      items.push(brandTiles[row * brandColumns + wrapIndex(firstBrand + column, brandColumns)]);
    }
  }
  showCarouselItems(brandsTrack, items, animate);
}

bindCarousel(brandsSection, 'brands', brandsTrack, (step) => showBrands(firstBrand + step));
smallBrands.addEventListener('change', () => showBrands(firstBrand, false));
showBrands(0, false);
