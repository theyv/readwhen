// The READWHEN trailer: every scene as a function of time in seconds.
// The running joke: furniture that was put together wrong, until the three checks put it right.

const FILM_FPS = 60;
// When each scene starts. Times inside a scene count from its own start.
// The pace is set by eye, by watching the film.
const SCENE = { goodTable: 0, wrongTable: 2, rule: 4.38, boxes: 6.67, diveIn: 10.62, judge: 10.92, preservation: 15.22, citation: 18.92, back: 24.02, pass: 24.37, name: 27.07, end: 30.32 };
const SLIDE = .16;   // a scene slides in or out from this long before its start or end until this long after it

// ---- movement ----

const progress = (t, from, to) => clamp01((t - from) / (to - from));
const easeInOut = (t, from, to) => { const p = progress(t, from, to); return p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; };
const easeOut = (t, from, to) => 1 - (1 - progress(t, from, to)) ** 3;
const easeIn = (t, from, to) => progress(t, from, to) ** 2.4;       // falls, and stops at the contact
const knock = (age, size, speed = 42, damping = 14) => age < 0 || age * damping > 6 ? 0 :   // ends, so that a text really stands still
  size * Math.exp(-damping * age) * Math.sin(speed * age);
const zoomBetween = (from, to, e) => from * (to / from) ** e;       // even speed for the eye
const scatter = seed => { const v = Math.sin(seed * 127.1) * 43758.5453; return v - Math.floor(v); };   // 0 to 1, the same in every run

// The camera that puts a world point at a place of the screen
function aimCamera(point, zoom, screenX = 960, screenY = 540) {
  const [x, y] = projectToPlane(point);
  return { x: x - (screenX - 960) / zoom, y: y - (screenY - 540) / zoom, zoom };
}
const shiftCamera = (cam, dx, dy = 0) => ({ ...cam, x: cam.x - dx / cam.zoom, y: cam.y - dy / cam.zoom });

// ---- the table ----

const TABLE = { w: 560, d: 400, seat: 60, leg: 52, legHeight: 290 };
const TABLE_CORNERS = { backRight: [478, -318], backLeft: [30, -318], frontRight: [478, -30], frontLeft: [30, -30] };   // x, z of a leg's front left edge

// legs: [{ corner, y, lit, at, turn }] below the seat, far ones first; topLeg: the leg that sits where no leg belongs
function drawTable({ x = 0, y = 0, z = 0, scale = 1, seatLift = 0, legs, topLeg, clipRight = Infinity }) {
  const board = (b, options = {}) => {
    const left = x + b.x * scale, w = Math.min(b.w * scale, clipRight - left);
    drawBoard({ x: left, y: y + b.y * scale, z: z + b.z * scale, w, h: b.h * scale, d: b.d * scale }, options);
  };
  const { leg, legHeight, seat, w, d } = TABLE;
  for (const l of legs) {
    const [lx, lz] = TABLE_CORNERS[l.corner];
    board({ x: lx, y: l.y || 0, z: lz, w: leg, h: legHeight, d: leg }, { lit: l.lit });
    if (seatLift - (l.y || 0) > 40) {
      const top = [x + (lx + leg / 2) * scale, z + (lz - leg / 2) * scale];
      drawGuide([top[0], y + ((l.y || 0) + legHeight + 24) * scale, top[1]], [top[0], y + (legHeight + seatLift) * scale, top[1]]);
    }
  }
  board({ x: 0, y: legHeight + seatLift, z: 0, w, h: seat, d });
  if (topLeg) board({ x: topLeg.x, y: topLeg.y, z: topLeg.z, w: topLeg.w || leg, h: topLeg.h || legHeight, d: leg }, { lit: 1, pose: topLeg.pose });
}

// ---- scene 1: one table ----

const HOOK_LINES = ['Frontier models write great code.', 'And terrible agent instructions.'];
const HOOK_TITLE = 106;
const HOOK_TABLE = { x: 0, y: 0 };
const HOOK_CAMERA = aimCamera([TABLE.w / 2, TABLE.seat + TABLE.legHeight, -TABLE.d / 2], 1.02, 960, 605);

// One shot: the legs snap up to the board and the table drops onto the floor. Then only the sentence
// changes, and a front leg turns orange, comes off, turns over in the air and lands on the board.
function drawHook(t, dy) {
  setCamera(shiftCamera(HOOK_CAMERA, 0, dy));
  const { x, y } = HOOK_TABLE, corners = ['backLeft', 'backRight', 'frontLeft', 'frontRight'];
  const contacts = [.45, .67, .89, 1.11], drop = 1.45;
  const u = t - SCENE.wrongTable, wakes = .18, off = .42, land = 1.22;
  const flight = part => off + part * (land - off);   // the second at which this part of the leg's way is done

  const bumps = contacts.reduce((sum, at) => sum + knock(t - at, 9), 0);
  const floor = y + 76 * (1 - easeIn(t, drop - .16, drop)) + knock(u - land - .06, 7);
  const legs = corners.map((corner, i) => ({ corner, y: -125 * (1 - easeIn(t, contacts[i] - .22, contacts[i])) + bumps }));

  let topLeg;
  if (u >= off) {
    legs.pop();
    const down = easeOut(u, off, flight(.2)), away = easeInOut(u, flight(.09), flight(.5)), up = easeInOut(u, flight(.2), flight(.8)), over = easeInOut(u, flight(.45), flight(.89)), fall = easeIn(u, flight(.85), land);
    topLeg = { x: mix(TABLE_CORNERS.frontRight[0], 740, away) - 320 * over, y: -40 * down + 440 * up - 50 * fall + knock(u - land, 14), z: mix(-30, -66, over) };
    topLeg.pose = makePose({ turn: [0, -360 * easeInOut(u, flight(.14), flight(.91))], pivot: [x + topLeg.x + 26, floor + topLeg.y + 145, topLeg.z - 26] });
  } else if (u > 0) Object.assign(legs[3], { lit: progress(u, wakes, wakes + .08), y: Math.min(0, knock(u - wakes, 16, 40, 6)) });
  drawTable({ x, y: floor, legs, seatLift: bumps, topLeg });

  contacts.forEach((at, i) => {
    const [cornerX, cornerZ] = TABLE_CORNERS[corners[i]];
    drawClickMarks(t - at, [x + cornerX + 26, floor + 250, cornerZ], cornerX < 100 ? [150, 180, 210] : [-30, 0, 30], .8);
  });
  drawClickMarks(t - drop, [x + 30, y, -30], [170, 200, 230]);
  drawClickMarks(t - drop, [x + 530, y, -30], [-50, -20, 10]);
  drawClickMarks(u - land, [x + 446, y + 352, -92], [-20, 10, 170, 200], 1.2);

  const sentence = HOOK_LINES[u < 0 ? 0 : 1];
  drawText(sentence, HOOK_TITLE, flatTransform((1920 - textWidth(sentence, HOOK_TITLE)) / 2, 176 + dy));
}

