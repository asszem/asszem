function circleCardPositions(cards, area) {
  const turn = 2 * Math.PI;
  const firstMin = -Math.PI + .1;
  const firstMax = -Math.PI / 2 - .1;
  const step = turn / cards.length;
  const boxes = cards.map(({ slug, width, height, featured }) => ({
    slug, halfWidth: width / 2, halfHeight: height / 2, featured,
  })).sort((a, b) => Number(b.featured) - Number(a.featured));
  const featuredCount = Math.max(1, boxes.filter((box) => box.featured).length);
  const margin = Math.min(8, area.width / 20, area.height / 20);
  const gap = Math.min(6, margin);
  const aspect = area.width / area.height;
  const minStep = Math.min(step / 4, (firstMax - firstMin) / (featuredCount + 1));
  const maxScale = Math.min(1, ...boxes.flatMap(({ halfWidth, halfHeight }) => [
    (area.width - 2 * margin) / (2 * halfWidth),
    (area.height - 2 * margin) / (2 * halfHeight),
  ]));

  function evaluate(angles, order = boxes, scale, ratio) {
    const offsets = angles.map((angle) => ({ x: Math.cos(angle) * ratio, y: Math.sin(angle) }));
    let radius = order.length === 1 ? 0 : Infinity;
    for (const [index, a] of order.entries()) {
      for (let other = index + 1; other < order.length; other++) {
        const b = order[other];
        const dx = Math.abs(offsets[index].x - offsets[other].x);
        const dy = Math.abs(offsets[index].y - offsets[other].y);
        // Opposite edges of each pair must fit within the available width and height.
        if (dx > .0001) radius = Math.min(radius, (area.width - 2 * margin - (a.halfWidth + b.halfWidth) * scale) / dx);
        if (dy > .0001) radius = Math.min(radius, (area.height - 2 * margin - (a.halfHeight + b.halfHeight) * scale) / dy);
      }
    }
    radius = Math.max(0, radius);

    let clearance = Infinity;
    let totalClearance = 0;
    for (const [index, a] of order.entries()) {
      for (let other = index + 1; other < order.length; other++) {
        const b = order[other];
        const dx = Math.abs(offsets[index].x - offsets[other].x) * radius - (a.halfWidth + b.halfWidth) * scale;
        const dy = Math.abs(offsets[index].y - offsets[other].y) * radius - (a.halfHeight + b.halfHeight) * scale;
        const separation = Math.max(dx, dy);
        clearance = Math.min(clearance, separation);
        totalClearance += separation;
      }
    }
    return { angles, order, offsets, radius, scale, ratio, clearance, totalClearance };
  }

  function isBetter(candidate, current) {
    return !current || candidate.clearance > current.clearance + .01 ||
      (Math.abs(candidate.clearance - current.clearance) <= .01 && candidate.totalClearance > current.totalClearance);
  }

  function refine(candidate) {
    // Give wider or taller neighbors more space while keeping clockwise order.
    for (let adjustment = step / 4; adjustment >= .015; adjustment /= 2) {
      for (const [index] of cards.entries()) {
        const { angles } = candidate;
        const previous = angles[index - 1] ?? angles.at(-1) - turn;
        const next = angles[index + 1] ?? angles[0] + turn;
        const min = Math.max(previous + minStep, index < featuredCount ? firstMin : -Infinity);
        const max = Math.min(next - minStep, index < featuredCount ? firstMax : Infinity);
        for (const delta of [-adjustment, adjustment]) {
          const angle = angles[index] + delta;
          if (angle < min || angle > max) continue;
          const trial = angles.slice();
          trial[index] = angle;
          const result = evaluate(trial, candidate.order, candidate.scale, candidate.ratio);
          if (isBetter(result, candidate)) candidate = result;
        }
      }
    }
    return candidate;
  }

  function findRing(scale, previous) {
    let best = previous && refine(evaluate(previous.angles, previous.order, scale, previous.ratio));
    const lastStart = firstMax - (featuredCount - 1) * minStep;
    for (const ratio of [aspect * .85, aspect, aspect * 1.2]) {
      for (let phase = 0; phase <= 12; phase++) {
        const start = firstMin + (lastStart - firstMin) * phase / 12;
        const featuredStep = (firstMax - start) / Math.max(1, featuredCount - 1);
        const remainingStep = (turn - featuredStep * (featuredCount - 1)) / (boxes.length - featuredCount + 1);
        const angles = boxes.map((_, index) => index < featuredCount
          ? start + index * featuredStep
          : start + (featuredCount - 1) * featuredStep + (index - featuredCount + 1) * remainingStep);
        const candidate = refine(evaluate(angles, boxes, scale, ratio));
        if (isBetter(candidate, best)) best = candidate;
      }
    }

    // Try alternate neighbors for large cards while keeping featured cards first.
    for (let pass = 0; pass < 3; pass++) {
      const baseline = best;
      for (let index = featuredCount; index < boxes.length; index++) {
        for (let other = index + 1; other < boxes.length; other++) {
          const order = baseline.order.slice();
          [order[index], order[other]] = [order[other], order[index]];
          const candidate = refine(evaluate(baseline.angles, order, scale, baseline.ratio));
          if (isBetter(candidate, best)) best = candidate;
        }
      }
      if (best === baseline) break;
    }
    return best;
  }

  let best = findRing(maxScale);
  if (best.clearance < gap) {
    let low = 0;
    let high = maxScale;
    const emptyRing = evaluate(best.angles, best.order, 0, best.ratio);
    const targetGap = Math.min(gap, emptyRing.clearance / 2);
    for (let iteration = 0; iteration < 8; iteration++) {
      const trial = findRing((low + high) / 2, best);
      if (trial.clearance >= targetGap) {
        best = trial;
        low = trial.scale;
      } else {
        high = trial.scale;
      }
    }
    while (best.clearance < targetGap) {
      best = evaluate(best.angles, best.order, best.scale / 2, best.ratio);
    }
  }

  const { offsets, radius, order, scale } = best;
  const left = Math.min(...order.map((box, index) => offsets[index].x * radius - box.halfWidth * scale));
  const right = Math.max(...order.map((box, index) => offsets[index].x * radius + box.halfWidth * scale));
  const top = Math.min(...order.map((box, index) => offsets[index].y * radius - box.halfHeight * scale));
  const bottom = Math.max(...order.map((box, index) => offsets[index].y * radius + box.halfHeight * scale));
  const centerX = (area.width - left - right) / 2;
  const centerY = (area.height - top - bottom) / 2;
  return new Map(order.map(({ slug, halfWidth, halfHeight }, index) => [
    slug, {
      x: centerX + offsets[index].x * radius - halfWidth * scale,
      y: centerY + offsets[index].y * radius - halfHeight * scale,
      scale,
    },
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
  let gridOverlay;
  let overlayFrame;

  function drawPlacementGrid() {
    const area = availableArea();
    const height = document.documentElement.clientHeight;
    const scale = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(area.width * scale);
    const pixelHeight = Math.round(height * scale);
    if (gridOverlay.width !== pixelWidth) gridOverlay.width = pixelWidth;
    if (gridOverlay.height !== pixelHeight) gridOverlay.height = pixelHeight;
    const context = gridOverlay.getContext('2d');
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, area.width, height);

    const cellWidth = area.width / positionGridSize;
    const cellHeight = area.height / positionGridSize;
    context.strokeStyle = '#b8ccff';
    context.beginPath();
    context.rect(.5, area.top + .5, area.width - 1, area.height - 1);
    for (let index = 1; index < positionGridSize; index++) {
      const x = index * cellWidth;
      const y = area.top + index * cellHeight;
      context.moveTo(x, area.top);
      context.lineTo(x, height);
      context.moveTo(0, y);
      context.lineTo(area.width, y);
    }
    context.stroke();

    function dot(x, y, radius, color) {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    }

    const bounds = [...document.querySelectorAll('.project-grid > .project-card')]
      .map((card) => card.getBoundingClientRect());
    for (const box of bounds) {
      dot(box.left + box.width / 2, box.top + box.height / 2, 7, '#ff2929');
    }
    for (const box of bounds) {
      dot(box.left, box.top, 4, '#ffe600');
    }
    overlayFrame = requestAnimationFrame(drawPlacementGrid);
  }

  function togglePlacementGrid() {
    if (gridOverlay) {
      cancelAnimationFrame(overlayFrame);
      gridOverlay.remove();
      gridOverlay = null;
      return;
    }
    gridOverlay = document.createElement('canvas');
    gridOverlay.className = 'card-placement-overlay';
    gridOverlay.setAttribute('aria-hidden', 'true');
    document.body.append(gridOverlay);
    drawPlacementGrid();
  }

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
    if (mobilePortfolio.matches) return;
    const board = event.target.closest('.dashboard');
    if (!board) return;
    if (event.ctrlKey) {
      event.preventDefault();
      closeMenu();
      togglePlacementGrid();
      return;
    }
    if (event.target.closest('.project-url')) return;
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
    if (mobilePortfolio.matches) return;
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
  mobilePortfolio.addEventListener('change', () => {
    if (mobilePortfolio.matches && gridOverlay) togglePlacementGrid();
  });
}
