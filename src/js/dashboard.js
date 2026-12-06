if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.addEventListener('pointermove', (event) => {
    if (drag?.active) return;
    const card = event.target.closest('.project-grid .project-card');
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--glow-x', `${event.clientX - bounds.left}px`);
    card.style.setProperty('--glow-y', `${event.clientY - bounds.top}px`);
    card.classList.add('is-highlighted');
  });
  document.addEventListener('pointerout', (event) => {
    const card = event.target.closest('.project-grid .project-card');
    if (card && !card.contains(event.relatedTarget)) card.classList.remove('is-highlighted');
  });
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let opening = false;

document.addEventListener('click', async (event) => {
  const link = event.target.closest('.project-grid .project-detail-link');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const card = link.closest('.project-card');
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed && selection.containsNode(card, true)) {
    event.preventDefault();
    return;
  }
  if (reducedMotion.matches || typeof card.animate !== 'function') return;

  event.preventDefault();
  if (opening) return;
  opening = true;

  const bounds = card.getBoundingClientRect();
  const book = document.createElement('div');
  book.className = 'project-book';
  book.inert = true;
  book.setAttribute('aria-hidden', 'true');
  Object.assign(book.style, {
    left: `${bounds.left}px`, top: `${bounds.top}px`,
    width: `${bounds.width}px`, height: `${bounds.height}px`,
  });

  const page = document.createElement('div');
  page.className = 'project-book-page';
  page.textContent = card.querySelector('h3').textContent;
  const cover = card.cloneNode(true);
  cover.classList.remove('is-highlighted', 'is-placed');
  cover.style.removeProperty('translate');
  cover.style.removeProperty('--placement-layer');
  cover.classList.add('project-book-cover');
  book.append(page, cover);
  document.body.append(book);

  try {
    await cover.animate([
      { transform: 'rotateY(0)' },
      { transform: 'rotateY(-155deg)' },
    ], { duration: 360, easing: 'cubic-bezier(.25,.65,.25,1)', fill: 'forwards' }).finished;
  } finally {
    book.remove();
    opening = false;
    location.assign(link.href);
  }
});

const cardSelector = '.project-grid > .project-card';
const orderKey = 'portfolio-project-order';
const placementKey = 'portfolio-project-positions';
const placements = new Map();
let drag;
let suppressClick = false;

try {
  const saved = JSON.parse(localStorage.getItem(placementKey));
  if (Array.isArray(saved)) {
    for (const [slug, position] of saved) {
      if (typeof slug === 'string' && Number.isFinite(position?.x) && Number.isFinite(position?.y)) {
        placements.set(slug, position);
      }
    }
  }
} catch {
  // Start with the grid layout if browser storage is unavailable or invalid.
}

function savePlacements() {
  try {
    localStorage.setItem(placementKey, JSON.stringify([...placements]));
  } catch {
    // Keep placements for this visit when browser storage is unavailable.
  }
}

function clampHorizontal(left, width) {
  return Math.max(0, Math.min(left, document.documentElement.clientWidth - width));
}

function applyPlacements(grid) {
  const gridBounds = grid.getBoundingClientRect();
  const cards = new Map([...grid.children].map((card) => [card.dataset.project, card]));
  grid.style.setProperty('--card-layer-count', cards.size + 1);
  for (const card of cards.values()) {
    card.classList.remove('is-placed');
    card.style.removeProperty('translate');
    card.style.removeProperty('--placement-layer');
  }

  let layer = 0;
  for (const [slug, { x, y }] of placements) {
    const card = cards.get(slug);
    if (!card) continue;
    const bounds = card.getBoundingClientRect();
    const left = clampHorizontal(gridBounds.left + x, bounds.width);
    card.style.translate = `${left - bounds.left}px ${gridBounds.top + y - bounds.top}px`;
    card.style.setProperty('--placement-layer', ++layer);
    card.classList.add('is-placed');
  }
}

