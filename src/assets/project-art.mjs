function cells(positions) {
  return positions.map(([x, y, color]) => (
    `<i class="cell ${color ?? ''}" style="--x:${x}%;--y:${y}%"></i>`
  )).join('');
}

const illustrations = {
  'ma-megcsinalom': `<div class="task-sheet">
    <div class="sheet-heading"><i></i><i></i><i></i></div>
    <div class="task-line"><i class="checked"></i><b></b></div>
    <div class="task-line"><i></i><b></b></div>
    <div class="task-line"><i></i><b></b></div>
  </div>`,
  hexcell: `<div class="honeycomb">${cells([
    [35, 29], [50, 29, 'bright'], [65, 29],
    [27.5, 50], [42.5, 50, 'bright'], [57.5, 50, 'light'], [72.5, 50],
    [35, 71], [50, 71], [65, 71, 'bright'],
  ])}</div>`,
  bobblitz: `<div class="bubbles">${cells([
    [35, 31, 'purple'], [48, 23, 'purple'], [64, 32, 'peach'], [73, 52, 'peach'],
    [27, 53, 'pink'], [42, 52, 'purple'], [58, 52, 'pink'],
    [36, 74, 'pink'], [50, 76, 'peach'], [65, 72, 'purple'],
  ])}</div>`,
  'matrix-multiplication': `<div class="equation">
    <div class="matrix matrix-first"><b>2</b><b>1</b><b>0</b><b>3</b></div>
    <span>×</span>
    <div class="matrix matrix-second"><b>1</b><b>4</b><b>2</b><b>0</b></div>
  </div>`,
  hexrex: `<div class="game-board">${cells([
    [35, 28, 'terrain'], [50, 28, 'forest'], [65, 28, 'terrain'],
    [27.5, 49, 'forest'], [42.5, 49, 'terrain fort'], [57.5, 49, 'sand'], [72.5, 49, 'sea'],
    [35, 70, 'terrain'], [50, 70, 'forest'], [65, 70, 'sea'],
  ])}</div>`,
  vectorion: `<div class="plot">
    <i class="axis horizontal"></i><i class="axis vertical"></i>
    <i class="vector vector-one"></i><i class="vector vector-two"></i>
    <i class="plot-origin"></i>
  </div>`,
  'games-sandbox': `<div class="pixel-art">
    <div class="gamepad"><i></i><b></b><b></b></div>
    <i class="spark spark-one"></i><i class="spark spark-two"></i>
    <i class="spark spark-three"></i>
  </div>`,
};

export function projectArt(slug) {
  return `<div class="project-art art-${slug}" aria-hidden="true">${illustrations[slug] ?? ''}</div>`;
}
