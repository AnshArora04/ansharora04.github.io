// Builds the cards and the menu of countries from config.js.
document.addEventListener('DOMContentLoaded', function () {
  populateBoard();
  populateAbout();
  populateProjects();
  populateTimeline('work', 'experience', 'Roles');
  populateTimeline('skill', 'experience', 'Skills & tools');
  populateTimeline('education', 'education', 'School');
  populateTimeline('certification', 'education', 'Certifications & exams');
  populateInterests();
  populateTravel();
  populateWriting();
  populatePath();

  markCurrent();
  // Going back or reloading, the browser returns to where the visitor was.
  const visit = performance.getEntriesByType('navigation')[0];
  if (!location.hash && (!visit || visit.type === 'navigate')) land();
  window.addEventListener('hashchange', markCurrent);
});

// One element. Strings become text, so config.js needs no HTML escapes; null children are left out.
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(function ([name, value]) { node.setAttribute(name, value); });
  node.append(...children.flat().filter(function (child) { return child != null; }));
  return node;
}

function icon(name, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  Object.entries(attrs || {}).forEach(function ([key, value]) { node.setAttribute(key, value); });
  node.innerHTML = '<use href="img/icons.svg#' + name + '"/>';
  return node;
}

// The colour band a link has on the board, if any.
function groupOf(link) {
  const kind = (link || '').match(/\b(project|work|skill|experience|education|certification)/);
  return kind && { project: 'projects', work: 'experience', skill: 'experience', certification: 'education' }[kind[1]] || kind && kind[1];
}

// A title deed: a band in the colour of its group, with the houses its space has on the board.
// The back holds the courses, or the tags when the front has no room for them.
function card(id, title, lines, content) {
  const space = siteConfig.board.find(function (item) { return item.houses && item.link.endsWith('#' + id); });
  const houses = space ? space.houses : 0;
  const button = function (label) { return el('button', { type: 'button', class: 'button turn' }, label); };
  const over = button(content.courses ? 'Relevant courses' : 'Tools used'), again = button('Turn back');
  const row = el('div', { class: 'buttons' }, content.buttons || [], over);
  const front = el('div', { class: 'front' },
    el('header', {},
      houses ? el('div', { class: 'built' }, Array.from({ length: houses > 4 ? 1 : houses }, function () { return icon(houses > 4 ? 'hotel' : 'house', { 'aria-hidden': 'true' }); })) : null,
      el('h2', {}, title),
      lines.filter(Boolean).map(function (line) { return el('p', {}, line); })),
    el('div', { class: 'pad' }, content.text, chips(content.tags), row));
  const back = el('div', { class: 'back' },
    el('header', {}, el('h2', {}, title)),
    el('div', { class: 'pad' }, content.courses ? courseList(content.courses) : null, el('div', { class: 'buttons' }, again)));
  const node = el('section', { class: 'card ' + (groupOf(id) || 'plain'), id: id, 'aria-label': title }, el('div', { class: 'sheet' }, front, back));

  const turn = function (turned) {
    node.classList.toggle('turned', turned);
    front.inert = turned;
    back.inert = !turned;
  };
  over.addEventListener('click', function () { turn(true); again.focus({ preventScroll: true }); });
  again.addEventListener('click', function () { turn(false); over.focus({ preventScroll: true }); });
  turn(false);
  return node;
}