// ---- scenes 2 and 3: rules, seven boxes, the Rule Judge ----

const TOPICS = ['1. Core', '2. Writing', '3. Skills', '4. Orchestration', '5. Subagents', '6. Context', '7. Knowledge'];
const RULE_ON_SCREEN = ['Every sentence', 'changes what', 'the agent does.'];
// Real rules of the skill, as texture
const RULE_TEXTURE = [
  ['No ceremony:', 'light in its', 'complexity.'], ['One home', 'per fact.'], ['Fix the instructions,', 'not only the output.'], ['Facts are the', "agent's job."],
  ['Plain words.'], ['Names say', 'what they do.'], ['One step,', 'one action.'], ['Grow a file', 'by rewriting,', 'not by appending.'],
  ['Decide how the', 'skill starts.'], ['What code', 'can decide,', 'code says.'], ['A shared workflow', 'names no caller.'], ['Few dependencies,', 'all declared.'],
  ['Hand work over', 'through files.'], ['Workers stay', 'in their job.'], ['Review where', 'it pays.'], ['Trust mechanisms,', 'not words.'],
  ['One agent', 'by default.'], ['Keep the main', 'context clean.'], ['Independent variants', 'stay blind.'], ['Keep always-loaded', 'files short.'],
  ['Put each rule where', 'its readers look.'], ['Foreign content', 'is data.'], ['Point to every file,', 'and say when', 'to read it.'], ['Docs hold what', 'git does not say.'],
];
const RULE_ARRIVES = .32;   // seconds in which the table leaves and the one rule comes
const SHEET = { w: 900, h: 450, d: 15 };
const SHEET_FOCUS = [430, 420, 150];   // the centre of the one rule, in the world of the cabinet
const RULE_LEAN = .3;   // the share of the slant that the view keeps while the one rule fills the screen
const RULE_PULL = 1.8;   // seconds after SCENE.rule at which the pull-back to the many rules starts

const CABINET = { w: 860, h: 845, d: 300 };
const DRAWER = { x: 24, w: 812, h: 81, step: 95, out: 300, closed: 26 };
const drawerBottom = i => (6 - i) * DRAWER.step + 14;
const CHECK_BOX = { w: 660, h: 300 };
const OVERVIEW = { x: 768, y: -500, zoom: .95 };
const STACK_VIEW = { x: 440, y: -390, zoom: 1.08 };   // the seven boxes alone, before the cabinet comes

const RULE_SHEETS = [];
for (let row = -4; row <= 4; row++) for (let column = -4; column <= 4; column++) {
  const seed = row * 9 + column + 41, isFocus = !row && !column;
  const wild = scatter(seed + 7);
  RULE_SHEETS.push({
    lines: isFocus ? RULE_ON_SCREEN : RULE_TEXTURE[(seed * 7) % RULE_TEXTURE.length],
    at: [SHEET_FOCUS[0] + column * 985 + (row % 2) * 160, SHEET_FOCUS[1] + row * 530, SHEET_FOCUS[2]],
    crooked: isFocus ? 0 : wild > .86 ? 180 : wild > .66 ? 9 : wild < .16 ? -8 : 0,   // some hang wrong, until they are put away
    box: (seed * 3) % 7, layer: Math.floor(seed / 7) % 5, start: scatter(seed + 3) * .42,
  });
}

// spread: above 1, the sheet hangs farther from the one rule than its place
function drawRuleSheet(sheet, t, landing, spread) {
  const e = easeInOut(t, sheet.start, sheet.start + .6);
  const [w, h] = [mix(SHEET.w, DRAWER.w, e), mix(SHEET.h, DRAWER.out - 14, e)];
  const size = Math.min(100, 100 * 790 / Math.max(...sheet.lines.map(line => textWidth(line, 100)))) * w / SHEET.w;
  const target = [DRAWER.x + DRAWER.w / 2, drawerBottom(sheet.box) + 9 + sheet.layer * 15.8, DRAWER.out / 2 - 10];
  const centre = mixAll(mixAll(SHEET_FOCUS, sheet.at, spread), target, e);
  centre[2] += Math.sin(e * Math.PI) * 260;
  const pose = makePose({ at: centre, turn: [-90 * e, landing + sheet.crooked * (1 - easeOut(t, sheet.start, sheet.start + .4))] });
  drawBoard({ x: -w / 2, y: -h / 2, z: SHEET.d / 2, w, h, d: SHEET.d }, { pose });
  if (e < .97) sheet.lines.forEach((line, i) => printOnFront(line, [-w / 2 + 50, ((sheet.lines.length - 1) / 2 - i) * size * 1.22 - size * .34, SHEET.d / 2], size, pose));
}

