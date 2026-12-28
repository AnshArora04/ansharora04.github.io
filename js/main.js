// Builds the cards and the side menu of a page from config.js.
document.addEventListener('DOMContentLoaded', function () {
  populateProjects();
  populateTimeline();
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
    el('div', { class: 'pad' }, ...body));
}

function menuItem(id, title, note) {
  return el('li', {}, el('a', { class: 'item', href: '#' + id }, el('span', {}, title), note ? el('small', {}, note) : null));
}

function populateProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  const items = siteConfig.projects.map(function (project, i) {
    const id = 'project-' + (i + 1);
    container.append(card(id, project.title, null, project.tags || [],
      el('p', {}, project.description),
      project.link ? el('a', { class: 'button', href: project.link, target: '_blank', rel: 'noopener' }, 'View project') : null));
    return menuItem(id, project.title);
  });
  document.getElementById('side').append(el('ul', {}, items));
}

function populateTimeline() {
  const container = document.getElementById('experience-container');
  if (!container) return;

  const groups = { work: [], education: [] };
  siteConfig.timeline.forEach(function (entry, i) {
    const id = 'experience-' + (i + 1);
    container.append(card(id, entry.role, entry.organization + ' · ' + entry.location, [entry.date],
      entry.points ? el('ul', {}, entry.points.map(function (point) { return el('li', {}, point); })) : null));
    groups[entry.type].push(menuItem(id, entry.role));
  });

  [['Work', groups.work], ['Education', groups.education]].forEach(function ([label, items]) {
    if (!items.length) return;
    document.getElementById('side').append(
      el('details', { class: 'group', open: '' }, el('summary', {}, label, el('small', {}, String(items.length))), el('ul', {}, items)));
  });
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
      document.getElementById(item.hash.slice(1)).scrollIntoView();
    } else {
      item.removeAttribute('aria-current');
    }
  });
}