// Cards keep the shape of a real title deed, so the text has to fit the card: as many next to each other as can show all
// of it, in the largest size that does. Where even one card is too narrow, the tags move to its back.
function fitCards(stack, most) {
  const cards = [...stack.children].map(function (node) {
    const [front, back] = node.querySelectorAll('.pad');
    return { front: front, back: back, tags: node.querySelector('.chips'), over: node.querySelector('.front .turn'), courses: node.querySelector('.courses') };
  });
  const bands = [...stack.querySelectorAll('.front header')];
  // Every band is as tall as the one with the most text, and those of skills as tall as those of the roles beside them.
  const beside = stack.querySelector('.skills') ? [...stack.closest('.deeds').querySelectorAll('.stack:not(:has(.skills)) .front header')] : [];
  const level = function () {
    stack.style.removeProperty('--band-height');
    stack.style.setProperty('--band-height', Math.max(...bands.concat(beside).map(function (band) { return band.offsetHeight; })) + 'px');
  };
  const full = function (pad) { return pad.scrollHeight > pad.clientHeight + 1; };
  const small = stack.classList.contains('small'), gap = small ? 14 : 20;
  // The largest of the sizes at which every text fits, or the smallest one.
  const grow = function (node, pads, from, to) {
    for (let size = from; size >= to; size -= .5) {
      node.style.setProperty('--text', size + 'px');
      if (node === stack) level();
      if (!pads.some(full)) return true;
    }
    return false;
  };
  const offer = function (item, turns) {
    item.over.hidden = !turns;
    item.front.lastChild.hidden = !turns && item.front.lastChild.childElementCount === 1;
  };
  // Text starts at the same height on every card: logos take the height of the lowest one.
  const align = function () {
    const lowest = function (nodes, property) {
      return Math.min(...nodes.map(function (node) { return parseFloat(getComputedStyle(node)[property]); }));
    };
    const logos = [...stack.querySelectorAll('.logo')];
    if (small) stack.style.setProperty('--start', lowest(cards.map(function (item) { return item.front.firstElementChild; }), 'marginTop') + 'px');
    else if (logos.length) stack.style.setProperty('--logo', lowest(logos, 'height') + 'px');
  };
  const fit = function () {
    stack.style.removeProperty('--start');
    stack.style.removeProperty('--logo');
    cards.forEach(function (item) {
      if (item.tags) item.front.insertBefore(item.tags, item.front.lastChild);
      offer(item, item.courses);
    });
    const fronts = cards.map(function (item) { return item.front; });
    const largest = small ? 14 : 15.5;
    let columns = Math.max(1, Math.min(most || 4, Math.floor((stack.clientWidth + gap) / ((small ? 150 : 290) + gap)))), fits;
    do {
      stack.style.setProperty('--columns', columns);
      fits = grow(stack, fronts, largest, small ? 12 : 13);
    } while (!fits && --columns);
    if (!fits) {
      cards.forEach(function (item) {
        if (!item.tags || !full(item.front)) return;
        item.back.prepend(item.tags);
        offer(item, true);
      });
      grow(stack, fronts, largest, 12);
    }
    align();
    cards.forEach(function (item) {
      if (item.courses) item.courses.classList.remove('long');
      if (!grow(item.back, [item.back], 14, 11.5) && item.courses) {
        item.back.style.setProperty('--text', '12.5px');
        item.courses.classList.add('long');
      }
    });
  };
  let width = 0;
  new ResizeObserver(function () {
    if (stack.clientWidth === width) return;
    width = stack.clientWidth;
    fit();
  }).observe(stack);
  document.fonts.ready.then(fit);
  fit();
}

function chips(tags) {
  return tags ? el('div', { class: 'chips' }, tags.map(function (tag) { return el('span', { class: 'chip' }, tag); })) : null;
}

// **Two stars** around words make them bold.
// Words between **two stars** become bold.
function rich(text) {
  return text.split('**').map(function (part, i) { return i % 2 ? el('strong', {}, part) : part; });
}

function bullets(lines) {
  return el('ul', {}, lines.map(function (line) { return el('li', {}, rich(line)); }));
}

function skillList(groups) {
  return el('div', { class: 'skills' }, groups.map(function (item) { return el('div', {}, el('h3', {}, item.group), el('p', {}, item.names.join(', '))); }));
}

function courseList(courses) {
  return el('div', { class: 'courses' }, courses.map(function (course) { return el('div', {}, el('h3', {}, course.group), bullets(course.names)); }));
}