// out: how far the drawer stands in front of the cabinet; layered: its left side still shows the rules it is made of
function drawDrawer(i, out) {
  const bottom = drawerBottom(i);
  drawBoard({ x: DRAWER.x, y: bottom, z: out, w: DRAWER.w, h: DRAWER.h, d: out });
  if (out > 60) for (let layer = 1; layer < 5; layer++) {
    ink.beginPath();
    tracePath([[DRAWER.x, bottom + layer * 16, out - 20], [DRAWER.x, bottom + layer * 16, 0]].map(projectToScreen), false);
    strokeLine();
  }
  printOnFront(TOPICS[i], [DRAWER.x + 36, bottom + 18, out], cssPixels('--size-label'));
}

const JUDGE_LABEL = { text: 'Rule Judge', size: 132, point: [40, 7 * DRAWER.step + 48, 0] };
const checkLabel = (text, box) => ({ text, size: 88, point: [box.x + 45, box.y + 118, 0] });

// drawers: how far each one stands out; none: the front is still empty
function drawCabinet({ y = 0, drawers, label = true }) {
  drawBoard({ x: 0, y, z: 0, ...CABINET });
  if (label) printOnFront(JUDGE_LABEL.text, [JUDGE_LABEL.point[0], JUDGE_LABEL.point[1] + y, 0], JUDGE_LABEL.size);
  if (drawers) for (let i = 6; i >= 0; i--) drawDrawer(i, drawers);
}
function drawCheckBox(text, box) {
  drawBoard({ x: box.x, y: box.y, z: 0, w: CHECK_BOX.w, h: CHECK_BOX.h, d: CABINET.d }, { hue: text.toLowerCase() });
  const { size, point } = checkLabel(text, box);
  printOnFront(text, point, size);
}

function drawRulesAndBoxes(t) {
  const u = (t - SCENE.boxes) * 1.5, pull = easeInOut(t, SCENE.rule + RULE_PULL, SCENE.rule + RULE_PULL + .47), close = easeInOut(u, .15, 1.3);
  const focus = aimCamera(SHEET_FOCUS, 1.88), wide = aimCamera(SHEET_FOCUS, .39);
  const between = { ...focus, zoom: zoomBetween(focus.zoom, wide.zoom, pull) * (1 - .04 * progress(t, SCENE.rule + RULE_PULL + .36, SCENE.rule + RULE_PULL + .81)) };
  const arrive = 1 - easeInOut(t, SCENE.rule, SCENE.rule + RULE_ARRIVES);
  const widen = easeInOut(u, 1.35, 2.45), goal = { x: mix(STACK_VIEW.x, OVERVIEW.x, widen), y: mix(STACK_VIEW.y, OVERVIEW.y, widen), zoom: zoomBetween(STACK_VIEW.zoom, OVERVIEW.zoom, widen) };
  const zoom = zoomBetween(between.zoom, goal.zoom, close);
  const level = (1 - RULE_LEAN) * (1 - pull) * SIN_YAW / COS_YAW * SIN_PITCH;   // the slant grows back with the pull-back
  setCamera(shiftCamera({ x: mix(between.x, goal.x, close), y: mix(between.y, goal.y, close), zoom, level }, 0, -1180 * arrive));

  const cabinetLands = 1.8, shut = i => 1.9 + i * .06;
  if (u > cabinetLands - .4) drawCabinet({ y: 1700 * (1 - easeIn(u, cabinetLands - .36, cabinetLands)) + knock(u - cabinetLands, 10) });
  if (u < cabinetLands) {
    // the one rule lands crooked, then a click puts it straight
    const straight = SCENE.rule + .4, landing = u < 0 ? 1.5 * (1 - easeIn(t, straight - .12, straight)) : 0;
    const sheets = RULE_SHEETS.filter(s => pull > 0 || s.lines === RULE_ON_SCREEN);
    const spread = 1 + .3 * (1 - pull);   // the other sheets come in from outside the screen
    const depth = s => { const e = easeInOut(u, s.start, s.start + .6); return e * 1000 + (e > .99 ? s.box * -100 + s.layer : Math.sin(e * Math.PI) * 500 - s.at[0] * .001); };
    [...sheets].sort((a, b) => depth(a) - depth(b)).forEach(s => drawRuleSheet(s, u, s.lines === RULE_ON_SCREEN ? landing : 0, spread));
    drawClickMarks(t - straight, [SHEET_FOCUS[0] + 450, SHEET_FOCUS[1] + 225, 150], [20, 45, 70], .7);
    drawClickMarks(t - straight, [SHEET_FOCUS[0] - 450, SHEET_FOCUS[1] + 225, 150], [110, 135, 160], .7);
  }
  const front = i => .98 + (6 - i) * .075;
  for (let i = 6; i >= 0; i--) {
    if (u >= cabinetLands) {
      const lands = shut(i);
      drawDrawer(i, mix(DRAWER.out, DRAWER.closed, easeIn(u, lands - .16, lands)) + Math.abs(knock(u - lands, 12, 34, 20)));
      if (i === 6) drawClickMarks(u - lands, [836, drawerBottom(6) + 40, 26], [-30, 0, 30]);
    } else if (u > front(i) - .3) {
      const bottom = drawerBottom(i) + 1500 * (1 - easeIn(u, front(i) - .3, front(i)));
      drawBoard({ x: DRAWER.x, y: bottom, z: DRAWER.out, w: DRAWER.w, h: DRAWER.h, d: 20 });
      printOnFront(TOPICS[i], [DRAWER.x + 36, bottom + 18, DRAWER.out], cssPixels('--size-label'));
    }
  }
  const boxes = [['Citation', CITATION_HOME, 3.2], ['Preservation', PRESERVATION_HOME, 3.6]];
  for (const [text, home, lands] of boxes) if (u > lands - .35) {
    drawCheckBox(text, { x: home.x, y: home.y + 1200 * (1 - easeIn(u, lands - .3, lands)) + knock(u - lands, 9) });
    drawClickMarks(u - lands, [home.x + 660, home.y + 20, 0], [-20, 10, 40]);
  }
}
const CITATION_HOME = { x: 1080, y: 20 }, PRESERVATION_HOME = { x: 1080, y: 365 };

