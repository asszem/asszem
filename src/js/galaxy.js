const mobilePortfolio = matchMedia(document.querySelector('#mobile-styles').media);
const cardWiggles = new WeakMap();

function wiggleProjectCard(card) {
  if (mobilePortfolio.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!card.animate) return;
  cardWiggles.get(card)?.cancel();
  cardWiggles.set(card, card.animate([
    { rotate: '0deg' },
    { rotate: '-1deg' },
    { rotate: '.75deg' },
    { rotate: '-.35deg' },
    { rotate: '0deg' },
  ], { duration: 420, easing: 'ease-out' }));
}

const canvas = document.querySelector('.galaxy-map');
const context = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const backdropContext = backdrop.getContext('2d');
const completedTrail = document.createElement('canvas');
const completedContext = completedTrail.getContext('2d');
const starfieldBackground = 'html, body, .dashboard, .project-grid, .contact-page, .detail-page, .detail-hero, .detail-intro, .project-description';

if (context && backdropContext && completedContext) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const { colors, galaxies: galaxySettings, starSpacing, connectionColor, connectionOpacity, trailColors = [] } = JSON.parse(canvas.dataset.starfield);
  let width, height, stars, starGrid, frame;
  let pointer = null;
  let hoverFocus = null;
  let hoverFade = null;
  let leftMouseHeld = false;
  let trail = null;
  let fadingTrails = [];
  let seed = Math.floor(Math.random() * 4294967296);

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const { minNumber, maxNumber, minSize, maxSize, minArms, maxArms } = galaxySettings;
  const galaxyCount = minNumber + Math.floor(random() * (maxNumber - minNumber + 1));
  const galaxyTints = ['105, 127, 219', '158, 109, 188', '87, 154, 179'];
  const galaxies = Array.from({ length: galaxyCount }, () => ({
    x: random(),
    y: random(),
    size: minSize + random() * (maxSize - minSize),
    tilt: (random() - .5) * Math.PI,
    tint: galaxyTints[Math.floor(random() * galaxyTints.length)],
    arms: minArms + Math.floor(random() * (maxArms - minArms + 1)),
  }));
  const starSeed = seed;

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

  function drawConnections(focus, opacity = 1) {
    const nearby = [];
    for (const star of stars) {
      if (star.size < .46) continue;
      const distance = Math.hypot(star.x - focus.x, star.y - focus.y);
      if (distance < 135) nearby.push({ ...star, distance });
    }

    nearby.sort((a, b) => a.distance - b.distance);
    const closest = nearby.slice(0, 13);
    for (const [index, a] of closest.entries()) {
      for (const b of closest.slice(index + 1)) {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance >= 85) continue;
        const fade = (1 - distance / 85) * (1 - Math.max(a.distance, b.distance) / 135);
        context.strokeStyle = `rgba(${connectionColor}, ${fade * connectionOpacity * opacity})`;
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
    })).filter(({ bounds }) => (
      bounds.width && bounds.height &&
      bounds.right > 0 && bounds.bottom > 0 && bounds.left < width && bounds.top < height
    ));
  }

  function closestCard(point, cards) {
    let closest;
    for (const { card, bounds } of cards) {
      const x = Math.max(bounds.left, Math.min(point.x, bounds.right));
      const y = Math.max(bounds.top, Math.min(point.y, bounds.bottom));
      const distance = Math.hypot(x - point.x, y - point.y);
      if (!closest || distance < closest.distance) closest = { card, x, y, distance };
    }
    return closest;
  }

  function nearbyStar(from, toward, allowDistant = false) {
    let closest;
    let nearest;
    let shortest = Infinity;
    let bestScore = Infinity;
    for (const star of stars) {
      if (trail.claimed.has(star)) continue;
      const length = Math.hypot(star.x - from.x, star.y - from.y);
      if (length < shortest) {
        nearest = star;
        shortest = length;
      }
      if (length < 8 || length > 58) continue;
      const direction = toward ? Math.hypot(star.x - toward.x, star.y - toward.y) : 0;
      const score = direction + Math.abs(length - 34) * .45 - star.size * 3;
      if (score < bestScore) {
        closest = star;
        bestScore = score;
      }
    }
    if (allowDistant) closest ??= nearest;
    if (closest) trail.claimed.add(closest);
    return closest;
  }

  function axisIntersection(start, delta, min, max) {
    if (!delta) return start >= min && start <= max ? [-Infinity, Infinity] : [Infinity, -Infinity];
    const first = (min - start) / delta;
    const last = (max - start) / delta;
    return [Math.min(first, last), Math.max(first, last)];
  }

  function trailLink(from, to, cards, color, star) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const contacts = [];
    for (const { card, bounds } of cards) {
      const [enterX, exitX] = axisIntersection(from.x, dx, bounds.left, bounds.right);
      const [enterY, exitY] = axisIntersection(from.y, dy, bounds.top, bounds.bottom);
      const entry = Math.max(0, enterX, enterY);
      if (entry > 0 && entry <= 1 && entry <= Math.min(exitX, exitY)) {
        contacts.push({ card, distance: entry * length });
      }
    }
    if (to.card && !contacts.some(({ card }) => card === to.card)) {
      contacts.push({ card: to.card, distance: length });
    }
    contacts.sort((a, b) => a.distance - b.distance);

    return { from, to, length, progress: 0, contacts, color, star };
  }

  function nextTrailLink(front) {
    if (trail.reachedStars === stars.length) return;
    const cards = visibleCards();
    const unreached = cards.filter(({ card }) => !front.reached.has(card));
    const { tip } = front;
    const target = closestCard(tip, unreached);
    if (target?.distance <= 48) return trailLink(tip, target, cards, front.color);
    const star = nearbyStar(tip, target, true);
    return star && trailLink(tip, star, cards, front.color, star);
  }

  function strokeTrailLink(layer, link) {
    const fraction = link.progress / link.length;
    layer.strokeStyle = `rgba(${link.color}, ${Math.min(.6, connectionOpacity * 3)})`;
    layer.beginPath();
    layer.moveTo(link.from.x, link.from.y);
    layer.lineTo(
      link.from.x + (link.to.x - link.from.x) * fraction,
      link.from.y + (link.to.y - link.from.y) * fraction,
    );
    layer.stroke();
  }

  function activeTrailLinks() {
    return trail.fronts.flatMap((front) => [...front.branches, front.current]).filter(Boolean);
  }

  function fadeTrail() {
    const snapshot = document.createElement('canvas');
    snapshot.width = completedTrail.width;
    snapshot.height = completedTrail.height;
    const snapshotContext = snapshot.getContext('2d');
    if (snapshotContext) {
      snapshotContext.drawImage(completedTrail, 0, 0);
      snapshotContext.setTransform(completedContext.getTransform());
      for (const link of activeTrailLinks()) strokeTrailLink(snapshotContext, link);
      fadingTrails.push({ snapshot, startedAt: performance.now() });
    }
    trail = null;
    schedule();
  }

  function drawTrail(now) {
    const milestone = Math.floor(trail.reachedStars * 10 / Math.max(1, stars.length));
    const step = Math.max(0, Math.min(42, now - trail.time)) * .29 * 1.22 ** milestone;
    trail.time = now;
    if (trail.resumePoint && now >= trail.resumeAt) {
      const { x, y } = trail.resumePoint;
      trail.resumePoint = null;
      if (document.elementFromPoint(x, y)?.matches(starfieldBackground) &&
          !trail.fronts.some(({ origin }) => origin.x === x && origin.y === y)) {
        startTrailAt({ x, y });
      }
    }

    function advance(front, link) {
      while (link.contacts[0]?.distance <= link.progress) {
        const { card } = link.contacts.shift();
        front.reached.add(card);
        wiggleProjectCard(card);
      }
      if (link.progress < link.length) return false;
      if (link.star) trail.reachedStars++;
      strokeTrailLink(completedContext, link);
      return true;
    }

    for (const front of trail.fronts) {
      front.branches = front.branches.filter((link) => {
        link.progress = Math.min(link.progress + step, link.length);
        return !advance(front, link);
      });
      let remaining = step;
      while (remaining > 0) {
        front.current ??= nextTrailLink(front);
        if (!front.current) break;
        const link = front.current;
        const distance = Math.min(remaining, link.length - link.progress);
        link.progress += distance;
        if (!advance(front, link)) break;
        remaining -= distance;
        if (link.star) front.tip = link.star;
        front.current = null;
      }
    }

    context.drawImage(completedTrail, 0, 0, width, height);
    const active = activeTrailLinks();
    for (const link of active) strokeTrailLink(context, link);
    return trail.resumePoint || trail.reachedStars < stars.length || active.length;
  }

  function draw(now) {
    frame = null;
    context.clearRect(0, 0, width, height);
    context.drawImage(backdrop, 0, 0, width, height);
    fadingTrails = fadingTrails.filter(({ snapshot, startedAt }) => {
      const opacity = 1 - Math.max(0, now - startedAt) / 400;
      if (opacity <= 0) return false;
      context.save();
      context.globalAlpha = opacity;
      context.drawImage(snapshot, 0, 0, width, height);
      context.restore();
      return true;
    });
    hoverFocus = null;
    if (hoverFade) {
      const opacity = 1 - Math.max(0, now - hoverFade.startedAt) / 220;
      if (opacity > 0) drawConnections(hoverFade.focus, opacity);
      else hoverFade = null;
    } else if (pointer && !leftMouseHeld) {
      hoverFocus = pointer;
      drawConnections(hoverFocus);
    }
    const trailActive = trail && drawTrail(now);
    if (trailActive || hoverFade || fadingTrails.length) schedule();
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(draw);
  }

  function resize() {
    trail = null;
    fadingTrails = [];
    hoverFocus = null;
    hoverFade = null;
    pointer = null;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = mobilePortfolio.matches ? 1 : Math.min(devicePixelRatio || 1, 2);
    canvas.width = backdrop.width = completedTrail.width = Math.round(width * scale);
    canvas.height = backdrop.height = completedTrail.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    backdropContext.setTransform(scale, 0, 0, scale, 0, 0);
    completedContext.setTransform(scale, 0, 0, scale, 0, 0);
    seed = starSeed;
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
    if (mobilePortfolio.matches || reducedMotion.matches || event.pointerType === 'touch') return;
    const point = { x: event.clientX, y: event.clientY };
    if (event.pointerType === 'mouse') {
      if (leftMouseHeld && !(event.buttons & 1)) releaseTrail(event);
      leftMouseHeld = Boolean(event.buttons & 1);
    }
    if (trail?.pointerId === event.pointerId) {
      if (!(event.buttons & 1)) {
        fadeTrail();
      } else if (point.x !== pointer?.x || point.y !== pointer?.y) {
        trail.resumePoint = point;
        trail.resumeAt = performance.now() + 150;
      }
    }
    pointer = point;
    schedule();
  }, { passive: true });

  function resetPointer() {
    pointer = null;
    hoverFocus = null;
    hoverFade = null;
    leftMouseHeld = false;
    trail = null;
    if (reducedMotion.matches) fadingTrails = [];
    schedule();
  }

  function startTrailAt(origin) {
    if (trail.reachedStars === stars.length) return;
    let color = connectionColor;
    if (trail.fronts.length) {
      if (!trail.availableColors.length) {
        trail.availableColors = trailColors.filter((shade) => shade !== trail.fronts.at(-1).color);
      }
      const index = Math.floor(Math.random() * trail.availableColors.length);
      [color = connectionColor] = trail.availableColors.splice(index, 1);
    }
    const front = { origin, tip: origin, branches: [], current: null, reached: new Set(), color };
    const cards = visibleCards();
    const target = closestCard(origin, cards);
    const direction = target ? Math.atan2(target.y - origin.y, target.x - origin.x) : Math.random() * Math.PI * 2;
    front.current = nextTrailLink(front);
    for (const angle of [direction - 2, direction + 2]) {
      const toward = { x: origin.x + Math.cos(angle) * 40, y: origin.y + Math.sin(angle) * 40 };
      const star = nearbyStar(origin, toward);
      if (star) front.branches.push(trailLink(origin, star, cards, color, star));
    }
    trail.fronts.push(front);
  }

  document.addEventListener('pointerdown', (event) => {
    if (mobilePortfolio.matches || reducedMotion.matches || event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    leftMouseHeld = true;
    schedule();
    if (!event.target.matches(starfieldBackground) || document.querySelector('.project-grid')?.inert) return;

    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    const origin = { x: event.clientX, y: event.clientY };
    if (hoverFocus) hoverFade = { focus: hoverFocus, startedAt: performance.now() };
    pointer = origin;
    completedContext.clearRect(0, 0, width, height);
    trail = {
      pointerId: event.pointerId, time: performance.now(),
      claimed: new Set(), reachedStars: 0, fronts: [], availableColors: [...trailColors],
    };
    startTrailAt(origin);
    schedule();
  });

  document.addEventListener('selectstart', (event) => {
    if (trail) event.preventDefault();
  });

  function releaseTrail(event) {
    if (mobilePortfolio.matches) return;
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) {
      leftMouseHeld = false;
      hoverFade = null;
      schedule();
    }
    if (trail?.pointerId === event.pointerId) {
      fadeTrail();
    }
  }

  window.addEventListener('pointerup', releaseTrail);
  window.addEventListener('pointercancel', releaseTrail);
  document.documentElement.addEventListener('pointerleave', resetPointer);
  document.addEventListener('portfolio:languagechange', resetPointer);
  window.addEventListener('blur', resetPointer);
  reducedMotion.addEventListener('change', resetPointer);
  resize();
}