function populateBoard() {
  const board = document.getElementById('board');
  if (!board) return;

  const own = siteConfig.board.filter(function (space) { return space.link && !/^(https|mailto):|\.pdf$/.test(space.link); });
  const empty = function () { return el('div', { class: 'square empty' }); };
  const spaces = siteConfig.board.map(function (space) {
    if (!space.title) return empty();
    const link = space.chance ? own[Math.floor(Math.random() * own.length)].link : space.link;
    const attrs = { class: 'square ' + (space.corner ? 'corner' : space.group || 'plain') + (space.token ? ' go' : ''), href: link };
    if (/^https:|\.pdf$/.test(link)) Object.assign(attrs, { target: '_blank', rel: 'noopener' });
    const title = el('strong', {}, space.title), note = space.note ? el('small', {}, space.note) : null;
    const node = el('a', attrs, space.big ? el('b', {}, space.big) : null, space.corner ? [note, title] : [title, note]);
    if (space.houses) node.dataset.houses = space.houses;
    if (space.phone === false) node.dataset.phone = 'no';
    return node;
  });
  const corners = spaces.filter(function (node) { return node.classList.contains('corner'); });
  const sides = corners.map(function (corner, i) { return spaces.slice(spaces.indexOf(corner) + 1, corners[i + 1] ? spaces.indexOf(corners[i + 1]) : undefined); });

  // Spreads the spaces of one side evenly over a number of places, with empty ones in between.
  const spread = function (side, count) {
    if (side.length === count) return side;
    const used = side.filter(function (node) { return !node.classList.contains('empty'); });
    const places = Array.from({ length: count }, empty);
    used.forEach(function (node, i) { places[Math.round((i + .5) * count / used.length - .5)] = node; });
    return places;
  };

  // As listed on a wide screen, narrower and longer on a tall one, and as small as the fullest sides allow on a phone.
  const phone = matchMedia('(max-width: 640px)'), tall = matchMedia('(max-aspect-ratio: 1/1)');
  const arrange = function () {
    const shown = sides.map(function (side) {
      return phone.matches ? side.filter(function (node) { return !node.classList.contains('empty') && !node.dataset.phone; }) : side;
    });
    const across = Math.max(shown[0].length, shown[2].length), along = Math.max(shown[1].length, shown[3].length);
    const narrower = tall.matches && !phone.matches ? 2 : 0;
    const columns = across - narrower + 2, rows = along + narrower + 2;
    const tracks = function (count, end, size) { return end + 'px repeat(' + (count - 2) + ', ' + size + 'px) ' + end + 'px'; };
    board.style.gridTemplate = phone.matches ? tracks(rows, 180, 156) + ' / ' + tracks(columns, 148, 112) : tracks(rows, 152, 100) + ' / ' + tracks(columns, 152, 100);
    board.dataset.shape = phone.matches ? 'phone' : tall.matches ? 'tall' : 'wide';

    board.querySelectorAll('.square').forEach(function (node) { node.remove(); });
    const filled = shown.flatMap(function (side, i) { return [corners[i], ...spread(side, (i % 2 ? rows : columns) - 2)]; });
    board.prepend(...filled);
    const edge = [];
    for (let x = columns; x > 1; x--) edge.push([x, rows, 'bottom']);
    for (let y = rows; y > 1; y--) edge.push([1, y, 'left']);
    for (let x = 1; x < columns; x++) edge.push([x, 1, 'top']);
    for (let y = 1; y < rows; y++) edge.push([columns, y, 'right']);
    filled.forEach(function (node, i) {
      node.style.gridArea = edge[i][1] + ' / ' + edge[i][0];
      node.dataset.edge = edge[i][2];
    });
  };
  phone.addEventListener('change', arrange);
  tall.addEventListener('change', arrange);
  arrange();
  createScene(document.getElementById('table'));
}