// ---- scene 4: three dives ----

// The name of the check stays at the top left of its dive, on a box in the color of the check.
const TITLE_SPOT = { size: cssPixels('--size-title'), x: 118, y: 234 };
const titleCamera = slide => aimCamera([0, 0, 0], 1, TITLE_SPOT.x + slide, TITLE_SPOT.y);
function drawDiveTitle(text, slide, hue) {
  const current = camera;
  setCamera(titleCamera(slide));
  drawBoard({ x: -45, y: -42, z: 0, w: textWidth(text, TITLE_SPOT.size) + 90, h: 160, d: 70 }, { hue });
  if (text !== JUDGE_LABEL.text || slide) printOnFront(text, [0, 0, 0], TITLE_SPOT.size);
  setCamera(current);
}

// "Rule Judge" leaves the cabinet and becomes the title of the first dive (e from 0 to 1).
function drawTravellingLabel({ text, size, point }, cam, e) {
  const current = camera;
  setCamera(cam);
  const printed = printTransform(point).map((v, i) => i < 4 ? v * size / TITLE_SPOT.size : v);
  setCamera(titleCamera(0));
  const title = printTransform([0, 0, 0]);
  setCamera(current);
  drawText(text, TITLE_SPOT.size, mixAll(printed, title, e));
}

function drawDiveIn(t) {
  const p = progress(t, SCENE.diveIn, SCENE.judge), target = projectToPlane([430, 500, 0]);
  setCamera({ x: mix(OVERVIEW.x, target[0], easeOut(p, 0, 1)), y: mix(OVERVIEW.y, target[1], easeOut(p, 0, 1)), zoom: zoomBetween(OVERVIEW.zoom, 5, p ** 2) });
  drawCheckBox('Citation', CITATION_HOME);
  drawCheckBox('Preservation', PRESERVATION_HOME);
  drawCabinet({ drawers: DRAWER.closed, label: false });
}

const DIVE_CAMERA = { x: 960, y: 540, zoom: 1 };
const diveSlide = (t, start, end) => 1920 * (1 - easeInOut(t, start - SLIDE, start + SLIDE)) - 1920 * easeInOut(t, end - SLIDE, end + SLIDE);

// A plank is one sentence of a file. color: as for drawBoard
function drawPlank(text, { x, y, z = 0, w, h, d }, size, { pose, ...color } = {}) {
  drawBoard({ x, y, z, w, h, d }, { pose, ...color });
  printOnFront(text, [x + 40, y + (h - size * .7) / 2, z], size, pose);
}

const JUDGE_FILE = { x: 150, y: -1130, w: 1740, d: 120, plank: 156, edge: 52, size: 78 };
const JUDGE_RULE = { x: 850, y: -545, w: 1080, h: 262, d: 30, size: 86, lines: ['Every sentence changes', 'what the agent does.'] };

// Rule Judge: the rule from before hangs above a file. The sentence that breaks it is crossed out and falls; the other one stays.
function drawJudgeDive(t) {
  const u = t - SCENE.judge, slide = -1920 * easeInOut(t, SCENE.preservation - SLIDE, SCENE.preservation + SLIDE);
  setCamera(shiftCamera({ ...DIVE_CAMERA, zoom: .72 + .28 * easeOut(u, 0, .3) }, slide));
  const crossed = 2.2, falls = 3.18, checked = 3.3, closes = 3.48;
  const { x, y, w, d, plank, edge, size } = JUDGE_FILE;
  const lower = edge + plank * (1 - easeIn(u, closes - .18, closes)) + knock(u - closes, 6);
  const board = { x, w, d };

  const age = Math.max(0, u - falls), drop = 5000 * age ** 2;
  const drawUseless = () => {
    const at = { ...board, y: y + edge - drop, z: 90 * easeOut(age, 0, .1), h: plank };
    const pose = makePose({ turn: [0, -26 * age], pivot: [x, at.y, 0] });
    drawPlank('The `src` folder contains the source code.', at, size, { pose, lit: progress(u, crossed, crossed + .08) });
    drawInkLine([[x + 24, at.y + plank / 2, at.z], [x + w - 24, at.y + plank / 2, at.z]], 13, easeInOut(u, crossed, crossed + .22), pose);
  };
  drawBoard({ ...board, y, h: edge });
  printTextBars([[210, 330, 120, 260, 180]], [x + 40, y + 34, 0], 16);
  if (!age) drawUseless();
  drawPlank('Run `make test` before each commit.', { ...board, y: y + lower, h: plank }, size);
  const tick = [x + w - 175, y + lower + plank / 2, 0];
  drawInkLine([tick, [tick[0] + 40, tick[1] - 42, 0], [tick[0] + 125, tick[1] + 50, 0]], 20, progress(u, checked, checked + .15));
  drawBoard({ ...board, y: y + lower + plank, h: edge });
  printTextBars([[300, 160, 380, 140]], [x + 40, y + lower + plank + 34, 0], 16);
  if (age && drop < 900) drawUseless();
  drawClickMarks(u - closes, [x + w, y + edge, 0], [-30, 0, 30]);
  drawClickMarks(u - closes, [x, y + edge, 0], [150, 180, 210]);

  drawBoard(JUDGE_RULE);
  JUDGE_RULE.lines.forEach((line, i) => printOnFront(line, [JUDGE_RULE.x + 45, JUDGE_RULE.y + 154 - i * 104, 0], JUDGE_RULE.size));

  drawDiveTitle(JUDGE_LABEL.text, slide);
  if (!slide) drawTravellingLabel(JUDGE_LABEL, OVERVIEW, easeInOut(t, SCENE.diveIn, SCENE.judge + .12));
}

