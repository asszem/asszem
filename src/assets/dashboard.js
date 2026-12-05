if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.addEventListener('pointermove', (event) => {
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
  cover.classList.remove('is-highlighted');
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