function populateAbout() {
  const container = document.getElementById('about-container');
  if (!container) return;

  siteConfig.about.forEach(function (tile) {
    const classes = ['tile', tile.size || (tile.title.length < 9 ? 'short' : null), tile.blue ? 'blue' : groupOf(tile.link)].filter(Boolean).join(' ');
    const node = el(tile.link ? 'a' : 'div', tile.link ? { class: classes, href: tile.link } : { class: classes },
      el('p', {}, tile.label),
      el('h2', {}, tile.title),
      el('p', {}, tile.note));
    if (tile.art) node.insertAdjacentHTML('beforeend', '<svg class="art" aria-hidden="true"><use href="img/icons.svg#' + tile.art + '"/></svg>');
    container.append(node);
  });
}

function populateProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  siteConfig.projects.forEach(function (project, i) {
    const id = 'project-' + (i + 1);
    const links = (project.links || []).map(function (item) {
      return el('a', { class: 'button', href: item.url, target: '_blank', rel: 'noopener' }, item.label);
    });
    const downloads = (project.downloads || []).map(function (item) {
      return el('a', { class: 'button', href: item.file, download: '' }, item.label);
    });
    container.append(card(id, project.title, [project.date], { text: [logo(project), el('p', {}, rich(project.description))], tags: project.tags, buttons: links.concat(downloads) }));
  });
  fitCards(container);
}

// Most logos repeat a name on the card, so screen readers skip them; logoName is for one that does not.
function logo(entry) {
  if (!entry.logo) return null;
  return el('div', { class: entry.logoDark ? 'logo' : 'logo on-white' }, [entry.logo, entry.logoDark || entry.logo].map(function (src) { return el('img', { src: src, alt: entry.logoName || '' }); }));
}

// The entries of one type, on the given page, under a heading if there is one.
function populateTimeline(type, page, heading) {
  const container = document.getElementById(page + '-container');
  if (!container) return;

  const entries = siteConfig.timeline.filter(function (entry) { return entry.type === type; });
  const small = !entries.some(function (entry) { return entry.points || entry.groups; });
  const deeds = el('div', { class: small ? 'stack small' : 'stack' });
  container.append(el('section', {}, el('h2', { class: 'group' }, heading), deeds));
  entries.forEach(function (entry, i) {
    const id = type + '-' + (i + 1);
    const place = [entry.organization, entry.location].filter(Boolean).join(' · ');
    deeds.append(card(id, entry.role, entry.points ? [place, entry.date] : [],
      { text: entry.groups ? [skillList(entry.groups)] : entry.points ? [logo(entry), bullets(entry.points)] : place ? [logo(entry), el('p', {}, place), el('p', { class: 'muted' }, entry.date)] : [], tags: entry.tags, courses: entry.courses }));
  });
  fitCards(deeds, small ? 4 : 3);
}

function populateInterests() {
  const container = document.getElementById('interests-container');
  if (!container) return;

  siteConfig.interests.forEach(function (interest, i) {
    const id = 'interest-' + (i + 1);
    container.append(el('section', { class: 'tile', id: id }, el('h2', {}, interest.title), el('p', {}, interest.description)));
  });
}

function populateTravel() {
  const container = document.getElementById('globe');
  if (!container) return;

  const items = siteConfig.travel.map(function (trip, i) {
    const item = el('li', {}, el('a', { class: 'item plain', href: '#country-' + (i + 1) }, el('span', {}, trip.country)));
    if (trip.places.length) item.append(el('ul', { class: 'inner' }, trip.places.map(function (place) { return el('li', {}, place.name); })));
    return item;
  });
  document.getElementById('side').append(el('ul', {}, items));
  createGlobe(container, siteConfig.travel);
}

function populateWriting() {
  const container = document.getElementById('writing-container');
  if (!container || !siteConfig.writing.length) return;

  document.querySelector('.coming-soon').hidden = true;

  siteConfig.writing.forEach(function (post, i) {
    const id = 'post-' + (i + 1);
    container.append(card(id, post.title, [post.date], {
      text: el('p', {}, post.excerpt),
      buttons: [el('a', { class: 'button', href: post.link, 'aria-label': 'Read ' + post.title }, 'Read')]
    }));
  });
  fitCards(container);
}