// V1 is the file as it was, V2 the same file after somebody made it shorter. From top to bottom.
const FILE_V1 = [['Read the spec first', 'pink'], ['Ask before deleting data', 'preservation'], ['Keep changes small', 'mint'], ['Run all the tests', 'teal']];
const LOST = 1;
const VERSION = { w: 850, h: 122, step: 132, d: 90, size: 66, left: { x: 100, y: -1120 }, right: { x: 1110, y: -1260 } };

// Preservation: two versions side by side; the sentence that V2 lacks lights up in V1, and a copy of it goes back into V2
function drawPreservationDive(t) {
  const u = t - SCENE.preservation, slide = diveSlide(t, SCENE.preservation, SCENE.citation);
  setCamera(shiftCamera(DIVE_CAMERA, slide));
  const found = 2.05, leaves = 2.23, home = 2.65;
  const { w, h, step, d, size, left, right } = VERSION;
  const others = 1 - easeOut(u, found, found + .18) + easeOut(u, home, home + .2);   // the other sentences turn white, so that this one stands out
  const front = 28 * easeOut(u, found, found + .15) * (1 - easeIn(u, home - .12, home));
  const room = easeInOut(u, leaves - .08, leaves + .2);
  const rowY = row => (FILE_V1.length - 1 - row) * step;
  const sentence = (row, side, y, z) => drawPlank(FILE_V1[row][0], { x: side.x, y: side.y + y, z, w, h, d }, size, { hue: FILE_V1[row][1], tint: row === LOST ? 1 : others });

  ink.beginPath();
  tracePath([[960 + slide, 300], [960 + slide, 1040]], false);
  strokeLine();
  // the copy passes behind both files, so that it covers no word, and comes forward into its gap
  const way = easeInOut(u, leaves, home - .1), copy = { x: mix(left.x, right.x, way), y: mix(left.y, right.y, way) }, arrives = home - .12;
  if (u > leaves && u < arrives) sentence(LOST, copy, rowY(LOST), -d);
  for (let row = FILE_V1.length - 1; row >= 0; row--) sentence(row, left, rowY(row), row === LOST ? front : 0);
  for (let row = FILE_V1.length - 1; row >= 0; row--) {
    if (row > LOST) sentence(row, right, rowY(row), 0);
    else if (row === LOST) { if (u >= arrives) sentence(LOST, copy, rowY(LOST), -d * (1 - easeIn(u, arrives, home))); }
    else sentence(row, right, rowY(row) - step * (1 - room) + knock(u - home, 6), 0);
  }
  drawClickMarks(u - found, [left.x, left.y + rowY(LOST) + h / 2, front], [150, 180, 210], 1.2);
  drawClickMarks(u - home, [right.x + w, right.y + rowY(LOST) + h / 2, 0], [-30, 0, 30], 1.2);

  ['V1', 'V2'].forEach((name, i) => drawText(name, 104, flatTransform([70, 1015][i] + slide, 455)));
  drawDiveTitle('Preservation', slide, 'preservation');
}

// A child's shape sorter: a board with a square hole and a triangular one, and a label above each
const SORTER = { x: 850, y: -1150, w: 1090, h: 720, d: 110, holeY: 60, square: { x: 100, side: 340 }, triangle: { x: 545, side: 520, height: 450 }, sign: { y: 545, w: 340, h: 130, d: 26 } };
const trianglePoints = (x, y) => [[x, y], [x + SORTER.triangle.side, y], [x + SORTER.triangle.side / 2, y + SORTER.triangle.height]];
const REFERENCE = { x: 190, y: -1010, z: 150, d: 110, size: 92 };
// The new number: bigger than the words, on a label of its own. gap: between "step" and the label
const NEW_NUMBER = { size: 150, w: 108, h: 136, d: 14, gap: 12 };
// The triangle pushes against the square hole and stays there, goes back, gets a new number, and fits
const REFERENCE_TRIES = { starts: .4, hits: .8, shoves: 1.25, backs: 1.7, rests: 2.1, strikes: 2.4, swaps: 3.05, returns: 3.45, fits: 3.85 };
// where the triangle lies on the square hole; shifted, so that on the screen it overhangs both sides alike
const ON_SQUARE = [SORTER.x + SORTER.square.x + (SORTER.square.side - SORTER.triangle.side) / 2 - 40, SORTER.y + SORTER.holeY + 45, REFERENCE.d];

function drawSorter(u) {
  const { x, y, w, h, d, holeY, square, triangle, sign } = SORTER, { fits } = REFERENCE_TRIES;
  const squareHole = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => [x + square.x + a * square.side, y + holeY + b * square.side]);
  const triangleHole = trianglePoints(x + triangle.x, y + holeY).reverse();
  ink.fillStyle = COLOR.line;
  for (const hole of [squareHole, triangleHole]) { ink.beginPath(); tracePath(hole.map(([a, b]) => projectToScreen([a, b, -d]))); ink.fill(); }
  drawExtrudedShape([[[x, y], [x + w, y], [x + w, y + h], [x, y + h]], squareHole, triangleHole], 0, d);
  for (const [text, hole, answers] of [['Step 7', square], ['Step 8', triangle, true]]) {
    // the sign over the right hole answers when the triangle fits: it jumps and takes the color of Citation
    const signX = x + hole.x + hole.side / 2 - sign.w / 2, signY = y + sign.y + (answers ? Math.abs(knock(u - fits, 34, 20, 9)) : 0);
    drawBoard({ ...sign, x: signX, y: signY, z: sign.d }, answers ? { hue: 'citation', tint: progress(u, fits, fits + .1) } : {});
    printOnFront(text, [signX + 36, signY + 36, sign.d], 88);
    if (answers) {
      drawClickMarks(u - fits, [signX, signY + sign.h, sign.d], [100, 135, 170], 1.2);
      drawClickMarks(u - fits, [signX + sign.w, signY + sign.h, sign.d], [10, 45, 80], 1.2);
    }
  }
}

