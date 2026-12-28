// Two dice thrown across the board on the landing page. They always land on A and A, the initials of the name.
function createDice(board) {
  const layer = board.querySelector('.dice');
  const lines = [...board.querySelectorAll('.line')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PIPS = { 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const LIGHT = [-.37, -.46, .81];
  // Each side: its normal, the turn that puts it there, and its pips. The first is the letter.
  const SIDES = [
    [[0, 0, 1], '', 0], [[0, 0, -1], 'rotateY(180deg)', 6],
    [[1, 0, 0], 'rotateY(90deg)', 3], [[-1, 0, 0], 'rotateY(-90deg)', 4],
    [[0, 1, 0], 'rotateX(-90deg)', 2], [[0, -1, 0], 'rotateX(90deg)', 5]
  ];
  // Where in the throw each bounce ends, and how high it goes, in dice.
  const BOUNCES = [[.34, 0], [.62, 1.1], [.82, .45], [.94, .12]];
  let frame = 0;

  const dice = [
    { time: 1500, wait: 150, yaw: -5, from: [1.12, .96] },
    { time: 1650, wait: 330, yaw: 6, from: [1.18, 1.12] }
  ].map(function (die) {
    die.shadow = el('div', { class: 'shadow' });
    die.sides = SIDES.map(function (side) {
      return el('div', { class: 'side-' + side[2] }, side[2]
        ? Array.from({ length: 9 }, function (_, i) { return el('i', PIPS[side[2]].includes(i) ? { class: 'pip' } : {}); })
        : 'A');
    });
    die.cube = el('div', { class: 'die' }, die.sides);
    layer.append(die.shadow, die.cube);
    return die;
  });

  function multiply(a, b) {
    return a.map(function (row) { return [0, 1, 2].map(function (i) { return row[0] * b[0][i] + row[1] * b[1][i] + row[2] * b[2][i]; }); });
  }

  function turn(axis, angle) {
    const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c, x = axis[0], y = axis[1], z = axis[2];
    return [
      [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
      [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
      [t * x * z - s * y, t * y * z + s * x, t * z * z + c]
    ];
  }

  // Finds the spot on the board from which each die's top side covers its gap in the name.
  function measure() {
    const area = layer.getBoundingClientRect();
    const first = lines[0].firstElementChild.getBoundingClientRect(), last = lines[1].firstElementChild.getBoundingClientRect();
    const depth = first.width * 18, eye = [area.width / 2, (first.top + last.bottom) / 2 - area.top + first.width * 5];
    layer.style.perspective = depth + 'px';
    layer.style.perspectiveOrigin = eye[0] + 'px ' + eye[1] + 'px';
    dice.forEach(function (die, i) {
      const gap = lines[i].firstElementChild.getBoundingClientRect();
      const size = gap.width * depth / (depth + gap.width), scale = depth / (depth - size);
      const spot = [gap.left - area.left + gap.width / 2, gap.top - area.top + gap.height / 2];
      die.size = size;
      die.to = [eye[0] + (spot[0] - eye[0]) / scale, eye[1] + (spot[1] - eye[1]) / scale];
      die.start = [area.width * die.from[0], area.height * die.from[1]];
      die.cube.style.width = die.cube.style.height = die.shadow.style.width = die.shadow.style.height = size + 'px';
      die.cube.style.fontSize = size + 'px';
      die.sides.forEach(function (side, k) { side.style.transform = SIDES[k][1] + ' translateZ(' + size / 2 + 'px)'; });
    });
  }

  function bounce(part) {
    if (part < BOUNCES[0][0]) return 2.6 * (1 - (part / BOUNCES[0][0]) ** 2);
    for (let i = 1; i < BOUNCES.length; i++) {
      if (part < BOUNCES[i][0]) {
        const along = (part - BOUNCES[i - 1][0]) / (BOUNCES[i][0] - BOUNCES[i - 1][0]);
        return 4 * BOUNCES[i][1] * along * (1 - along);
      }
    }
    return 0;
  }

  // Draws a die at a moment of its throw, from 0 to 1. At 1 it lies flat with the letter up.
  function place(die, part) {
    const left = 1 - part, slide = left ** 1.8;
    const way = [die.to[0] - die.start[0], die.to[1] - die.start[1]], length = Math.hypot(way[0], way[1]);
    const axis = [-way[1] / length, way[0] / length, 0];
    const pose = multiply(turn([0, 0, 1], die.yaw * Math.PI / 180), turn(axis, -(die.turns || 0) * 2 * Math.PI * left ** 1.25));
    // The lowest corner touches the board, so the die rolls on it instead of through it.
    const rest = die.size / 2 * (Math.abs(pose[2][0]) + Math.abs(pose[2][1]) + Math.abs(pose[2][2]));
    const lift = bounce(part) * die.size;
    const x = die.to[0] - way[0] * slide, y = die.to[1] - way[1] * slide, half = die.size / 2;

    die.cube.style.transform = 'matrix3d(' + [
      pose[0][0], pose[1][0], pose[2][0], 0, pose[0][1], pose[1][1], pose[2][1], 0, pose[0][2], pose[1][2], pose[2][2], 0,
      x - half, y - half, rest + lift, 1
    ].map(function (n) { return n.toFixed(5); }).join(',') + ')';
    die.sides.forEach(function (side, k) {
      const normal = SIDES[k][0];
      const facing = pose.reduce(function (sum, row, i) { return sum + LIGHT[i] * (row[0] * normal[0] + row[1] * normal[1] + row[2] * normal[2]); }, 0);
      side.style.setProperty('--shade', Math.round(Math.max(0, .81 - facing) * 34) + '%');
    });
    const spread = 1.06 + lift / die.size * .16;
    die.shadow.style.transform = 'translate(' + (x - half + die.size * .07 + lift * .3) + 'px,' + (y - half + die.size * .09 + lift * .36) + 'px) rotate(' + die.yaw + 'deg) scale(' + spread + ')';
    die.shadow.style.opacity = .42 / (1 + lift / die.size);
  }

  function roll() {
    cancelAnimationFrame(frame);
    measure();
    layer.classList.add('ready');
    dice.forEach(function (die, i) {
      die.turns = 2.3 + Math.random() * 1.2;
      die.done = calm.matches;
      lines[i].classList.toggle('landed', die.done);
      place(die, die.done ? 1 : 0);
    });
    if (calm.matches) return;
    const began = performance.now();
    const step = function (now) {
      if (!board.isConnected) return;
      dice.forEach(function (die, i) {
        if (die.done) return;
        const part = Math.min(1, Math.max(0, (now - began - die.wait) / die.time));
        place(die, part);
        die.done = part === 1;
        lines[i].classList.toggle('landed', die.done);
      });
      if (!dice.every(function (die) { return die.done; })) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  board.querySelector('.roll').addEventListener('click', roll);
  new ResizeObserver(function () {
    measure();
    dice.forEach(function (die) { if (die.done) place(die, 1); });
  }).observe(board);
  // The letters are measured, so the first throw waits for their font.
  document.fonts.load('600 40px Fredoka', 'A').then(roll, roll);
}
