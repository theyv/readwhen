// The drawing kit of the link preview: parts in a parallel projection, seen from the left and from above.
// World: x to the right, y up, z to the viewer; one unit is one px of the canvas.
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const px = name => parseFloat(css(name));
const [sa, ca, sb, cb] = [px('--yaw'), px('--pitch')].flatMap(d => [Math.sin(d * Math.PI / 180), Math.cos(d * Math.PI / 180)]);
const VIEW = [-sa * cb, sb, ca * cb];
const LINE = { stroke: css('--line'), 'stroke-width': px('--stroke') };

function el(parent, tag, attrs, text) {
  const e = parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg', tag));
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text) e.textContent = text;
  return e;
}

// --- Parts: boxes. A part is {faces, now}; now: true for the part that matters now.

// x, y is its lower left corner, z its front, d how far it reaches back.
function box(x, y, z, w, h, d, more = {}) {
  const [t, b] = [y + h, z - d];
  const [A, B, C, D] = [[x, y, z], [x + w, y, z], [x + w, y, b], [x, y, b]];
  const [E, F, G, H] = [[x, t, z], [x + w, t, z], [x + w, t, b], [x, t, b]];
  return { faces: { front: [A, B, F, E], back: [D, C, G, H], left: [D, A, E, H], right: [B, C, G, F], top: [E, F, G, H], bottom: [A, B, C, D] }, ...more };
}

const minus = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const center = points => [0, 1, 2].map(i => points.reduce((s, p) => s + p[i], 0) / points.length);

// Back to front: a part that lies behind another one on any axis is drawn first; without such an axis the given order holds.
function sorted(parts) {
  const span = parts.map(p => { const all = Object.values(p.faces).flat(); return [0, 1, 2].map(i => [Math.min(...all.map(q => q[i])), Math.max(...all.map(q => q[i]))]); });
  const behind = (a, b) => {
    let first = 0, second = 0;
    for (let i = 0; i < 3; i++) {
      const s = Math.sign(VIEW[i]);
      if (span[a][i][1] <= span[b][i][0] + .5) s > 0 ? first++ : second++;
      if (span[b][i][1] <= span[a][i][0] + .5) s > 0 ? second++ : first++;
    }
    return first && !second || !first && !second && a < b;
  };
  const left = parts.map((_, i) => i), out = [];
  while (left.length) {
    const next = Math.max(0, left.findIndex(b => left.every(a => a === b || !behind(a, b))));
    out.push(parts[left.splice(next, 1)[0]]);
  }
  return out;
}

// --- The canvas

function canvas(id) {
  const s = document.getElementById(id), size = [s.offsetWidth, s.offsetHeight], svg = el(s, 'svg', { viewBox: `0 0 ${size.join(' ')}` });
  // lines of flat text; y is the first base line
  const say = (lines, x, y, size) => [lines].flat().forEach((t, i) => el(svg, 'text', { x, y: y + i * size * 1.24, 'font-size': size, fill: css('--line') }, t));
  // at: where the world's origin is on the canvas; scale: for a small copy of a drawing
  const world = (at, scale = 1) => {
    const to = ([x, y, z]) => [at[0] + scale * (x * ca + z * sa), at[1] - scale * (y * cb - (z * ca - x * sa) * sb)];
    const path = points => points.map(p => to(p).map(v => v.toFixed(1)).join()).join('L');
    const area = (points, fill, more = {}) => el(svg, 'path', { d: `M${path(points)}Z`, ...LINE, fill, ...more });

    function add(...parts) {
      for (const p of sorted(parts.flat(9))) {
        const middle = center(Object.values(p.faces).flat());
        const seen = Object.entries(p.faces).filter(([, f]) => {
          const n = cross(minus(f[1], f[0]), minus(f[2], f[1]));
          return dot(n, VIEW) * Math.sign(dot(n, minus(center(f), middle))) > .001;
        });
        for (const [name, f] of seen) {
          const shade = ['left', 'right', 'bottom'].includes(name) ? '-side' : '';
          area(f, css((p.now ? '--now' : '--part') + shade));
        }
      }
    }
    return { add, to, path };
  };
  return { svg, say, world };
}