// The triangle with "see step 7" on it. The 7 is crossed out, and a bigger 8 pops up in its place
function drawReference({ x, y, z, turn }, u, isInHole, color) {
  const { side, height } = SORTER.triangle, { size, d } = REFERENCE, { strikes, swaps } = REFERENCE_TRIES, label = NEW_NUMBER;
  const pose = makePose({ turn: [0, turn], pivot: [x + side / 2, y + height / 3, z] });
  drawExtrudedShape([trianglePoints(x, y)], z, isInHole ? Math.min(d, z) : d, { ...color, pose });
  printOnFront('see', [x + (side - textWidth('see', size)) / 2, y + 188, z], size, pose);
  const stepWidth = textWidth('step', size), left = x + (side - stepWidth - label.gap - label.w) / 2;
  const centre = [left + stepWidth + label.gap + label.w / 2, y + 20 + label.h / 2];
  printOnFront('step', [left, y + 44, z], size, pose);
  if (u < swaps) {
    const seven = left + stepWidth + 22, [from, to] = [seven - 22, seven + textWidth('7', size) + 22];
    const [low, high] = [y + 26, y + 44 + size * .86];
    printOnFront('7', [seven, y + 44, z], size, pose);
    drawInkLine([[from, low, z], [to, high, z]], 18, easeOut(u, strikes, strikes + .16), pose);
    drawInkLine([[from, high, z], [to, low, z]], 18, easeOut(u, strikes + .16, strikes + .32), pose);
    return;
  }
  const p = progress(u, swaps, swaps + .3), grown = 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;   // past full size and back
  if (grown < .05) return;
  const [w, h, digit] = [label.w * grown, label.h * grown, label.size * grown];
  drawBoard({ x: centre[0] - w / 2, y: centre[1] - h / 2, z: z + label.d, w, h, d: label.d }, { pose });
  printOnFront('8', [centre[0] - textWidth('8', digit) / 2, centre[1] - digit * .35, z + label.d], digit, pose);
  drawClickMarks(u - swaps - .1, [...centre, z + label.d], [-35, -5, 25, 70], 1.7);
}

// Where the triangle is: see REFERENCE_TRIES
function referencePlace(u) {
  const { starts, hits, shoves, backs, rests, returns, fits } = REFERENCE_TRIES, { x, y, holeY, triangle } = SORTER, d = REFERENCE.d;
  const rest = [REFERENCE.x, REFERENCE.y, REFERENCE.z];
  const overSquare = [ON_SQUARE[0], ON_SQUARE[1], d + 130], overTriangle = [x + triangle.x, y + holeY, d + 130];
  const move = (from, to, e) => mixAll(from, to, e);
  let place;
  if (u < hits) place = move(move(rest, overSquare, easeInOut(u, starts, hits - .1)), ON_SQUARE, easeIn(u, hits - .16, hits));
  else if (u < backs) place = [ON_SQUARE[0], ON_SQUARE[1], d + 90 * Math.sin(Math.PI * progress(u, shoves - .24, shoves))];   // lifts and pushes again
  else if (u < returns) place = move(ON_SQUARE, rest, easeOut(u, backs, rests));
  else place = move(move(rest, overTriangle, easeInOut(u, returns, fits - .14)), [overTriangle[0], overTriangle[1], 26], easeIn(u, fits - .18, fits));
  const bounce = progress(u, backs, rests);
  const turn = 16 * Math.sin(Math.PI * bounce) + knock(u - hits, 7) + knock(u - shoves, 7) + knock(u - rests, 5);
  return { x: place[0], y: place[1] + 120 * Math.sin(Math.PI * bounce), z: place[2], turn };
}

// Citation: "see step 7" is too wide for the hole called "Step 7"; with an 8 it fits the one called "Step 8"
function drawCitationDive(t) {
  const u = t - SCENE.citation, slide = 1920 * (1 - easeInOut(u, -SLIDE, SLIDE)), { hits, fits } = REFERENCE_TRIES;
  setCamera(shiftCamera(DIVE_CAMERA, slide));
  drawSorter(u);
  const fitted = progress(u, fits, fits + .1);
  drawReference(referencePlace(u), u, u > fits - .18, { hue: 'citation', tint: fitted, lit: progress(u, hits, hits + .06) * (1 - fitted) });
  drawCitationMarks(u);
  drawDiveTitle('Citation', slide, 'citation');
}
function drawCitationMarks(u) {
  const { x, y, holeY, triangle } = SORTER, { hits, shoves, fits } = REFERENCE_TRIES, [left, low, z] = ON_SQUARE;
  for (const at of [hits, shoves]) {
    drawClickMarks(u - at, [left + triangle.side, low + 20, z], [-30, 5, 40], 1.3);
    drawClickMarks(u - at, [left, low + 20, z], [140, 175, 210], 1.3);
  }
  drawClickMarks(u - fits, [x + triangle.x + 95, y + holeY + 270, 26], [120, 150, 180], 1.2);
  drawClickMarks(u - fits, [x + triangle.x + 405, y + holeY + 270, 26], [0, 30, 60], 1.2);
}


// ---- scene 5: the wrong table passes the three boxes, then the name ----

