// The landing page's board as a 3D scene: a slab on a table, the pieces on it, two dice and a camera.
// The dice always land on A and A, the initials of the name.
function createScene(table) {
  const scene = table.querySelector('.scene');
  const board = table.querySelector('.board');
  const face = table.querySelector('.face');
  const pieces = table.querySelector('.pieces');
  const reset = table.querySelector('.reset');
  const hint = table.querySelector('.hint');
  let tip = hint.textContent;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const THICK = 28, RADIANS = Math.PI / 180, PITCH = [8, 64], YAW = 60, ZOOM = 3;
  const PIPS = { 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const LIGHT = [-.37, -.46, .81];
  // Each side of a die: its normal, the turn that puts it there, and its pips. The first is the letter.
  const SIDES = [
    [[0, 0, 1], '', 0], [[0, 0, -1], 'rotateY(180deg)', 6],
    [[1, 0, 0], 'rotateY(90deg)', 3], [[-1, 0, 0], 'rotateY(-90deg)', 4],
    [[0, 1, 0], 'rotateX(-90deg)', 2], [[0, -1, 0], 'rotateX(90deg)', 5]
  ];
  // Where in the throw each bounce ends, and how high it goes, in dice.
  const BOUNCES = [[.34, 0], [.62, 1.1], [.82, .45], [.94, .12]];

  face.style.boxShadow = edge(THICK, 2, 'var(--slab)');

  let rest = {}, view = { pitch: 0, yaw: 0, zoom: 1, x: 0, y: 0 };
  let rolling = 0, moving = 0, started = false;
  let dice = [], words = [];

  function clamp(value, low, high) { return Math.min(high, Math.max(low, value)); }
  function make(name, style) { const node = el('div', { class: name }); Object.assign(node.style, style); return node; }

  // Where something printed on the board lies, in the board's own pixels.
  function spotOf(node) {
    let x = 0, y = 0;
    const width = node.offsetWidth, height = node.offsetHeight;
    for (let at = node; at && at !== board; at = at.offsetParent) { x += at.offsetLeft; y += at.offsetTop; }
    return { x: x, y: y, width: width, height: height };
  }

  // A thick edge drawn as shadows of a flat shape. look() points them away from the camera, so they read as depth.
  function edge(height, step, color) {
    const parts = [];
    for (let deep = step; deep <= height; deep += step) parts.push('calc(var(--ex) * ' + deep + 'px) calc(var(--ey) * ' + deep + 'px) ' + color);
    return parts.join(',');
  }

  // One flat side of a solid, from its top left corner and the directions of its width and its height.
  function side(name, width, height, corner, right, down) {
    const out = [right[1] * down[2] - right[2] * down[1], right[2] * down[0] - right[0] * down[2], right[0] * down[1] - right[1] * down[0]];
    return make(name, { width: width + 'px', height: height + 'px', transform: 'matrix3d(' + [...right, 0, ...down, 0, ...out, 0, ...corner, 1].join(',') + ')' });
  }

  // --- Pieces ---
  function house(x, y, size, hotel) {
    const w = size * (hotel ? 1.7 : 1), d = size * (hotel ? 1.15 : 1), h = size * (hotel ? 1.25 : .75), roof = size * .55;
    const slope = Math.hypot(d / 2, roof), top = h + roof;
    const node = make('solid house' + (hotel ? ' hotel' : ''), { transform: 'translate3d(' + (x - w / 2) + 'px,' + (y - d / 2) + 'px,' + THICK + 'px)' });
    node.style.setProperty('--eaves', roof / top * 100 + '%');
    node.append(
      side('front', w, h, [0, d, h], [1, 0, 0], [0, 0, -1]),
      side('end', d, top, [0, 0, top], [0, 1, 0], [0, 0, -1]),
      side('end', d, top, [w, d, top], [0, -1, 0], [0, 0, -1]),
      side('roof', w, slope, [0, d / 2, top], [1, 0, 0], [0, d / 2 / slope, -roof / slope]),
      side('away', w, slope, [w, d / 2, top], [-1, 0, 0], [0, -d / 2 / slope, -roof / slope])
    );
    return node;
  }

  function logo(x, y, size) {
    const d = size * .26;
    const node = make('solid token', { transform: 'translate3d(' + x + 'px,' + y + 'px,' + THICK + 'px) rotateZ(-14deg)' });
    const front = side('front', size, size, [0, d, size], [1, 0, 0], [0, 0, -1]);
    front.innerHTML = '<svg viewBox="0 0 100 100"><path d="M30 70 68 32M40 32h28v28"/></svg>';
    node.append(front,
      side('top', size, d, [0, 0, size], [1, 0, 0], [0, 1, 0]),
      side('end', d, size, [0, 0, size], [0, 1, 0], [0, 0, -1]),
      side('end', d, size, [size, d, size], [0, -1, 0], [0, 0, -1]));
    return node;
  }

  function build() {
    pieces.replaceChildren();
    // Houses go on the colour band: one for the first role up to four, then a hotel for the current one.
    [...face.querySelectorAll('[data-houses]')].forEach(function (square) {
      const spot = spotOf(square), count = Number(square.dataset.houses), number = count > 4 ? 1 : count;
      const across = square.dataset.edge === 'left' || square.dataset.edge === 'right';
      const band = parseFloat(getComputedStyle(square, '::before')[across ? 'width' : 'height']);
      const size = band * .74, run = across ? spot.height : spot.width;
      for (let i = 0; i < number; i++) {
        const along = run / 2 + (i - (number - 1) / 2) * size * 1.25;
        const x = square.dataset.edge === 'left' ? spot.width - band / 2 : across ? band / 2 : along;
        const y = square.dataset.edge === 'bottom' ? band / 2 : across ? along : spot.height - band / 2;
        pieces.append(house(spot.x + x, spot.y + y, size, count > 4));
      }
    });

    // The logo stands on GO, below its text, or beside it on a phone.
    const go = spotOf(face.querySelector('.go')), phone = face.dataset.shape === 'phone', high = phone ? 34 : 40;
    pieces.append(logo(go.x + (phone ? go.width - high - 12 : (go.width - high) / 2), go.y + go.height - high * .42, high));

    const lines = [...face.querySelectorAll('.line')];
    words = lines.map(function (line) {
      const printed = line.querySelector('span'), spot = spotOf(printed), size = parseFloat(getComputedStyle(printed).fontSize);
      const word = make('word', { left: spot.x + 'px', top: spot.y + 'px', fontSize: size + 'px', textShadow: edge(size * .26, 1.5, 'var(--word-side)') });
      word.style.setProperty('--high', size * .26 + 'px');
      word.textContent = printed.textContent;
      pieces.append(word);
      return word;
    });

    const area = { width: board.offsetWidth, height: board.offsetHeight };
    dice = [
      { time: 1500, wait: 350, yaw: -6, from: [1.25, .8] },
      { time: 1650, wait: 530, yaw: 5, from: [1.3, .98] }
    ].map(function (die, i) {
      const gap = spotOf(lines[i].querySelector('i')), half = gap.width / 2;
      die.size = gap.width;
      die.to = [gap.x + half, gap.y + gap.height / 2];
      die.start = [area.width * die.from[0], area.height * die.from[1]];
      die.shadow = make('shadow', { width: die.size + 'px', height: die.size + 'px' });
      die.cube = make('solid die', { width: die.size + 'px', height: die.size + 'px', fontSize: die.size + 'px' });
      die.sides = SIDES.map(function (side) {
        const node = el('div', { class: 'side-' + side[2] }, side[2]
          ? Array.from({ length: 9 }, function (_, k) { return el('i', PIPS[side[2]].includes(k) ? { class: 'pip' } : {}); })
          : 'A');
        node.style.transform = side[1] + ' translateZ(' + half + 'px)';
        return node;
      });
      // A smaller cube inside fills the gaps between the rounded corners.
      const core = SIDES.map(function (side) { return make('core', { transform: side[1] + ' translateZ(' + half * .95 + 'px) scale(.95)' }); });
      die.cube.append(...core, ...die.sides);
      pieces.append(die.shadow, die.cube);
      return die;
    });
  }

  // --- Dice ---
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
    const pose = multiply(turn([0, 0, 1], die.yaw * RADIANS), turn(axis, -(die.turns || 0) * 2 * Math.PI * left ** 1.25));
    // The lowest corner touches the board, so the die rolls on it instead of through it.
    const middle = die.size / 2 * (Math.abs(pose[2][0]) + Math.abs(pose[2][1]) + Math.abs(pose[2][2]));
    const lift = bounce(part) * die.size;
    const x = die.to[0] - way[0] * slide, y = die.to[1] - way[1] * slide, half = die.size / 2;

    die.cube.style.transform = 'matrix3d(' + [
      pose[0][0], pose[1][0], pose[2][0], 0, pose[0][1], pose[1][1], pose[2][1], 0, pose[0][2], pose[1][2], pose[2][2], 0,
      x - half, y - half, THICK + middle + lift, 1
    ].map(function (n) { return n.toFixed(5); }).join(',') + ')';
    die.sides.forEach(function (side, k) {
      const normal = SIDES[k][0];
      const facing = pose.reduce(function (sum, row, i) { return sum + LIGHT[i] * (row[0] * normal[0] + row[1] * normal[1] + row[2] * normal[2]); }, 0);
      side.style.setProperty('--shade', Math.round(Math.max(0, .81 - facing) * 46) + '%');
    });
    die.shadow.style.transform = 'translate3d(' + (x - half + die.size * .1 + lift * .3) + 'px,' + (y - half + die.size * .1 + lift * .36) + 'px,' + (THICK + 1) + 'px) rotate(' + die.yaw + 'deg) scale(' + (1.08 + lift / die.size * .16) + ')';
    die.shadow.style.opacity = .5 / (1 + lift / die.size);
  }

  function land(i, landed) {
    dice[i].done = landed;
    words[i].classList.toggle('landed', landed);
  }

  function roll() {
    cancelAnimationFrame(rolling);
    dice.forEach(function (die, i) {
      die.turns = 2.3 + Math.random() * 1.2;
      land(i, calm.matches);
      place(die, die.done ? 1 : 0);
    });
    if (calm.matches) return;
    const began = performance.now();
    const step = function (now) {
      if (!table.isConnected) return;
      dice.forEach(function (die, i) {
        if (die.done) return;
        const part = clamp((now - began - die.wait) / die.time, 0, 1);
        place(die, part);
        if (part === 1) land(i, true);
      });
      if (!dice.every(function (die) { return die.done; })) rolling = requestAnimationFrame(step);
    };
    rolling = requestAnimationFrame(step);
  }

  // --- Camera ---
  // Turns the board, then sizes and centres the picture so the whole board fits the window.
  function look() {
    const w = board.offsetWidth / 2, h = board.offsetHeight / 2, depth = rest.depth;
    const pitch = view.pitch * RADIANS, yaw = view.yaw * RADIANS;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(function (corner) {
      [0, THICK].forEach(function (z) {
        const x = corner[0] * Math.cos(yaw) - corner[1] * Math.sin(yaw), y = corner[0] * Math.sin(yaw) + corner[1] * Math.cos(yaw);
        const near = depth / (depth - y * Math.sin(pitch) - z * Math.cos(pitch));
        const px = x * near, py = (y * Math.cos(pitch) - z * Math.sin(pitch)) * near;
        box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py);
      });
    });
    const width = table.clientWidth, height = table.clientHeight, foot = rest.foot;
    const fit = Math.min((width - rest.side * 2) / (box[2] - box[0]), (height - foot - 14) / (box[3] - box[1])) * view.zoom;
    const reach = [(view.zoom - 1) * width / 2, (view.zoom - 1) * height / 2];
    view.x = clamp(view.x, -reach[0], reach[0]);
    view.y = clamp(view.y, -reach[1], reach[1]);
    scene.style.perspective = depth + 'px';
    scene.style.transform = 'translate(' + (view.x - fit * (box[0] + box[2]) / 2) + 'px,' + (view.y - (foot - 14) / 2 * view.zoom - fit * (box[1] + box[3]) / 2) + 'px) scale(' + fit + ')';
    board.style.setProperty('--ex', (Math.tan(pitch) * Math.sin(yaw)).toFixed(4));
    board.style.setProperty('--ey', (Math.tan(pitch) * Math.cos(yaw)).toFixed(4));
    board.style.transform = 'rotateX(' + view.pitch + 'deg) rotateZ(' + view.yaw + 'deg)';
    const still = moving || (view.zoom === 1 && view.yaw === rest.yaw && view.pitch === rest.pitch);
    reset.hidden = still;
    if (!still && hint.textContent === tip) hint.textContent = tip = '';
  }

  function swing(time) {
    cancelAnimationFrame(moving);
    const from = Object.assign({}, view), began = performance.now();
    const step = function (now) {
      const part = calm.matches || !time ? 1 : clamp((now - began) / time, 0, 1), ease = 1 - (1 - part) ** 3;
      ['pitch', 'yaw', 'zoom', 'x', 'y'].forEach(function (key) {
        const to = { pitch: rest.pitch, yaw: rest.yaw, zoom: 1, x: 0, y: 0 }[key];
        view[key] = part === 1 ? to : from[key] + (to - from[key]) * ease;
      });
      moving = part < 1 && table.isConnected ? requestAnimationFrame(step) : 0;
      look();
    };
    step(began);
  }

  function zoomAt(factor, x, y) {
    const zoom = clamp(view.zoom * factor, 1, ZOOM), change = zoom / view.zoom;
    const at = [x - table.clientWidth / 2, y - table.clientHeight / 2];
    view.x = at[0] - (at[0] - view.x) * change;
    view.y = at[1] - (at[1] - view.y) * change;
    view.zoom = zoom;
    look();
  }

  // Dragging turns the board, or moves it when zoomed in. A drag that starts on a space does not open it.
  const fingers = new Map();
  let travelled = 0;
  const placeOf = function (event) { const area = table.getBoundingClientRect(); return [event.clientX - area.left, event.clientY - area.top]; };
  table.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    if (!fingers.size) travelled = 0;
    fingers.set(event.pointerId, placeOf(event));
  });
  table.addEventListener('pointermove', function (event) {
    const last = fingers.get(event.pointerId);
    if (!last) return;
    const at = placeOf(event), dx = at[0] - last[0], dy = at[1] - last[1];
    travelled += Math.hypot(dx, dy);
    fingers.set(event.pointerId, at);
    if (travelled < 6) return;
    if (!table.hasPointerCapture(event.pointerId)) table.setPointerCapture(event.pointerId);
    table.classList.add('held');
    cancelAnimationFrame(moving);
    moving = 0;
    const other = [...fingers].find(function (entry) { return entry[0] !== event.pointerId; });
    if (other) {
      const before = Math.hypot(last[0] - other[1][0], last[1] - other[1][1]), after = Math.hypot(at[0] - other[1][0], at[1] - other[1][1]);
      return zoomAt(after / Math.max(before, 1), (at[0] + other[1][0]) / 2, (at[1] + other[1][1]) / 2);
    }
    if (view.zoom > 1.02) {
      view.x += dx;
      view.y += dy;
    } else {
      view.yaw = clamp(view.yaw - dx * .25, -YAW, YAW);
      view.pitch = clamp(view.pitch - dy * .2, PITCH[0], PITCH[1]);
    }
    look();
  });
  ['pointerup', 'pointercancel'].forEach(function (name) {
    table.addEventListener(name, function (event) {
      fingers.delete(event.pointerId);
      if (!fingers.size) table.classList.remove('held');
    });
  });
  table.addEventListener('click', function (event) {
    if (travelled >= 6 && event.detail) { event.preventDefault(); event.stopPropagation(); }
  }, true);
  table.addEventListener('dragstart', function (event) { event.preventDefault(); });
  table.addEventListener('wheel', function (event) {
    event.preventDefault();
    const at = placeOf(event);
    zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? .01 : .0015)), at[0], at[1]);
  }, { passive: false });
  // The space under the pointer is named in full size beside the buttons.
  ['pointerover', 'focusin'].forEach(function (name) {
    table.addEventListener(name, function (event) {
      const space = event.target.closest('a.square');
      hint.classList.toggle('named', Boolean(space));
      hint.textContent = space ? [...space.querySelectorAll('strong, small')].map(function (part) { return part.textContent; }).join(' · ') : tip;
    });
  });
  table.querySelector('.roll').addEventListener('click', roll);
  reset.addEventListener('click', function () { swing(500); });

  // A phone's long board is seen from higher up, so its far end stays readable.
  function set() {
    const shape = face.dataset.shape;
    rest = {
      phone: { pitch: 30, yaw: 0, depth: 3000, side: 8, foot: 60 },
      tall: { pitch: 42, yaw: 7, depth: 3200, side: 16, foot: 64 },
      wide: { pitch: 50, yaw: 11, depth: 3200, side: 20, foot: 54 }
    }[shape];
    build();
    if (started) {
      dice.forEach(function (die, i) { land(i, true); place(die, 1); });
      cancelAnimationFrame(rolling);
      swing(0);
      return;
    }
    started = true;
    table.classList.add('ready');
    swing(1500);
    roll();
  }

  let shape = '';
  new ResizeObserver(function () {
    if (!started) return;
    if (shape !== face.dataset.shape) { shape = face.dataset.shape; set(); } else look();
  }).observe(table);
  // The raised letters are measured, so the scene waits for their font.
  const font = document.fonts.load('600 40px Fredoka', 'A').catch(function () {});
  font.then(function () { shape = face.dataset.shape; set(); });
}
