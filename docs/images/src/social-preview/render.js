// Renders the link preview, docs/images/social-preview.png, from images.html.
// Run: NODE_PATH=<a node_modules folder with playwright> node render.js
// Uses the installed Google Chrome. OUT=<folder> writes the picture there instead.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const out = path.resolve(process.env.OUT || path.join(__dirname, '../..'), 'social-preview.png');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'images.html'));
  await page.waitForFunction(() => document.body.dataset.ready);
  const ready = await page.evaluate(() => document.body.dataset.ready);
  if (ready !== 'yes') throw new Error(ready);
  await page.locator('#social-preview').screenshot({ path: out });
  console.log(path.relative(process.cwd(), out), Math.round(fs.statSync(out).size / 1024) + ' kB');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
