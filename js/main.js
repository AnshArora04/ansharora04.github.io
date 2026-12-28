// Builds the cards and the side menu of a page from config.js.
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

  markCurrent();
  window.addEventListener('hashchange', markCurrent);
});

// One element. Strings become text, so config.js needs no HTML escapes; null children are left out.
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(function ([name, value]) { node.setAttribute(name, value); });
  node.append(...children.flat().filter(function (child) { return child != null; }));
  return node;
}

function card(id, title, sub, chips, ...body) {
  return el('section', { class: 'card', id: id, 'aria-label': title },
    el('header', {},
      el('div', {}, el('h2', {}, title), sub ? el('p', {}, sub) : null),
      chips.length ? el('div', { class: 'chips' }, chips.map(function (chip) { return el('span', { class: 'chip' }, chip); })) : null),
    body.some(Boolean) ? el('div', { class: 'pad' }, ...body) : null);
}

function bullets(lines) {
  return el('ul', {}, lines.map(function (line) { return el('li', {}, line); }));
}

function courseList(courses) {
  return el('details', { class: 'courses' },
    el('summary', { class: 'button' }, 'Relevant courses'),
    courses.map(function (course) { return el('div', {}, el('h3', {}, course.group), bullets(course.names)); }));
}

function menuItem(id, title, note) {
  return el('li', {}, el('a', { class: 'item', href: '#' + id }, el('span', {}, title), note ? el('small', {}, note) : null));
}

function populateBoard() {
  const board = document.getElementById('board');
  if (!board) return;

  const own = siteConfig.board.filter(function (space) { return space.link && !/^(https|mailto):/.test(space.link); });
  const empty = function () { return el('div', { class: 'square empty' }); };
  const spaces = siteConfig.board.map(function (space) {
    if (!space.title) return empty();
    const link = space.chance ? own[Math.floor(Math.random() * own.length)].link : space.link;
    const attrs = { class: 'square ' + (space.corner ? 'corner' : space.group || 'plain') + (space.token ? ' go' : ''), href: link };
    if (/^https:/.test(link)) Object.assign(attrs, { target: '_blank', rel: 'noopener' });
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
    const classes = ['tile', tile.size, tile.blue ? 'blue' : null].filter(Boolean).join(' ');
    const node = el(tile.link ? 'a' : 'div', tile.link ? { class: classes, href: tile.link } : { class: classes },
      el('p', {}, tile.label),
      el('h2', tile.number ? { class: 'number' } : {}, tile.number || tile.title),
      el('p', {}, tile.note));
    if (tile.art) node.insertAdjacentHTML('beforeend', '<svg class="art" aria-hidden="true"><use href="img/icons.svg#' + tile.art + '"/></svg>');
    container.append(node);
  });
}

function populateProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  const items = siteConfig.projects.map(function (project, i) {
    const id = 'project-' + (i + 1);
    const links = (project.links || []).map(function (item) {
      return el('a', { class: 'button', href: item.url, target: '_blank', rel: 'noopener' }, item.label);
    });
    const downloads = (project.downloads || []).map(function (item) {
      return el('a', { class: 'button', href: item.file, download: '' }, item.label);
    });
    const buttons = links.concat(downloads);
    container.append(card(id, project.title, project.date, project.tags || [],
      el('p', {}, project.description),
      buttons.length ? el('div', { class: 'buttons' }, buttons) : null));
    return menuItem(id, project.title);
  });
  document.getElementById('side').append(el('ul', {}, items));
}

// The entries of one type, on the given page, under a heading if there is one.
function populateTimeline(type, page, heading) {
  const container = document.getElementById(page + '-container');
  if (!container) return;

  const entries = siteConfig.timeline.filter(function (entry) { return entry.type === type; });
  if (heading) container.append(el('h2', { class: 'group' }, heading));
  const items = entries.map(function (entry, i) {
    const id = type + '-' + (i + 1);
    container.append(card(id, entry.role, [entry.organization, entry.location].filter(Boolean).join(' · '), entry.tags || [entry.date],
      entry.points ? bullets(entry.points) : null,
      entry.courses ? courseList(entry.courses) : null));
    return menuItem(id, entry.role);
  });
  document.getElementById('side').append(...(heading ? [el('p', { class: 'group' }, heading)] : []), el('ul', {}, items));
}

function populateInterests() {
  const container = document.getElementById('interests-container');
  if (!container) return;

  const items = siteConfig.interests.map(function (interest, i) {
    const id = 'interest-' + (i + 1);
    container.append(card(id, interest.title, null, [], interest.description ? el('p', {}, interest.description) : null));
    return menuItem(id, interest.title);
  });
  document.getElementById('side').append(el('ul', {}, items));
}

function populateTravel() {
  const container = document.getElementById('globe');
  if (!container) return;

  const items = siteConfig.travel.map(function (trip, i) {
    const item = menuItem('country-' + (i + 1), trip.country);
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

  const items = siteConfig.writing.map(function (post, i) {
    const id = 'post-' + (i + 1);
    container.append(card(id, post.title, null, [post.date],
      el('p', {}, post.excerpt),
      el('a', { class: 'button', href: post.link, 'aria-label': 'Read ' + post.title }, 'Read')));
    return menuItem(id, post.title);
  });
  document.getElementById('side').append(el('ul', {}, items));
}

// The cards arrive after the browser looked for the #hash, so the first scroll happens here.
function markCurrent() {
  document.querySelectorAll('.side .item').forEach(function (item) {
    const here = item.hash === location.hash;
    if (here) {
      item.setAttribute('aria-current', 'location');
      const target = document.getElementById(item.hash.slice(1));
      if (target) target.scrollIntoView();
    } else {
      item.removeAttribute('aria-current');
    }
  });
}