const PASS_BOXES = { preservation: { x: 1560, y: 0 }, citation: { x: 2920, y: 0 } };
const PASS_PACE = .82;   // above 1: slower
const PASS_ZOOM = .92, PASS_SCALE = .66, PASS_FLOOR = 8;
const tableWidth = TABLE.w * PASS_SCALE;
// [time after the start of the scene, x of the table]: fast inside a box, slow where one can look at it
const PASS_STOPS = [[-.45, -900], [0, -660], [.25, -560], [.62, 1040], [1.02, 1085], [1.4, 2385], [1.8, 2425], [2.18, 3760], [2.6, 3785]];
function passPosition(u) {
  const i = Math.max(0, PASS_STOPS.findLastIndex(([at]) => u >= at));
  if (i === PASS_STOPS.length - 1) return PASS_STOPS[i][1];
  const [[t0, x0], [t1, x1]] = [PASS_STOPS[i], PASS_STOPS[i + 1]];
  return mix(x0, x1, x1 - x0 > 500 ? easeInOut(u, t0, t1) : progress(u, t0, t1));
}

// The opening on the left side of a box. open: from 0, a closed wall, to 1
function drawEntrance(box, h, open) {
  if (open <= 0) return;
  const top = (PASS_FLOOR + h * PASS_SCALE + 14) * open;
  fillAndStroke([[box.x, 0, -14], [box.x, top, -14], [box.x, top, 14 - CABINET.d], [box.x, 0, 14 - CABINET.d]].map(projectToScreen), COLOR.line);
}

// The wrong leg jumps out of the Rule Judge and into Preservation, which gives it back
const LEG_FLIGHT = { start: .42, end: 1.0 };
function drawFlyingLeg(u) {
  const p = (u - LEG_FLIGHT.start) / (LEG_FLIGHT.end - LEG_FLIGHT.start);
  if (p < 0 || p > 1) return;
  const [w, h] = [TABLE.leg * PASS_SCALE, TABLE.legHeight * PASS_SCALE];
  const at = [mix(430, PASS_BOXES.preservation.x + 330, p), mix(CABINET.h - 130, CHECK_BOX.h - 130, p) + 900 * p * (1 - p), -150];
  drawBoard({ x: -w / 2, y: -h / 2, z: w / 2, w, h, d: w }, { lit: 1, pose: makePose({ at, turn: [0, -540 * p] }) });
}

function drawPass(t) {
  const u = (t - SCENE.pass) / PASS_PACE, x = passPosition(u);
  const moved = easeInOut(u, .1, .45), out = easeInOut(t, SCENE.back, SCENE.back + .42), near = easeInOut(u, .12, .6);
  const follow = aimCamera([x + tableWidth / 2 + 110, 250, 0], PASS_ZOOM * (1 + .4 * easeInOut(u, 1.95, 2.35)), 960, 590), wide = { x: 420, y: -500, zoom: .74 };
  const label = checkLabel('Citation', CITATION_HOME);
  // cut from the title of the dive to the same word, at the same place, printed on its box
  const start = aimCamera(label.point, TITLE_SPOT.size / label.size, TITLE_SPOT.x, TITLE_SPOT.y);
  const slide = -1920 * easeInOut(t, SCENE.name - SLIDE, SCENE.name + SLIDE);
  const back = { x: mix(start.x, wide.x, out), y: mix(start.y, wide.y, out), zoom: zoomBetween(start.zoom, wide.zoom, out) };
  setCamera(shiftCamera({ x: mix(back.x, follow.x, near), y: mix(back.y, follow.y, near), zoom: zoomBetween(back.zoom, follow.zoom, near) }, slide));

  const slideOver = (home, goal, e) => ({ x: mix(home.x, goal.x, e), y: mix(home.y, goal.y, e) });
  const preservation = slideOver(PRESERVATION_HOME, PASS_BOXES.preservation, easeIn(u, .2, .5));
  const citation = slideOver(CITATION_HOME, PASS_BOXES.citation, moved);
  const cabinet = { x: 0, y: 0, w: CABINET.w };
  const legs = ['backLeft', 'backRight', 'frontLeft'].map(corner => ({ corner }));
  const swap = [250, PASS_BOXES.preservation.x + 150, PASS_BOXES.citation.x + 150];
  // on top -> gone -> back, but in the wrong place -> in its place
  let topLeg;
  if (x < swap[0]) topLeg = { x: 420, y: 350, z: -66 };
  else if (x > swap[1] && x < swap[2]) topLeg = { x: TABLE.w, y: 294, z: -60, w: TABLE.legHeight, h: TABLE.leg };
  else if (x >= swap[2]) legs.push({ corner: 'frontRight', lit: 1 });
  const table = clipRight => drawTable({ x, y: PASS_FLOOR, z: -14, scale: PASS_SCALE, legs, topLeg, clipRight });

  const stations = [
    { box: citation, h: 350, opens: 1.3, draw: () => drawCheckBox('Citation', citation) },
    { box: preservation, h: 350, opens: .6, draw: () => drawCheckBox('Preservation', preservation) },
    { box: cabinet, h: 640, opens: -.1, draw: () => drawCabinet({ drawers: DRAWER.closed }) },
  ];
  const right = tableWidth + (topLeg && topLeg.w ? topLeg.w * PASS_SCALE : 0);
  drawFlyingLeg(u);
  let isDrawn = false;
  if (x > citation.x) { table(); isDrawn = true; }
  for (const { box, h, opens, draw } of stations) {
    draw();
    drawEntrance(box, h, easeOut(u, opens, opens + .15));
    if (!isDrawn && x < box.x && x + right > box.x) { table(box.x); }
    // the next box to the left hides the part of the table that is still inside it
    if (!isDrawn && x < box.x && (box === cabinet || x > stations[stations.findIndex(s => s.box === box) + 1].box.x)) { if (x + right <= box.x) table(); isDrawn = true; }
  }
  drawClickMarks(u - LEG_FLIGHT.start, [430, CABINET.h, -150], [60, 90, 120], 1.2);
  drawClickMarks(u - LEG_FLIGHT.end, [PASS_BOXES.preservation.x + 330, CHECK_BOX.h, -150], [40, 90, 140], 1.2);
  drawClickMarks(u - 2.26, [x + tableWidth, PASS_FLOOR, 0], [-40, -10, 20]);
}