// The pages as a strip of the board, in the order they come after GO, with a die that moves the piece along it.
function populatePath() {
  const main = document.querySelector('.body > main');
  if (!main) return;

  const order = ['About', 'Education', 'Travel', 'Experience', 'Interests', 'Projects', 'Blog'];
  const pages = order.map(function (name) { return document.querySelector('.top > [aria-label="' + name + '"]'); });
  const spaces = pages.map(function (page, i) {
    const name = order[i];
    const attrs = { class: 'space ' + (groupOf(name.toLowerCase()) || 'plain'), href: page.getAttribute('href') };
    if (page.hasAttribute('aria-current')) attrs['aria-current'] = 'page';
    return el('a', attrs, i ? null : el('b', {}, 'GO'), el('strong', {}, name));
  });
  const pips = [[5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
  const die = el('i', { 'aria-hidden': 'true' });
  const show = function (count) {
    die.replaceChildren(...pips[count - 1].map(function (at) { return el('span', { style: 'grid-area:' + Math.ceil(at / 3) + '/' + ((at - 1) % 3 + 1) }); }));
  };
  const roll = el('button', { type: 'button', class: 'throw' }, die, el('strong', {}, 'Roll'));
  const piece = el('div', { class: 'piece', 'aria-hidden': 'true' });
  piece.innerHTML = '<svg viewBox="0 0 100 100"><path d="M30 70 68 32M40 32h28v28"/></svg>';
  const path = el('nav', { class: 'path', 'aria-label': 'Next space' }, spaces, roll);
  main.append(path);

  let here;
  const home = function () {
    here = spaces.findIndex(function (space) { return space.hasAttribute('aria-current'); });
    spaces[here].append(piece);
  };
  const hop = function () {
    const from = piece.getBoundingClientRect();
    here = (here + 1) % spaces.length;
    spaces[here].append(piece);
    const to = piece.getBoundingClientRect(), scale = to.width / piece.offsetWidth, x = (from.left - to.left) / scale, y = (from.top - to.top) / scale;
    return piece.animate([{ translate: x + 'px ' + y + 'px' }, { translate: x / 2 + 'px ' + (Math.min(y, 0) - 26) + 'px' }, { translate: '0 0' }], { duration: 240, easing: 'ease-in-out' }).finished;
  };
  home();
  show(5);

  const wait = function (time) { return new Promise(function (done) { setTimeout(done, time); }); };
  roll.addEventListener('click', async function () {
    const count = 1 + Math.floor(Math.random() * 6), goal = spaces[(here + count) % spaces.length];
    roll.disabled = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      roll.classList.add('rolling');
      for (let i = 0; i < 7; i++) { show(1 + (i * 2 + count) % 6); await wait(70); }
      roll.classList.remove('rolling');
      show(count);
      await wait(250);
      for (let i = 0; i < count; i++) await hop();
      await wait(150);
    }
    if (path.isConnected) goal.click();
  });
  // Coming back with the browser's back button finds the piece on its own page again.
  addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    home();
    roll.disabled = false;
  });
}

// Opens a page just below its top bar, which is one scroll up. The board stays as it is.
function land() {
  scrollTo(0, document.querySelector('.body') ? document.querySelector('.top').offsetHeight : 0);
}

// A link to a card, such as a space on the board, scrolls to it and marks it.
// The cards arrive after the browser looked for the #hash, so the first scroll happens here.
function markCurrent() {
  document.querySelectorAll('.card, .tile').forEach(function (node) {
    const here = Boolean(node.id) && location.hash === '#' + node.id;
    node.classList.toggle('chosen', here);
    if (here) node.scrollIntoView();
  });
  document.querySelectorAll('.side .item').forEach(function (item) {
    if (item.hash === location.hash) item.setAttribute('aria-current', 'location'); else item.removeAttribute('aria-current');
  });
}