// --- The name: READ has the pegs, the whole WHEN is one part that they plug into. size: the letters in px.
function wordmark({ svg, world }, at, size) {
  const { to, path } = world(at), k = size / 278, depth = 90 * k, line = LINE;
  // A flat shape (contours in x, y) with a thickness; now: true for the orange part, 'back' for the bar behind its letters.
  function part(contours, z, d, now = false) {
    const [front, side] = now === 'back' ? ['--now-side', '--now-side'] : now ? ['--now', '--now-side'] : ['--part', '--part-side'];
    const walls = [];
    const area = c => c.reduce((sum, [x, y], i) => { const [a, b] = c[(i + 1) % c.length]; return sum + x * b - a * y; }, 0);
    const way = Math.sign(area([...contours].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0]));
    for (const c of contours) {
      const n = c.length, normal = i => { const [p, q] = [c[i % n], c[(i + 1) % n]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [way * (q[1] - p[1]) / l, -way * (q[0] - p[0]) / l]; };
      const seen = i => { const m = normal(i); return m[0] * VIEW[0] + m[1] * VIEW[1] > .001; };
      for (let i = 0; i < n; i++) if (seen(i)) {
        const [p, q] = [c[i], c[(i + 1) % n]], [m, before, after] = [normal(i), normal(i + n - 1), normal(i + 1)];
        const sharp = (u, v) => u[0] * v[0] + u[1] * v[1] < .85;
        walls.push({ i, c, p, q, start: sharp(m, before) || !seen((i + n - 1) % n), end: sharp(m, after) || !seen((i + 1) % n),
          depth: (p[0] + q[0]) / 2 * VIEW[0] + (p[1] + q[1]) / 2 * VIEW[1], top: m[1] > .7 });
      }
    }
    walls.sort((a, b) => a.depth - b.depth);
    for (const w of walls) {
      const [f1, f2, b2, b1] = [[...w.p, z], [...w.q, z], [...w.q, z - d], [...w.p, z - d]], color = css(w.top ? front : side);
      el(svg, 'path', { d: `M${path([f1, f2, b2, b1])}Z`, fill: color, stroke: color, 'stroke-width': 1 });
      // the fill just drawn may cover half the edge of a neighbour that is already there: draw that edge again
      for (const o of walls) if (o.edge && o.c === w.c && [1, w.c.length - 1].includes(Math.abs(o.i - w.i))) svg.append(o.edge);
      w.edge = el(svg, 'path', { d: `M${path([b1, b2])}` + (w.start ? `M${path([f1, b1])}` : '') + (w.end ? `M${path([f2, b2])}` : ''), fill: 'none', ...line });
    }
    el(svg, 'path', { d: contours.map(c => `M${path(c.map(p => [...p, z]))}Z`).join(''), fill: css(front), 'fill-rule': 'evenodd', ...line });
  }
  const ring = (x, y, z, r) => Array.from({ length: 48 }, (_, i) => { const t = i * Math.PI / 24, b = y + r * Math.cos(t); return [x.call ? x(b) : x, b, z + r * Math.sin(t)]; });
  function peg(a, b, y, z, r) {
    const all = [...ring(a, y, z, r), ...ring(b, y, z, r)].map(to).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = points => points.reduce((h, p) => {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0])) h.pop();
      return [...h, p];
    }, []);
    el(svg, 'path', { d: `M${[...half(all), ...half(all.reverse())].map(p => p.map(v => v.toFixed(1)).join()).join('L')}Z`, ...line, fill: css('--part') });
  }
  const letter = (c, x, now) => part(GLYPHS[c].c.map(o => o.map(([a, b]) => [x + a * size, b * size])), 0, depth, now);
  const place = (word, x) => [...word].map(c => { const here = x; x += GLYPHS[c].w * size + 8 * k; return here; });
  const read = place('READ', 0), end = read[3] + GLYPHS.D.w * size, when = place('WHEN', end + 24 * k);
  const [foot, tail] = [when[0] + .25 * size, when[3] + .6 * size];
  part([[[foot, 0], [tail, 0], [tail, 30 * k], [foot, 30 * k]]], -36 * k, depth - 36 * k, 'back');
  for (let i = 3; i >= 0; i--) letter('WHEN'[i], when[i], true);
  const [low, top] = GLYPHS.W.c[0], wall = y => when[0] + low[0] * size + (top[0] - low[0]) * y / top[1];
  for (const y of [48 * k, 146 * k]) {
    el(svg, 'path', { d: `M${path(ring(wall, y, -depth / 2, 15 * k))}Z`, ...line, fill: css('--line') });
    peg(end - 60 * k, wall, y, -depth / 2, 15 * k);
  }
  for (let i = 3; i >= 0; i--) letter('READ'[i], read[i]);
}