function endDrag(commit = false) {
  if (!drag) return;
  const { card, pointerId, active, originalTranslate } = drag;
  drag = null;

  if (!active) return;
  const grid = card.parentElement;
  card.classList.remove('is-dragging');
  if (card.hasPointerCapture(pointerId)) card.releasePointerCapture(pointerId);
  if (!commit) {
    card.style.translate = originalTranslate;
    return;
  }

  const bounds = card.getBoundingClientRect();
  const gridBounds = grid.getBoundingClientRect();
  placements.delete(card.dataset.project);
  placements.set(card.dataset.project, { x: bounds.left - gridBounds.left, y: bounds.top - gridBounds.top });
  applyPlacements(grid);
  savePlacements();
}

function saveOrder(grid) {
  try {
    localStorage.setItem(orderKey, JSON.stringify([...grid.children].map((card) => card.dataset.project)));
  } catch {
    // Reordering still works when browser storage is unavailable.
  }
}

function restoreOrder() {
  endDrag();
  const grid = document.querySelector('.project-grid');
  try {
    const order = JSON.parse(localStorage.getItem(orderKey));
    if (Array.isArray(order)) {
      const cards = new Map([...grid.children].map((card) => [card.dataset.project, card]));
      grid.prepend(...order.map((slug) => cards.get(slug)).filter(Boolean));
    }
  } catch {
    // Keep the catalog order if browser storage is unavailable or invalid.
  }
  applyPlacements(grid);
}

document.addEventListener('dragstart', (event) => {
  if (event.target.closest(cardSelector)) event.preventDefault();
});

document.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || drag) return;
  suppressClick = false;
  const card = event.target.closest(cardSelector);
  if (!card || opening || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  drag = { card, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
});

document.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const { card, startX, startY } = drag;
  const gridBounds = card.parentElement.getBoundingClientRect();
  if (!drag.active) {
    if (Math.hypot(event.clientX - startX, event.clientY - startY) < 6) return;
    const bounds = card.getBoundingClientRect();
    drag.originalTranslate = card.style.translate;
    card.style.removeProperty('translate');
    const slot = card.getBoundingClientRect();
    drag.originX = slot.left - gridBounds.left;
    drag.originY = slot.top - gridBounds.top;
    drag.offsetX = startX - bounds.left;
    drag.offsetY = startY - bounds.top;
    drag.width = bounds.width;
    drag.height = bounds.height;
    drag.active = true;
    card.classList.remove('is-highlighted');
    card.classList.add('is-dragging');
    card.setPointerCapture(event.pointerId);
    window.getSelection()?.removeAllRanges();
    suppressClick = true;
  }

  event.preventDefault();
  const left = clampHorizontal(event.clientX - drag.offsetX, drag.width);
  const maxTop = Math.max(0, document.documentElement.clientHeight - drag.height);
  const top = Math.max(0, Math.min(event.clientY - drag.offsetY, maxTop));
  card.style.translate = `${left - gridBounds.left - drag.originX}px ${top - gridBounds.top - drag.originY}px`;
});

document.addEventListener('pointerup', (event) => {
  if (drag?.pointerId === event.pointerId) endDrag(true);
});

document.addEventListener('pointercancel', (event) => {
  if (drag?.pointerId === event.pointerId) endDrag();
});

window.addEventListener('blur', () => endDrag());
window.addEventListener('resize', () => {
  endDrag();
  applyPlacements(document.querySelector('.project-grid'));
});

document.addEventListener('click', (event) => {
  if (!suppressClick || !event.detail) return;
  suppressClick = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, { capture: true });

document.addEventListener('portfolio:languagechange', restoreOrder);
window.addEventListener('pageshow', restoreOrder);

document.addEventListener('keydown', (event) => {
  if (drag) {
    if (event.key === 'Escape') endDrag();
    return;
  }

  const link = event.target.closest('.project-detail-link');
  if (!link || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();

  const card = link.closest(cardSelector);
  const movingUp = event.key === 'ArrowUp';
  const neighbor = movingUp ? card.previousElementSibling : card.nextElementSibling;
  if (!neighbor) return;
  if (movingUp) neighbor.before(card);
  else neighbor.after(card);
  placements.delete(card.dataset.project);
  applyPlacements(card.parentElement);
  savePlacements();
  saveOrder(card.parentElement);
  link.focus({ preventScroll: true });
});

restoreOrder();
document.fonts.ready.then(() => {
  if (!drag) applyPlacements(document.querySelector('.project-grid'));
});
