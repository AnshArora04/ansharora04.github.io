// The globe on the Travel page. Visited countries are white; #country-N flies to the Nth one.
// Its states, provinces or regions come from js/lib/regions/, one file per country, loaded when it is opened.
const regionMaps = {};

function createGlobe(panel, trips) {
  const FULL_ZOOM = 80;
  const DEGREES = 180 / Math.PI;
  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const title = panel.querySelector('h2');
  const note = panel.querySelector('p');
  const tip = panel.querySelector('.tip');
  const labels = panel.querySelector('.places');
  const names = panel.querySelector('.regions');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const projection = d3.geoOrthographic();
  const path = d3.geoPath(projection, context);
  const probe = document.createElement('canvas').getContext('2d');

  const shapes = topojson.feature(worldMap, worldMap.objects.countries).features.map(function (shape) {
    const middle = d3.geoCentroid(shape);
    return { name: shape.properties.name, shape: shape, middle: middle, reach: reachOf(points(shape), middle), fill: partsOf(shape.geometry), edge: edgesOf(shape.geometry) };
  });
  const visited = trips.map(function (trip) {
    const found = shapes.find(function (country) { return country.name === trip.country; });
    if (!found) console.warn('Travel: no country called "' + trip.country + '" on the map. The names are in js/lib/world.js.');
    return found ? Object.assign(found, { places: trip.places || [] }) : null;
  });
  const shown = visited.filter(Boolean);
  const borders = partsOf(topojson.mesh(worldMap, worldMap.objects.countries));

  const home = { middle: shown.length ? d3.geoCentroid({ type: 'MultiPoint', coordinates: shown.map(function (country) { return country.middle; }) }) : [0, 20], zoom: 1, dim: 0 };
  let view = Object.assign({}, home);
  let current = null;
  let detailed = null, over = null;
  let width = 0, height = 0, radius = 0;
  let flight = 0, queued = 0;
  const fingers = new Map();

  // --- Geometry ---
  function points(shape) {
    const parts = shape.geometry.type === 'Polygon' ? [shape.geometry.coordinates] : shape.geometry.coordinates;
    return parts.flat(2);
  }

  function reachOf(list, middle) {
    return list.reduce(function (most, point) { return Math.max(most, d3.geoDistance(middle, point)); }, 0);
  }

  // Splits a shape into its polygons or lines, so that each can be skipped when it is out of view.
  function partsOf(geometry) {
    const solid = geometry.type.endsWith('Polygon');
    const list = geometry.type.startsWith('Multi') ? geometry.coordinates : [geometry.coordinates];
    return list.map(function (item) {
      const rings = solid ? item : [item], middle = d3.geoCentroid({ type: 'MultiPoint', coordinates: rings[0] });
      return { solid: solid, rings: rings, middle: middle, reach: reachOf(rings[0], middle), levels: {} };
    });
  }

  // The rings as lines, without the seam where the map data is cut at the date line.
  function edgesOf(geometry) {
    const lines = [];
    (geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()).forEach(function (ring) {
      let line = [ring[0]];
      for (let i = 1; i < ring.length; i++) {
        if (Math.abs(ring[i][0]) > 179.99 && Math.abs(ring[i - 1][0]) > 179.99) {
          lines.push(line);
          line = [];
        }
        line.push(ring[i]);
      }
      lines.push(line);
    });
    return partsOf({ type: 'MultiLineString', coordinates: lines.filter(function (line) { return line.length > 1; }) });
  }

  // The parts in view, without points too close together to see at this zoom.
  function inView(parts) {
    const scale = radius * view.zoom, moving = panel.classList.contains('moving') || fingers.size;
    const sight = Math.asin(Math.min(1, Math.hypot(width, height) / 2 / scale));
    const level = Math.floor(Math.log2((moving ? 2.4 : 1) * DEGREES / scale));
    const kept = parts.filter(function (part) {
      return d3.geoDistance(part.middle, view.middle) < part.reach + sight;
    }).map(function (part) { return part.levels[level] || (part.levels[level] = thin(part, 2 ** level)); });
    return { type: parts[0] && parts[0].solid ? 'MultiPolygon' : 'MultiLineString', coordinates: kept.flat() };
  }

  function thin(part, gap) {
    const rings = part.rings.map(function (ring) {
      let last = ring[0];
      return ring.filter(function (point, i) {
        const keep = i === 0 || i === ring.length - 1 || Math.hypot(point[0] - last[0], point[1] - last[1]) > gap;
        if (keep) last = point;
        return keep;
      });
    });
    if (!part.solid) return rings;
    // A ring thinned to nothing can turn inside out, which would paint the whole globe.
    const whole = rings.filter(function (ring, i) {
      return ring.length > 3 && (i > 0 || d3.geoArea({ type: 'Polygon', coordinates: [ring] }) < 2 * Math.PI);
    });
    return whole[0] === rings[0] ? [whole] : [];
  }

  // What to fit on screen: the mainland, large parts near it, and every place visited.
  function frameOf(country) {
    const geometry = country.shape.geometry;
    const parts = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(function (rings) {
      const part = { type: 'Polygon', coordinates: rings };
      return { part: part, area: d3.geoArea(part), middle: d3.geoCentroid(part) };
    }).sort(function (a, b) { return b.area - a.area; });
    const near = parts.filter(function (item) {
      return item.area > parts[0].area * .05 && d3.geoDistance(item.middle, parts[0].middle) * DEGREES < 28;
    }).map(function (item) { return item.part; });
    const places = { type: 'MultiPoint', coordinates: country.places.map(function (place) { return [place.at[1], place.at[0]]; }) };
    return { type: 'GeometryCollection', geometries: near.concat(country.places.length ? [places] : []) };
  }

  function fit(country) {
    const frame = frameOf(country);
    const flat = d3.geoOrthographic().translate([0, 0]).scale(1000).precision(.1);
    const measure = d3.geoPath(flat).pointRadius(0);
    let middle = d3.geoCentroid(frame.geometries[0]), size = [1, 1];
    for (let i = 0; i < 4; i++) {
      flat.rotate([-middle[0], -middle[1]]);
      const box = measure.bounds(frame);
      size = [box[1][0] - box[0][0], box[1][1] - box[0][1]];
      middle = flat.invert([(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2]);
    }
    const scale = 1000 * Math.min((width - 64) / size[0], (height - 136) / size[1]);
    return { middle: middle, zoom: clamp(scale / radius, 1, FULL_ZOOM), dim: 1 };
  }

  // --- Regions ---
  function loadRegions(country) {
    if (country.regions || country.asked) return;
    country.asked = true;
    const file = country.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
    const script = el('script', { src: 'js/lib/regions/' + file + '.js' });
    script.onload = function () {
      const map = regionMaps[country.name], all = map.objects.regions, outline = topojson.merge(map, all.geometries);
      country.regions = {
        list: topojson.feature(map, all).features.filter(function (region) { return region.geometry && region.properties.name; }),
        lines: partsOf(topojson.mesh(map, all, function (a, b) { return a !== b; })),
        fill: partsOf(outline),
        edge: edgesOf(outline)
      };
      if (country !== current) return;
      showRegions();
      if (!panel.classList.contains('moving')) settle();
    };
    script.onerror = function () { country.asked = false; };
    document.head.append(script);
  }

  function showRegions() {
    over = null;
    names.replaceChildren(...(current && current.regions ? current.regions.list : []).map(function (region) {
      const item = el('span', {});
      item.region = region;
      item.point = region.properties.at;
      item.shift = 0;
      return item;
    }));
  }

  // Shows the names, or their short forms, that fit inside their region without covering a place.
  function arrangeRegions(taken) {
    const flat = d3.geoPath(projection);
    context.font = getComputedStyle(names).font;
    [...names.children].forEach(function (item) {
      const spot = spotOf(item.point), region = item.region.properties;
      item.textContent = '';
      if (!spot || spot[0] < 0 || spot[1] < 0 || spot[0] > width || spot[1] > height) return;
      const area = new Path2D(flat(item.region) || '');
      const gap = region.name.indexOf(' ', region.name.length / 2 - 4);
      const wrapped = gap > 0 ? region.name.slice(0, gap) + '\n' + region.name.slice(gap + 1) : '';
      [region.name, wrapped, region.short].filter(Boolean).some(function (text) {
        const lines = text.split('\n'), h = 7 * lines.length;
        const w = Math.max(...lines.map(function (line) { return context.measureText(line).width; })) / 2 + 2;
        return [0, -14, 14, -26, 26].some(function (shift) {
          const x = spot[0], y = spot[1] + shift, box = [x - w, y - h, x + w, y + h];
          const inside = [-1, -.5, 0, .5, 1].every(function (part) {
            return probe.isPointInPath(area, x + w * part, y - h) && probe.isPointInPath(area, x + w * part, y + h);
          });
          if (!inside || taken.some(function (other) { return box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]; })) return false;
          item.textContent = text;
          item.shift = shift;
          item.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
          return true;
        });
      });
    });
  }

  function regionAt(x, y) {
    if (!current || !current.regions || current.regions.list.length < 2) return null;
    const point = projection.invert([x, y]);
    return current.regions.list.find(function (region) { return d3.geoContains(region, point); }) || null;
  }

  function clamp(value, low, high) { return Math.min(high, Math.max(low, value)); }

  // --- Drawing ---
  function redraw() {
    if (!queued) queued = requestAnimationFrame(function () { queued = 0; draw(); });
  }

  function draw() {
    const ratio = devicePixelRatio || 1;
    projection.translate([width / 2, height / 2]).scale(radius * view.zoom)
      .rotate([-view.middle[0], -view.middle[1]]).clipExtent([[-4, -4], [width + 4, height + 4]]);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineJoin = 'round';
    context.fillStyle = context.strokeStyle = '#fff';

    shown.forEach(function (country) {
      context.globalAlpha = country === current ? 1 : 1 - .72 * view.dim;
      context.beginPath();
      path(inView(outlineOf(country).fill));
      context.fill();
      const spot = spotOf(country.middle);
      if (spot && country.reach * radius * view.zoom < 5) {
        context.beginPath();
        context.arc(spot[0], spot[1], 4, 0, 2 * Math.PI);
        context.fill();
      }
    });

    // Cuts the borders out of the white, so neighbours stay apart whatever the panel's colour.
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-out';
    context.lineWidth = 1.4;
    shown.forEach(function (country) { context.beginPath(); path(inView(outlineOf(country).edge)); context.stroke(); });
    if (detailed && detailed.regions) {
      context.globalAlpha = .5 * view.dim;
      context.lineWidth = 1;
      context.beginPath();
      path(inView(detailed.regions.lines));
      context.stroke();
      if (over) {
        context.globalAlpha = .2;
        context.beginPath();
        path(over);
        context.fill();
      }
    }

    context.globalCompositeOperation = 'destination-over';
    context.globalAlpha = .55;
    context.lineWidth = .8;
    context.beginPath();
    path(inView(borders));
    context.stroke();
    context.globalAlpha = .1;
    context.beginPath();
    path({ type: 'Sphere' });
    context.fill();
    context.globalCompositeOperation = 'source-over';
    movePlaces();
    panel.classList.toggle('inside', Boolean(current) || view.zoom > 1.05);
  }

  // The open country has a finer outline that matches its regions.
  function outlineOf(country) { return country === detailed && country.regions ? country.regions : country; }

  // Where a point is on screen, or null when it is on the far side.
  function spotOf(point) {
    return d3.geoDistance(point, view.middle) < Math.PI / 2 ? projection(point) : null;
  }

  // --- Places ---
  function showPlaces() {
    labels.replaceChildren(...(current ? current.places : []).map(function (place) {
      const item = el('li', {}, el('span', {}, place.name));
      item.point = [place.at[1], place.at[0]];
      return item;
    }));
  }

  function movePlaces() {
    [...labels.children].forEach(function (item) {
      const spot = spotOf(item.point);
      item.hidden = !spot;
      if (spot) item.style.transform = 'translate(' + spot[0] + 'px,' + spot[1] + 'px)';
    });
    [...names.children].forEach(function (item) {
      const spot = item.textContent && spotOf(item.point);
      item.hidden = !spot;
      if (spot) item.style.transform = 'translate(' + spot[0] + 'px,' + (spot[1] + item.shift) + 'px) translate(-50%,-50%)';
    });
  }

  // Puts each name on the first free side of its dot. A name with no room shows on hover.
  function arrangePlaces() {
    const taken = [[0, 0, panel.querySelector('.about').offsetWidth + 20, 76]];
    const items = [...labels.children].filter(function (item) { return !item.hidden; })
      .map(function (item) { return { item: item, spot: spotOf(item.point) }; });
    items.forEach(function (entry) { taken.push([entry.spot[0] - 7, entry.spot[1] - 7, entry.spot[0] + 7, entry.spot[1] + 7]); });
    items.forEach(function (entry) {
      const w = entry.item.firstChild.offsetWidth, h = entry.item.firstChild.offsetHeight, x = entry.spot[0], y = entry.spot[1];
      const sides = {
        right: [x + 11, y - h / 2], left: [x - 11 - w, y - h / 2], above: [x - w / 2, y - 11 - h], below: [x - w / 2, y + 11]
      };
      const side = Object.keys(sides).find(function (name) {
        const box = [sides[name][0], sides[name][1], sides[name][0] + w, sides[name][1] + h];
        return box[0] > 4 && box[1] > 4 && box[2] < width - 4 && box[3] < height - 4 &&
          !taken.some(function (other) { return box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]; });
      });
      entry.item.dataset.side = side || 'none';
      if (side) taken.push([sides[side][0], sides[side][1], sides[side][0] + w, sides[side][1] + h]);
    });
    arrangeRegions(taken);
    movePlaces();
  }

  // --- Moving ---
  function fly(target, time) {
    cancelAnimationFrame(flight);
    const from = view, turn = d3.geoInterpolate(from.middle, target.middle);
    const start = Math.log(from.zoom), end = Math.log(target.zoom);
    const dip = Math.min(start, end, d3.geoDistance(from.middle, target.middle) * 2);
    const began = performance.now();
    panel.classList.add('moving');
    const step = function (now) {
      const part = calm.matches || !time ? 1 : clamp((now - began) / time, 0, 1);
      const ease = part < .5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      view = part === 1 ? Object.assign({}, target) : {
        middle: turn(ease),
        zoom: Math.exp(start + (end - start) * ease - dip * Math.sin(Math.PI * ease)),
        dim: from.dim + (target.dim - from.dim) * ease
      };
      draw();
      if (part < 1) flight = requestAnimationFrame(step); else settle();
    };
    step(began);
  }

  function settle() {
    panel.classList.remove('moving');
    draw();
    arrangePlaces();
  }

  function zoomBy(factor, smooth) {
    const target = Object.assign({}, view, { zoom: clamp(view.zoom * factor, 1, FULL_ZOOM) });
    if (smooth) return fly(target, 250);
    cancelAnimationFrame(flight);
    view = target;
    settle();
  }

  function countOf(number, one, many) { return number + ' ' + (number === 1 ? one : many); }

  function open(moving) {
    const match = location.hash.match(/^#country-(\d+)$/);
    current = (match && visited[match[1] - 1]) || null;
    title.textContent = current ? current.name : countOf(shown.length, 'country', 'countries') + ' visited';
    note.textContent = current ? (current.places.length ? countOf(current.places.length, 'place', 'places') : '') : 'Pick a white country to see where I went.';
    tip.hidden = true;
    showPlaces();
    if (current) {
      detailed = current;
      loadRegions(current);
    }
    showRegions();
    fly(current ? fit(current) : home, moving ? 1400 : 0);
  }

  // --- Pointer ---
  function countryAt(x, y) {
    if (Math.hypot(x - width / 2, y - height / 2) > radius * view.zoom) return null;
    const point = projection.invert([x, y]);
    return shown.find(function (country) {
      const spot = spotOf(country.middle);
      return spot && country.reach * radius * view.zoom < 12 && Math.hypot(spot[0] - x, spot[1] - y) < 12;
    }) || shapes.find(function (country) {
      return d3.geoDistance(point, country.middle) <= country.reach && d3.geoContains(country.shape, point);
    }) || null;
  }

  function hover(event) {
    const country = countryAt(event.offsetX, event.offsetY);
    canvas.style.cursor = country && country.places && country !== current ? 'pointer' : 'grab';
    const region = country && country === current ? regionAt(event.offsetX, event.offsetY) : null;
    if (region !== over) {
      over = region;
      redraw();
    }
    tip.hidden = !country || (country === current && !region);
    if (tip.hidden) return;
    tip.textContent = region ? region.properties.name : country.name;
    tip.style.transform = 'translate(' + clamp(event.offsetX + 14, 4, width - tip.offsetWidth - 4) + 'px,' + clamp(event.offsetY + 16, 4, height - tip.offsetHeight - 4) + 'px)';
  }

  let travelled = 0;

  canvas.addEventListener('pointerdown', function (event) {
    if (event.button) return;
    canvas.setPointerCapture(event.pointerId);
    if (!fingers.size) travelled = 0;
    fingers.set(event.pointerId, [event.offsetX, event.offsetY]);
  });
  canvas.addEventListener('pointermove', function (event) {
    const last = fingers.get(event.pointerId);
    if (!last) return hover(event);
    const x = event.offsetX, y = event.offsetY;
    travelled += Math.hypot(x - last[0], y - last[1]);
    const other = [...fingers].find(function (entry) { return entry[0] !== event.pointerId; });
    fingers.set(event.pointerId, [x, y]);
    if (travelled < 5) return;
    cancelAnimationFrame(flight);
    panel.classList.remove('moving');
    tip.hidden = true;
    canvas.style.cursor = 'grabbing';
    if (other) {
      const before = Math.hypot(last[0] - other[1][0], last[1] - other[1][1]), after = Math.hypot(x - other[1][0], y - other[1][1]);
      view.zoom = clamp(view.zoom * after / Math.max(before, 1), 1, FULL_ZOOM);
    } else {
      const turn = DEGREES / (radius * view.zoom);
      view.middle = [view.middle[0] - (x - last[0]) * turn / Math.max(.3, Math.cos(view.middle[1] / DEGREES)), clamp(view.middle[1] + (y - last[1]) * turn, -85, 85)];
    }
    redraw();
  });
  function lift(event) {
    if (!fingers.delete(event.pointerId) || fingers.size) return;
    canvas.style.cursor = 'grab';
    if (travelled >= 5) return settle();
    if (event.type !== 'pointerup') return;
    const country = countryAt(event.offsetX, event.offsetY);
    const place = visited.indexOf(country);
    if (country && place >= 0 && (country !== current || event.pointerType === 'mouse')) {
      if (country === current) open(true); else location.hash = 'country-' + (place + 1);
    } else if (event.pointerType !== 'mouse') {
      hover(event);
    }
  }
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', function (event) {
    if (event.pointerType !== 'mouse') return;
    tip.hidden = true;
    if (over) redraw();
    over = null;
  });
  // A trackpad pinch arrives as a wheel event with ctrlKey; a plain wheel still scrolls the page.
  canvas.addEventListener('wheel', function (event) {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomBy(Math.exp(-event.deltaY * .01));
  }, { passive: false });
  panel.querySelector('.in').addEventListener('click', function () { zoomBy(1.8, true); });
  panel.querySelector('.out').addEventListener('click', function () { zoomBy(1 / 1.8, true); });

  panel.querySelector('.back').addEventListener('click', function () { if (location.hash === '#travel') open(true); });

  addEventListener('hashchange', function () {
    if (!panel.isConnected) return;
    open(true);
    panel.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  new ResizeObserver(function () {
    if (panel.clientWidth === width && panel.clientHeight === height) return;
    const first = !width;
    width = panel.clientWidth;
    height = panel.clientHeight;
    if (!width) return;
    radius = Math.max(60, Math.min(width / 2 - 20, height / 2 - (width < 700 ? 84 : 28)));
    const ratio = devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (first) view = Object.assign({}, home, { middle: [home.middle[0] - 70, home.middle[1]] });
    open(first);
  }).observe(panel);
}
