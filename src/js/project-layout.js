function circleCardPositions(cards, area) {
  const centerX = area.width / 2;
  const centerY = area.height / 2;
  const margin = Math.min(16, area.width / 20, area.height / 20);
  const directions = cards.map((_, index) => {
    const angle = -3 * Math.PI / 4 + index * 2 * Math.PI / cards.length;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });

  function layoutAtScale(scale) {
    let radius = Infinity;
    const boxes = cards.map((card, index) => {
      const { x, y } = directions[index];
      const width = card.width * scale;
      const height = card.height * scale;
      const spaceX = centerX - margin - width / 2;
      const spaceY = centerY - margin - height / 2;
      if (spaceX < 0 || spaceY < 0) radius = -1;
      if (Math.abs(x) > .0001) radius = Math.min(radius, spaceX / Math.abs(x));
      if (Math.abs(y) > .0001) radius = Math.min(radius, spaceY / Math.abs(y));
      return { slug: card.slug, width, height, direction: { x, y } };
    });
    if (radius < 0) return null;

    const positions = boxes.map(({ slug, width, height, direction }) => ({
      slug, width, height, scale,
      x: centerX + direction.x * radius - width / 2,
      y: centerY + direction.y * radius - height / 2,
    }));
    for (const [index, a] of positions.entries()) {
      for (const b of positions.slice(index + 1)) {
        const overlapX = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
        const overlapY = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        if (overlapX * overlapY > .15 * Math.min(a.width * a.height, b.width * b.height)) return null;
      }
    }
    return positions;
  }

  let best = layoutAtScale(1);
  if (!best) {
    let low = 0;
    let high = 1;
    best = layoutAtScale(low);
    for (let step = 0; step < 16; step++) {
      const scale = (low + high) / 2;
      const positions = layoutAtScale(scale);
      if (positions) {
        low = scale;
        best = positions;
      } else {
        high = scale;
      }
    }
  }
  return new Map(best.map(({ slug, x, y, scale }) => [slug, { x, y, scale }]));
}

function spreadCardPositions(cards, area) {
  const gap = Math.min(20, area.width / (cards.length * 3), area.height / (cards.length * 3));
  let best;

  for (let columns = 1; columns <= cards.length; columns++) {
    const rows = [];
    for (let index = 0; index < cards.length; index += columns) {
      const row = cards.slice(index, index + columns);
      rows.push({
        cards: row,
        width: row.reduce((total, card) => total + card.width, 0),
        height: Math.max(...row.map((card) => card.height)),
      });
    }

    const height = rows.reduce((total, row) => total + row.height, 0);
    const scale = Math.min(
      1,
      (area.height - gap * (rows.length + 1)) / height,
      ...rows.map((row) => (area.width - gap * (row.cards.length + 1)) / row.width),
    );
    if (!best || scale > best.scale) best = { rows, height, scale };
  }

  const { rows, height, scale } = best;
  const verticalGap = (area.height - height * scale) / (rows.length + 1);
  let y = verticalGap;
  const positions = new Map();
  for (const row of rows) {
    const horizontalGap = (area.width - row.width * scale) / (row.cards.length + 1);
    let x = horizontalGap;
    for (const card of row.cards) {
      positions.set(card.slug, { x, y: y + (row.height - card.height) * scale / 2, scale });
      x += card.width * scale + horizontalGap;
    }
    y += row.height * scale + verticalGap;
  }
  return positions;
}

{
  let menu;
  let previousFocus;

  function closeMenu(restoreFocus = false) {
    if (!menu) return;
    menu.hidden = true;
    menu = null;
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }

  function showMenu(board, x, y) {
    closeMenu();
    previousFocus = document.activeElement;
    menu = board.querySelector('.project-layout-menu');
    menu.hidden = false;
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(0, Math.min(x, document.documentElement.clientWidth - width))}px`;
    menu.style.top = `${Math.max(0, Math.min(y, document.documentElement.clientHeight - height))}px`;
    menu.querySelector('button').focus({ preventScroll: true });
  }

  document.addEventListener('contextmenu', (event) => {
    const board = event.target.closest('.dashboard');
    if (!board || event.target.closest('.project-url')) return;
    event.preventDefault();
    showMenu(board, event.clientX, event.clientY);
  });

  document.addEventListener('pointerdown', (event) => {
    if (menu && !menu.contains(event.target)) closeMenu();
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-project-layout]');
    if (!button || !menu?.contains(button)) return;
    const layout = button.dataset.projectLayout;
    closeMenu(true);
    document.dispatchEvent(new CustomEvent('portfolio:layout', { detail: layout }));
  });

  document.addEventListener('keydown', (event) => {
    const board = event.target.closest('.dashboard');
    if (board && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
      event.preventDefault();
      const bounds = event.target.getBoundingClientRect();
      showMenu(board, bounds.left + 12, bounds.top + 12);
      return;
    }
    if (!menu) return;

    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      closeMenu(true);
      return;
    }

    const items = [...menu.querySelectorAll('button')];
    const current = items.indexOf(document.activeElement);
    const next = {
      ArrowDown: (current + 1) % items.length,
      ArrowUp: (current + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next].focus({ preventScroll: true });
  });

  document.addEventListener('portfolio:languagechange', () => closeMenu());
  window.addEventListener('resize', () => closeMenu(true));
}
