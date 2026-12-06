function wiggleProjectCard(card) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  card.animate?.([
    { rotate: '0deg' },
    { rotate: '-1deg' },
    { rotate: '.75deg' },
    { rotate: '-.35deg' },
    { rotate: '0deg' },
  ], { duration: 420, easing: 'ease-out' });
}

const canvas = document.querySelector('.galaxy-map');
const context = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const backdropContext = backdrop.getContext('2d');

if (context && backdropContext) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const { colors, galaxies, starSpacing, connectionColor, connectionOpacity } = JSON.parse(canvas.dataset.starfield);
  const pageSeed = Math.floor(Math.random() * 4294967296);
  let width, height, stars, starGrid, frame;
  let pointer = null;
  let trail = null;
  let seed;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function addStar(x, y, clustered = false) {
    if (x < 0 || x > width || y < 0 || y > height) return;
    const column = Math.floor(x / starSpacing);
    const row = Math.floor(y / starSpacing);
    for (let nearbyRow = row - 1; nearbyRow <= row + 1; nearbyRow++) {
      for (let nearbyColumn = column - 1; nearbyColumn <= column + 1; nearbyColumn++) {
        const neighbors = starGrid[nearbyRow]?.[nearbyColumn];
        if (neighbors?.some((star) => Math.hypot(star.x - x, star.y - y) < starSpacing)) return;
      }
    }

    const size = .28 + random() ** 5 * 1.18;
    const color = colors[Math.floor(random() * colors.length)];
    const opacity = .16 + random() * (clustered ? .59 : .68);
    backdropContext.fillStyle = `rgba(${color},${opacity})`;
    backdropContext.beginPath();
    backdropContext.arc(x, y, size, 0, Math.PI * 2);
    backdropContext.fill();
    const star = { x, y, size };
    stars.push(star);
    (starGrid[row][column] ??= []).push(star);
  }

  function drawGalaxy(galaxy, count) {
    const centerX = width * galaxy.x;
    const centerY = height * galaxy.y;
    const extent = Math.max(width, height) * galaxy.size;
    const cos = Math.cos(galaxy.tilt);
    const sin = Math.sin(galaxy.tilt);
    backdropContext.save();
    backdropContext.translate(centerX, centerY);
    backdropContext.rotate(galaxy.tilt);
    backdropContext.scale(1, .52);
    const glow = backdropContext.createRadialGradient(0, 0, 0, 0, 0, extent * .67);
    glow.addColorStop(0, `rgba(${galaxy.tint}, .29)`);
    glow.addColorStop(.24, `rgba(${galaxy.tint}, .12)`);
    glow.addColorStop(1, `rgba(${galaxy.tint}, 0)`);
    backdropContext.fillStyle = glow;
    backdropContext.fillRect(-extent, -extent, 2 * extent, 2 * extent);
    backdropContext.restore();

    for (let index = 0; index < count; index++) {
      const radius = random() ** .85 * extent;
      const arm = index % galaxy.arms * Math.PI * 2 / galaxy.arms;
      const angle = arm + radius / extent * 4.7 + (random() - .5) * 1.12;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * .52;
      addStar(centerX + x * cos - y * sin, centerY + x * sin + y * cos, true);
    }
  }

  function drawConnections() {
    const nearby = [];
    for (const star of stars) {
      if (star.size < .46) continue;
      const distance = Math.hypot(star.x - pointer.x, star.y - pointer.y);
      if (distance < 135) nearby.push({ ...star, distance });
    }

    nearby.sort((a, b) => a.distance - b.distance);
    const closest = nearby.slice(0, 13);
    for (const [index, a] of closest.entries()) {
      for (const b of closest.slice(index + 1)) {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance >= 85) continue;
        const fade = (1 - distance / 85) * (1 - Math.max(a.distance, b.distance) / 135);
        context.strokeStyle = `rgba(${connectionColor}, ${fade * connectionOpacity})`;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      }
    }
  }

  function visibleCards() {
    return [...document.querySelectorAll('.project-grid > .project-card')].map((card) => ({
      card,
      bounds: card.getBoundingClientRect(),
    })).filter(({ card, bounds }) => (
      !trail.reached.has(card) && bounds.width && bounds.height &&
      bounds.right > 0 && bounds.bottom > 0 && bounds.left < width && bounds.top < height
    ));
  }

  function closestCard(point, cards) {
    let closest;
    for (const { bounds } of cards) {
      const x = Math.max(bounds.left, Math.min(point.x, bounds.right));
      const y = Math.max(bounds.top, Math.min(point.y, bounds.bottom));
      const distance = Math.hypot(x - point.x, y - point.y);
      if (!closest || distance < closest.distance) closest = { x, y, distance };
    }
    return closest;
  }

  function nearbyStar(from, toward) {
    let closest;
    let bestScore = Infinity;
    for (const star of stars) {
      if (trail.visited.has(star)) continue;
      const length = Math.hypot(star.x - from.x, star.y - from.y);
      if (length < 8 || length > 58) continue;
      const direction = toward ? Math.hypot(star.x - toward.x, star.y - toward.y) : 0;
      const score = direction + Math.abs(length - 34) * .45 - star.size * 3;
      if (score < bestScore) {
        closest = star;
        bestScore = score;
      }
    }
    if (closest) trail.visited.add(closest);
    return closest;
  }

  function axisIntersection(start, delta, min, max) {
    if (!delta) return start >= min && start <= max ? [-Infinity, Infinity] : [Infinity, -Infinity];
    const first = (min - start) / delta;
    const last = (max - start) / delta;
    return [Math.min(first, last), Math.max(first, last)];
  }

  function trailLink(from, to, cards) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    let contact;
    let fraction = 1;
    for (const { card, bounds } of cards) {
      const [enterX, exitX] = axisIntersection(from.x, dx, bounds.left, bounds.right);
      const [enterY, exitY] = axisIntersection(from.y, dy, bounds.top, bounds.bottom);
      const entry = Math.max(0, enterX, enterY);
      if (entry <= fraction && entry <= Math.min(exitX, exitY)) {
        contact = card;
        fraction = entry;
      }
    }

    return {
      from,
      to: { x: from.x + dx * fraction, y: from.y + dy * fraction },
      length: Math.max(1, Math.hypot(dx, dy) * fraction),
      progress: 0,
      contact,
    };
  }

  function nextTrailLink() {
    const cards = visibleCards();
    const extend = (from) => {
      const target = closestCard(from, cards);
      const to = target?.distance <= 48 ? target : nearbyStar(from, target);
      return to && trailLink(from, to, cards);
    };
    const link = extend(trail.tip) || extend(trail.origin);
    if (link) return link;
    trail.visited.clear();
    return extend(trail.origin);
  }

  function reachCard(card) {
    if (!card || trail.reached.has(card)) return;
    trail.reached.add(card);
    wiggleProjectCard(card);
  }

  function drawTrail(now) {
    const step = Math.max(0, Math.min(42, now - trail.time)) * .29;
    trail.time = now;
    trail.current ??= nextTrailLink();

    for (const link of [...trail.branches, trail.current].filter(Boolean)) {
      link.progress = Math.min(link.progress + step, link.length);
      if (link.progress < link.length) continue;
      trail.lines.push(link);
      if (trail.lines.length > 180) trail.lines.shift();
      reachCard(link.contact);
      if (link === trail.current) {
        trail.tip = link.contact ? link.from : link.to;
        trail.current = null;
      } else {
        trail.branches = trail.branches.filter((branch) => branch !== link);
      }
    }

    context.strokeStyle = `rgba(${connectionColor}, ${Math.min(.6, connectionOpacity * 3)})`;
    context.beginPath();
    for (const link of [...trail.lines, ...trail.branches, trail.current].filter(Boolean)) {
      const fraction = link.progress / link.length;
      context.moveTo(link.from.x, link.from.y);
      context.lineTo(
        link.from.x + (link.to.x - link.from.x) * fraction,
        link.from.y + (link.to.y - link.from.y) * fraction,
      );
    }
    context.stroke();
  }

  function draw(now) {
    frame = null;
    context.clearRect(0, 0, width, height);
    context.drawImage(backdrop, 0, 0, width, height);
    if (pointer) drawConnections();
    if (trail) {
      drawTrail(now);
      schedule();
    }
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(draw);
  }

  function resize() {
    trail = null;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = backdrop.width = Math.round(width * scale);
    canvas.height = backdrop.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    backdropContext.setTransform(scale, 0, 0, scale, 0, 0);
    seed = pageSeed;
    stars = [];
    starGrid = Array.from({ length: Math.floor(height / starSpacing) + 1 }, () => []);

    const count = Math.min(2900, Math.max(450, Math.round(width * height / 560)));
    for (let index = 0; index < count; index++) {
      addStar(random() * width, random() * height);
    }
    for (const galaxy of galaxies) drawGalaxy(galaxy, Math.round(count * galaxy.size * 2.4));
    schedule();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    if (trail?.pointerId === event.pointerId && !(event.buttons & 1)) trail = null;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }, { passive: true });

  function resetPointer() {
    pointer = null;
    trail = null;
    schedule();
  }

  document.addEventListener('pointerdown', (event) => {
    if (reducedMotion.matches || event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    if (!event.target.matches('html, body, .dashboard, .project-grid')) return;
    const board = document.querySelector('.project-grid');
    if (!board || board.inert) return;

    const origin = { x: event.clientX, y: event.clientY };
    trail = {
      origin, tip: origin, pointerId: event.pointerId, time: performance.now(),
      visited: new Set(), reached: new Set(), lines: [], branches: [], current: null,
    };
    const cards = visibleCards();
    const target = closestCard(origin, cards);
    const direction = target ? Math.atan2(target.y - origin.y, target.x - origin.x) : Math.random() * Math.PI * 2;
    trail.current = nextTrailLink();
    for (const angle of [direction - 2, direction + 2]) {
      const toward = { x: origin.x + Math.cos(angle) * 40, y: origin.y + Math.sin(angle) * 40 };
      const star = nearbyStar(origin, toward);
      if (star) trail.branches.push(trailLink(origin, star, cards));
    }
    schedule();
  });

  function releaseTrail(event) {
    if (trail?.pointerId !== event.pointerId) return;
    trail = null;
    schedule();
  }

  window.addEventListener('pointerup', releaseTrail);
  window.addEventListener('pointercancel', releaseTrail);
  document.documentElement.addEventListener('pointerleave', resetPointer);
  document.addEventListener('portfolio:languagechange', resetPointer);
  window.addEventListener('blur', resetPointer);
  reducedMotion.addEventListener('change', resetPointer);
  resize();
}
