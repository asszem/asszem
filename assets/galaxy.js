const canvas = document.querySelector('.galaxy-map');
const context = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const backdropContext = backdrop.getContext('2d');

if (context && backdropContext) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['197, 216, 255', '225, 233, 255', '247, 215, 187', '205, 194, 255', '177, 218, 228'];
  const galaxies = [
    { x: .57, y: .44, size: .48, tilt: -.52, tint: '105, 127, 219', arms: 3 },
    { x: .15, y: .22, size: .14, tilt: .42, tint: '158, 109, 188', arms: 2 },
    { x: .84, y: .78, size: .18, tilt: .64, tint: '87, 154, 179', arms: 2 },
  ];
  const pageSeed = Math.floor(Math.random() * 4294967296);
  let width, height, stars, frame;
  let pointer = null;
  let seed;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function addStar(x, y, clustered = false) {
    if (x < 0 || x > width || y < 0 || y > height) return;
    const size = .28 + random() ** 5 * 1.18;
    const color = colors[Math.floor(random() * colors.length)];
    const opacity = .16 + random() * (clustered ? .59 : .68);
    backdropContext.fillStyle = `rgba(${color},${opacity})`;
    backdropContext.beginPath();
    backdropContext.arc(x, y, size, 0, Math.PI * 2);
    backdropContext.fill();
    stars.push({ x, y, size });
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
      const radius = random() ** 1.22 * extent;
      const arm = index % galaxy.arms * Math.PI * 2 / galaxy.arms;
      const angle = arm + radius / extent * 4.7 + (random() - .5) * 1.12;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * .52;
      addStar(centerX + x * cos - y * sin, centerY + x * sin + y * cos, true);
    }
  }

  function draw() {
    frame = null;
    context.clearRect(0, 0, width, height);
    context.drawImage(backdrop, 0, 0, width, height);
    if (!pointer) return;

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
        context.strokeStyle = `rgba(163, 194, 255, ${fade * .67})`;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      }
    }
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(draw);
  }

  function resize() {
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
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }, { passive: true });

  function resetPointer() {
    pointer = null;
    schedule();
  }

  document.documentElement.addEventListener('pointerleave', resetPointer);
  window.addEventListener('blur', resetPointer);
  reducedMotion.addEventListener('change', resetPointer);
  resize();
}
