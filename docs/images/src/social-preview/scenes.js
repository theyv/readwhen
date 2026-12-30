// What the link preview shows: the hook, the name and what it is for.
const NOW = { now: true };

// legs: 0 front left, 1 front right, 2 back left, 3 back right
const table = (w, h, d, legs = [0, 1, 2, 3]) => [
  ...legs.map(i => box(i % 2 ? w - 82 : 30, 0, i < 2 ? -10 : 80 - d, 52, h, 52)),
  box(0, h, 0, w, 60, d),
];

document.fonts.load('700 40px Lexend').then(() => {
  const c = canvas('social-preview'), tables = [c.world([110, 422], .37), c.world([710, 422], .37)];
  c.say(['Frontier models', 'write great code.'], 60, 76, 52);
  c.say(['And terrible', 'agent instructions.'], 660, 76, 52);
  tables[0].add(table(560, 290, 400));
  tables[1].add(table(560, 290, 400, [0, 2, 3]), box(430, 350, -60, 52, 290, 52, NOW));
  wordmark(c, [64, 592], 94);
  c.say('Instructions as Code.', 660, 494, 54);
  c.say(['Design, write and audit', 'what your agents read.'], 660, 554, 42);
}).then(() => { document.body.dataset.ready = 'yes'; }, error => { document.body.dataset.ready = String(error.stack); });
