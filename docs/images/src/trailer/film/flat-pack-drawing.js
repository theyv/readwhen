// Draws flat-pack parts on the film canvas: boxes, letters, pegs, printed text, click marks.
// World: x to the right, y up, z to the viewer. Parallel projection, so a part looks the same everywhere.
// There is no depth buffer: whoever draws calls the far parts first.

const filmCanvas = document.getElementById('film');
const ink = filmCanvas.getContext('2d', { alpha: false });
const cssToken = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const cssPixels = name => parseFloat(cssToken(name));
const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

const HUES = ['part', 'now', 'preservation', 'citation', 'pink', 'mint', 'teal'];   // each has a front and a side color
const COLOR = Object.fromEntries(['sky', 'line', ...HUES.flatMap(hue => [hue, hue + '-side'])].map(n => [n, cssToken('--' + n)]));
const RGB = Object.fromEntries(Object.entries(COLOR).map(([name, hex]) => [name, hexToRgb(hex)]));
const STROKE = cssPixels('--stroke');
const [SIN_YAW, COS_YAW, SIN_PITCH, COS_PITCH] = [cssPixels('--yaw'), cssPixels('--pitch')]
  .flatMap(degrees => [Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180)]);
const TO_VIEWER = [-SIN_YAW * COS_PITCH, SIN_PITCH, COS_YAW * COS_PITCH];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, b, t) => a + (b - a) * t;
const mixAll = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const clamp01 = t => Math.min(1, Math.max(0, t));

// ---- camera ----

// The camera looks at the point (x, y) of the projected plane; zoom 1 shows 1920 x 1080 of it.
// level: takes slant away, as a slope on the screen around its middle; upright edges stay upright.
let camera = { x: 960, y: 540, zoom: 1 };
const setCamera = next => { camera = next; };

const projectToPlane = ([x, y, z]) => [x * COS_YAW + z * SIN_YAW, -y * COS_PITCH + (z * COS_YAW - x * SIN_YAW) * SIN_PITCH];
function projectToScreen(point) {
  const [x, y] = projectToPlane(point);
  const fromMiddle = (x - camera.x) * camera.zoom;
  return [fromMiddle + 960, (y - camera.y) * camera.zoom + 540 + fromMiddle * (camera.level || 0)];
}
// Lines get thinner more slowly than parts get smaller, so a far view still reads as a line drawing.
const lineWidth = () => STROKE * Math.min(1.35, camera.zoom ** .7);

// ---- pose: where a part is, and how it is turned ----

// at: shift; turn: [about x, about z] in degrees; pivot: the point that the turn keeps in place
function makePose({ at = [0, 0, 0], turn = [0, 0], pivot = [0, 0, 0] } = {}) {
  const [sx, cx, sz, cz] = turn.flatMap(d => [Math.sin(d * Math.PI / 180), Math.cos(d * Math.PI / 180)]);
  const direction = ([x, y, z]) => {
    const [y1, z1] = [y * cx - z * sx, y * sx + z * cx];
    return [x * cz - y1 * sz, x * sz + y1 * cz, z1];
  };
  const point = p => {
    const r = direction(p.map((v, i) => v - pivot[i]));
    return r.map((v, i) => v + pivot[i] + at[i]);
  };
  return { direction, point };
}
const STILL = makePose();

// ---- paths ----

function tracePath(points, close = true) {
  points.forEach(([x, y], i) => i ? ink.lineTo(x, y) : ink.moveTo(x, y));
  if (close) ink.closePath();
}
function strokeLine() {
  ink.strokeStyle = COLOR.line;
  ink.lineWidth = lineWidth();
  ink.lineJoin = ink.lineCap = 'round';
  ink.stroke();
}
function fillAndStroke(points, color) {
  ink.beginPath();
  tracePath(points);
  ink.fillStyle = color;
  ink.fill();
  strokeLine();
}

// shade: 0 for the front, 1 for a side. A part is white; tint, from 0 to 1, gives it its hue; lit, from 0 to 1, makes it orange
function partColor(shade, { lit = 0, hue = 'part', tint = 1 }) {
  const [white, own, now] = ['part', hue, 'now'].map(name => mixAll(RGB[name], RGB[name + '-side'], shade));
  return `rgb(${mixAll(mixAll(white, own, clamp01(tint)), now, clamp01(lit)).map(Math.round)})`;
}

// ---- parts ----

