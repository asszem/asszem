function circleCardPositions(cards, area) {
  const centerX = area.width / 2;
  const centerY = area.height / 2;
  const margin = Math.min(16, area.width / 20, area.height / 20);
  let radius = Infinity;
  const positions = cards.map(({ slug, width, height, scale }, index) => {
    const angle = -3 * Math.PI / 4 + index * 2 * Math.PI / cards.length;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const halfWidth = width * scale / 2;
    const halfHeight = height * scale / 2;
    if (Math.abs(dx) > .0001) radius = Math.min(radius, (centerX - halfWidth - margin) / Math.abs(dx));
    if (Math.abs(dy) > .0001) radius = Math.min(radius, (centerY - halfHeight - margin) / Math.abs(dy));
    return { slug, dx, dy, halfWidth, halfHeight, scale };
  });
  radius = Math.max(0, radius);
  return new Map(positions.map(({ slug, dx, dy, halfWidth, halfHeight, scale }) => [
    slug, { x: centerX + dx * radius - halfWidth, y: centerY + dy * radius - halfHeight, scale },
  ]));
}

function animateCardLayout(cards, origins) {
  const startTime = document.timeline.currentTime;
  return cards.map((card) => {
    const before = origins.get(card);
    const after = card.getBoundingClientRect();
    const scale = Number(card.style.scale) || 1;
    const dx = (before.left - after.left) / scale;
    const dy = (before.top - after.top) / scale;
    const animation = card.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${before.width / after.width}, ${before.height / after.height})` },
      { transform: 'none' },
    ], { duration: 600, easing: 'cubic-bezier(.25,.65,.25,1)', fill: 'both' });
    if (startTime !== null) animation.startTime = startTime;
    return animation;
  });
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
    const spacing = Math.min(
      (area.height - height * scale) / (rows.length + 1),
      ...rows.map((row) => (area.width - row.width * scale) / (row.cards.length + 1)),
    );
    if (!best || scale > best.scale || (scale === best.scale && spacing > best.spacing)) {
      best = { rows, height, scale, spacing };
    }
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
