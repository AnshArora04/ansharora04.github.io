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
  const spaces = siteConfig.board.map(function (space) {
    if (!space.title) return el('div', { class: 'square empty' });
    const link = space.chance ? own[Math.floor(Math.random() * own.length)].link : space.link;
    const attrs = { class: 'square ' + (space.corner ? 'corner' : space.group || 'plain') + (space.token ? ' go' : ''), href: link };
    if (/^https:/.test(link)) Object.assign(attrs, { target: '_blank', rel: 'noopener' });
    const title = el('strong', {}, space.title), note = space.note ? el('small', {}, space.note) : null;
    const node = el('a', attrs, space.big ? el('b', {}, space.big) : null, space.corner ? [note, title] : [title, note]);
    if (space.houses) node.dataset.houses = space.houses;
    if (space.icon) node.insertAdjacentHTML('afterbegin', '<svg class="icon" aria-hidden="true"><use href="img/icons.svg#' + space.icon + '"/></svg>');
    return node;
  });
  board.prepend(...spaces);

  // A square on a wide screen, seven columns on a tall one, four on a phone.
  const phone = matchMedia('(max-width: 640px)'), tall = matchMedia('(max-aspect-ratio: 1/1)');
  const arrange = function () {
    // A phone has room for every other empty space.
    let blanks = 0;
    const used = spaces.filter(function (node) {
      node.hidden = phone.matches && node.classList.contains('empty') && blanks++ % 2 === 1;
      return !node.hidden;
    });
    const both = (used.length + 4) / 2;
    const columns = phone.matches ? 4 : tall.matches ? 7 : Math.ceil(both / 2), rows = both - columns;
    const tracks = function (count, size) { return phone.matches ? 'repeat(' + count + ', ' + size + 'px)' : '146px repeat(' + (count - 2) + ', 100px) 146px'; };
    board.style.gridTemplate = tracks(rows, 94) + ' / ' + tracks(columns, 138);
    board.dataset.shape = phone.matches ? 'phone' : tall.matches ? 'tall' : 'wide';

    const edge = [];
    for (let x = columns; x > 1; x--) edge.push([x, rows, 'bottom']);
    for (let y = rows; y > 1; y--) edge.push([1, y, 'left']);
    for (let x = 1; x < columns; x++) edge.push([x, 1, 'top']);
    for (let y = 1; y < rows; y++) edge.push([columns, y, 'right']);
    const isCorner = function (spot) { return (spot[0] === 1 || spot[0] === columns) && (spot[1] === 1 || spot[1] === rows); };
    const corners = edge.filter(isCorner), sides = edge.filter(function (spot) { return !isCorner(spot); });
    used.forEach(function (node) {
      const spot = (node.classList.contains('corner') ? corners : sides).shift();
      node.style.gridArea = spot[1] + ' / ' + spot[0];
      node.dataset.edge = spot[2];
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