const BOX_FACES = [
  { normal: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { normal: [0, 0, -1], corners: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { normal: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { normal: [1, 0, 0], corners: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]] },
  { normal: [0, 1, 0], corners: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },
  { normal: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
];

// A board: x, y of its lower left corner, z of its front; w, h, d: width, height, depth
function drawBoard({ x, y, z = 0, w, h, d }, { pose = STILL, ...color } = {}) {
  if (w <= 0 || h <= 0 || d <= 0) return;
  for (const face of BOX_FACES) {
    const normal = pose.direction(face.normal);
    if (dot(normal, TO_VIEWER) < .001) continue;
    const points = face.corners.map(([i, j, k]) => projectToScreen(pose.point([x + i * w, y + j * h, z - d + k * d])));
    fillAndStroke(points, partColor(clamp01(Math.max(-normal[0], -normal[1])), color));
  }
}

// A flat shape with contours in x, y and a thickness from z back to z - d. dark: all of it has the side color
function drawExtrudedShape(contours, z, d, { dark = false, pose = STILL, ...color } = {}) {
  const area = c => c.reduce((sum, [x, y], i) => { const [a, b] = c[(i + 1) % c.length]; return sum + x * b - a * y; }, 0);
  const outer = [...contours].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0], direction = Math.sign(area(outer));
  const walls = [];
  for (const c of contours) {
    const n = c.length;
    const normals = c.map((p, i) => {
      const q = c[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return pose.direction([direction * (q[1] - p[1]) / length, -direction * (q[0] - p[0]) / length, 0]);
    });
    const isSeen = i => dot(normals[(i + n) % n], TO_VIEWER) > .001;
    const isSharp = (i, j) => dot(normals[(i + n) % n], normals[(j + n) % n]) < .85;
    for (let i = 0; i < n; i++) if (isSeen(i)) {
      const [p, q] = [c[i], c[(i + 1) % n]];
      walls.push({ c, i, p, q, start: isSharp(i, i - 1) || !isSeen(i - 1), end: isSharp(i, i + 1) || !isSeen(i + 1),
        depth: dot(pose.point([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z]), TO_VIEWER), isTop: normals[i][1] > .7 });
    }
  }
  walls.sort((a, b) => a.depth - b.depth);
  const onScreen = ([x, y], depth) => projectToScreen(pose.point([x, y, depth]));
  const strokeEdges = wall => { ink.beginPath(); wall.edges.forEach(edge => tracePath(edge, false)); strokeLine(); };
  for (const wall of walls) {
    const [f1, f2, b2, b1] = [onScreen(wall.p, z), onScreen(wall.q, z), onScreen(wall.q, z - d), onScreen(wall.p, z - d)];
    ink.beginPath();
    tracePath([f1, f2, b2, b1]);
    ink.fillStyle = ink.strokeStyle = partColor(dark || !wall.isTop ? 1 : 0, color);
    ink.lineWidth = 1;
    ink.fill();
    ink.stroke();
    // this fill may cover half the edge of a neighbour that is already there: draw that edge again
    for (const o of walls) if (o.edges && o.c === wall.c && [1, wall.c.length - 1].includes(Math.abs(o.i - wall.i))) strokeEdges(o);
    wall.edges = [[b1, b2], ...(wall.start ? [[f1, b1]] : []), ...(wall.end ? [[f2, b2]] : [])];
    strokeEdges(wall);
  }
  ink.beginPath();
  contours.forEach(c => tracePath(c.map(p => onScreen(p, z))));
  ink.fillStyle = partColor(dark ? 1 : 0, color);
  ink.fill('evenodd');
  strokeLine();
}

const ringPoints = (x, y, z, radius) => Array.from({ length: 48 }, (_, i) => {
  const a = i * Math.PI / 24, ringY = y + radius * Math.cos(a);
  return [typeof x === 'function' ? x(ringY) : x, ringY, z + radius * Math.sin(a)];
});

// A round hole in a wall that looks to the left. x: a number, or a function of y for a wall that leans
function drawPegHole(x, y, z, radius, { pose = STILL } = {}) {
  if (dot(pose.direction([-1, 0, 0]), TO_VIEWER) < .001) return;
  fillAndStroke(ringPoints(x, y, z, radius).map(p => projectToScreen(pose.point(p))), COLOR.line);
}

// A round peg along the x axis, from x1 to x2
function drawPeg(x1, x2, y, z, radius, { lit = 0, pose = STILL } = {}) {
  const points = [...ringPoints(x1, y, z, radius), ...ringPoints(x2, y, z, radius)]
    .map(p => projectToScreen(pose.point(p))).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const halfHull = list => list.reduce((hull, p) => {
    while (hull.length > 1 && (hull.at(-1)[0] - hull.at(-2)[0]) * (p[1] - hull.at(-2)[1]) <= (hull.at(-1)[1] - hull.at(-2)[1]) * (p[0] - hull.at(-2)[0])) hull.pop();
    return [...hull, p];
  }, []);
  fillAndStroke([...halfHull(points), ...halfHull([...points].reverse())], partColor(0, { lit }));
}

// A dotted guide line: where a part belongs
function drawGuide(from, to) {
  ink.beginPath();
  tracePath([projectToScreen(from), projectToScreen(to)], false);
  ink.setLineDash([.1, 20 * camera.zoom]);
  strokeLine();
  ink.setLineDash([]);
}

// ---- text ----

const setFont = size => { ink.font = `700 ${size}px Lexend`; ink.letterSpacing = `${-.03 * size}px`; ink.fillStyle = COLOR.line; };
const textWidth = (text, size) => { setFont(size); return ink.measureText(text).width; };

// The canvas transform for text that is printed on a front face at a point; one unit is one world unit.
function printTransform(point, pose = STILL) {
  const [ox, oy] = projectToScreen(pose.point(point));
  const [ax, ay] = projectToPlane(pose.direction([1, 0, 0])), [bx, by] = projectToPlane(pose.direction([0, -1, 0]));
  const level = camera.level || 0;
  return [ax, ay + level * ax, bx, by + level * bx].map(v => v * camera.zoom).concat(ox, oy);
}
// A flat title on the screen. Same form as printTransform, so that one can turn into the other.
const flatTransform = (x, y, scale = 1) => [scale, 0, 0, scale, x, y];

function drawText(text, size, transform) {
  ink.save();
  ink.setTransform(...transform);
  setFont(size);
  ink.fillText(text, 0, 0);
  ink.restore();
}
function printOnFront(text, point, size, pose = STILL) {
  if (dot(pose.direction([0, 0, 1]), TO_VIEWER) > .02) drawText(text, size, printTransform(point, pose));
}
// Bars that stand for lines of text which nobody has to read
function printTextBars(rows, point, size, pose = STILL) {
  if (dot(pose.direction([0, 0, 1]), TO_VIEWER) <= .02) return;
  ink.save();
  ink.setTransform(...printTransform(point, pose));
  ink.fillStyle = COLOR.line;
  rows.forEach((words, row) => {
    let x = 0;
    for (const w of words) { ink.beginPath(); ink.roundRect(x, row * size * 2.2, w, size, size / 2); ink.fill(); x += w + size * 1.3; }
  });
  ink.restore();
}

// A thick line in ink on a front face. drawn: how much of it is there already, from 0 to 1
function drawInkLine(points, thickness, drawn, pose = STILL) {
  if (drawn <= 0) return;
  const lengths = points.slice(1).map((p, i) => Math.hypot(...p.map((v, axis) => v - points[i][axis])));
  let left = lengths.reduce((sum, length) => sum + length, 0) * drawn;
  const path = [points[0]];
  for (let i = 0; i < lengths.length && left > 0; left -= lengths[i++]) path.push(mixAll(points[i], points[i + 1], Math.min(1, left / lengths[i])));
  ink.beginPath();
  tracePath(path.map(p => projectToScreen(pose.point(p))), false);
  strokeLine();
  ink.lineWidth = thickness * camera.zoom;
  ink.stroke();
}

// ---- click marks: the sound of a click, drawn ----

// Short strokes that jump away from a contact point. age: seconds since the contact; angles in degrees, 90 is up
function drawClickMarks(age, point, angles = [20, 60, 120, 160], size = 1) {
  if (age < 0 || age > .18) return;
  const [x, y] = projectToScreen(point), grow = 1 - (1 - age / .18) ** 3, s = size * camera.zoom;
  ink.beginPath();
  for (const degrees of angles) {
    const [c, i] = [Math.cos(degrees * Math.PI / 180), -Math.sin(degrees * Math.PI / 180)];
    const [near, far] = [(34 + 46 * grow) * s, (34 + 46 * grow + 14 + 30 * (1 - grow)) * s];
    ink.moveTo(x + c * near, y + i * near);
    ink.lineTo(x + c * far, y + i * far);
  }
  strokeLine();
}