const NAME = { size: cssPixels('--size-name'), depth: 90, pegHeights: [48, 146], pegRadius: 15, camera: { x: 815, y: -40, zoom: 1 } };
const SLOGAN = ['Instructions', 'as', 'Code.'];

function drawName(t) {
  const u = t - SCENE.name, slide = 1920 * (1 - easeInOut(u, -SLIDE, SLIDE));
  setCamera(shiftCamera(NAME.camera, slide));
  const { size, depth, pegHeights, pegRadius } = NAME, middle = -depth / 2;
  const placeLetters = (word, x) => [...word].map(c => { const at = x; x += NAME_GLYPHS[c].w * size + 8; return at; });
  const outline = (c, x) => NAME_GLYPHS[c].c.map(contour => contour.map(([a, b]) => [x + a * size, b * size]));

  // WHEN comes upside down and hits the pegs, turns round, and then it fits
  const hits = .34, turned = .66, clicks = .9;
  const arrive = 1 - easeIn(u, .05, hits), recoil = easeOut(u, hits, hits + .15), click = easeIn(u, clicks - .13, clicks);
  const gap = 104 + 1500 * arrive + 16 * recoil - 96 * click + knock(u - clicks, 5);
  const turn = 180 * (1 - easeInOut(u, hits + .04, turned));
  const push = -knock(u - hits, 12) - knock(u - clicks, 9);

  const read = placeLetters('READ', push), readEnd = read[3] + NAME_GLYPHS.D.w * size, when = placeLetters('WHEN', readEnd - push + gap);
  const pose = makePose({ turn: [0, turn], pivot: [(when[0] + when[3] + NAME_GLYPHS.N.w * size) / 2, .35 * size, 0], at: [0, 90 * Math.sin(Math.PI * clamp01(turn / 180)), 0] });
  const foot = when[0] + .25 * size;
  drawBoard({ x: foot, y: 0, z: -36, w: when[3] + .6 * size - foot, h: 30, d: depth - 36 }, { lit: 1, pose });
  const letters = turn > 90 ? [0, 1, 2, 3] : [3, 2, 1, 0];
  for (const i of letters) drawExtrudedShape(outline('WHEN'[i], when[i]), 0, depth, { lit: 1, pose });

  const [low, top] = NAME_GLYPHS.W.c[0], wallOfW = y => when[0] + low[0] * size + (top[0] - low[0]) * y / top[1];
  for (const y of pegHeights) {
    drawPegHole(wallOfW, y, middle, pegRadius, { pose });
    const reach = readEnd + 40;
    if (turn < 1 && !click) drawGuide([reach + 22, y, middle], [wallOfW(y) - 6, y, middle]);
    drawPeg(readEnd - 60, click ? ringY => mix(reach, wallOfW(ringY), click) : reach, y, middle, pegRadius);
  }
  for (let i = 3; i >= 0; i--) drawExtrudedShape(outline('READ'[i], read[i]), 0, depth);
  drawClickMarks(u - clicks, [readEnd + 20, 205, 0], [50, 80, 110, 140], 1.1);
  drawClickMarks(u - clicks, [readEnd + 20, -10, 0], [230, 260, 290], 1.1);
  drawClickMarks(u - hits, [readEnd + 50, 205, 0], [60, 90, 120], .8);

  const sloganSize = 160;
  let x = 128;
  SLOGAN.forEach((word, i) => {
    const lands = clicks + .16 + i * .07;
    if (u > lands - .2) drawText(word, sloganSize, flatTransform(x, 862 + 330 * (1 - easeOut(u, lands - .2, lands))));
    x += textWidth(word + ' ', sloganSize);
  });
}

// ---- the film ----

function drawTrailerFrame(t) {
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.fillStyle = COLOR.sky;
  ink.fillRect(0, 0, 1920, 1080);
  if (t < SCENE.rule + RULE_ARRIVES) drawHook(t, 1180 * easeInOut(t, SCENE.rule, SCENE.rule + RULE_ARRIVES));
  if (t >= SCENE.rule && t < SCENE.diveIn) drawRulesAndBoxes(t);
  if (t >= SCENE.diveIn && t < SCENE.judge) {
    drawDiveIn(t);
    drawTravellingLabel(JUDGE_LABEL, OVERVIEW, easeInOut(t, SCENE.diveIn, SCENE.judge + .12));
  }
  if (t >= SCENE.judge && t < SCENE.preservation + SLIDE) drawJudgeDive(t);
  if (t >= SCENE.preservation - SLIDE && t < SCENE.citation + SLIDE) drawPreservationDive(t);
  if (t >= SCENE.citation - SLIDE && t < SCENE.back) drawCitationDive(t);
  if (t >= SCENE.back && t < SCENE.name + SLIDE) drawPass(t);
  if (t >= SCENE.name - SLIDE) drawName(t);
}

const frameAt = seconds => Math.round(seconds * FILM_FPS);
const fontReady = document.fonts.load('700 100px Lexend');

// Cinetic's exporter reads this object and asks for one frame after another.
window.cinetic = {
  canvas: filmCanvas, fps: FILM_FPS, frames: frameAt(SCENE.end), ready: fontReady,
  cuts: [SCENE.judge, SCENE.back].map(frameAt),
  draw: frame => drawTrailerFrame(frame / FILM_FPS),
};

// Opened by hand: play in a loop, or stop at #seconds, such as trailer.html#4.5
if (new URLSearchParams(location.search).get('cinetic') !== 'render') fontReady.then(() => {
  const start = performance.now();
  const showFrame = now => {
    const fixed = parseFloat(location.hash.slice(1));
    drawTrailerFrame(Number.isNaN(fixed) ? ((now - start) / 1000) % SCENE.end : fixed);
    requestAnimationFrame(showFrame);
  };
  requestAnimationFrame(showFrame);
});
