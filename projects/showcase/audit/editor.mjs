#!/usr/bin/env node
/*
 * The canvas editor pieces (0.132.0) in a real browser, with a mouse at 1440 and real touches (CDP) at 390, at stage
 * zooms 0.5, 1, 3 and 8, for an ordinary object, a turned one and a 6 x 6 one: what is drawn keeps its size on screen, the
 * body can always be dragged, the corners resize, points in place stay the same size and drag, and the toolbar
 * keeps clear of the object and inside the stage.
 *
 *   npm run audit:editor -- --url http://localhost:4310
 */
import { chromium } from 'playwright-core';

const at = process.argv.indexOf('--url');
const base = (at > 0 ? process.argv[at + 1] : 'http://localhost:4310').replace(/\/$/, '');
let failed = 0;
let passed = 0;
const check = (ok, what, detail) => {
  if (ok) passed++;
  else { failed++; console.log(`FAIL ${what}`, detail ?? ''); }
};
const near = (a, b, by) => Math.abs(a - b) <= by;

const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-features=OverscrollHistoryNavigation'] });
for (const touch of [false, true]) {
  const context = await browser.newContext(touch
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, 'page error', e.message));
  const cdp = await context.newCDPSession(page);
  await page.goto(`${base}/design-tools`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    const e = document.querySelector('demo-editor-shell .editor');
    window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 130, behavior: 'instant' });
  });
  await page.waitForTimeout(400);

  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  /** Drags from one place to another in 8 steps; `during` runs before the release. */
  const drag = async (x, y, dx, dy, during) => {
    if (touch) await send('touchStart', [[x, y]]);
    else { await page.mouse.move(x, y); await page.mouse.down(); }
    for (let i = 1; i <= 8; i++) {
      const p = [x + (dx * i) / 8, y + (dy * i) / 8];
      if (touch) await send('touchMove', [p]);
      else await page.mouse.move(...p);
      await frame();
    }
    const seen = during ? await during() : null;
    if (touch) await send('touchEnd', []);
    else await page.mouse.up();
    await page.waitForTimeout(60);
    return seen;
  };
  const choose = async (label) => {
    const o = page.locator('demo-editor-shell .bar').getByText(label, { exact: true });
    if (touch) await o.tap({ force: true });
    else await o.click();
    await page.waitForTimeout(260);
  };
  const read = () => page.evaluate(() => {
    const q = (s) => document.querySelector(`demo-editor-shell ${s}`);
    const rect = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    const box = q('ui-transform-box');
    const bar = q('ui-floating-toolbar');
    const hits = [...document.querySelectorAll('demo-editor-shell ui-transform-box .handle')].map((h) => ({ id: h.dataset.h, hit: rect(h), dot: rect(h.firstElementChild) }));
    const c = rect(box);
    const under = c && document.elementFromPoint(c.x + c.w / 2, c.y + c.h / 2);
    return {
      box: c, layout: box && [box.offsetLeft, box.offsetTop, box.offsetWidth, box.offsetHeight].join(), style: box?.getAttribute('style'),
      chrome: rect(q('ui-transform-box .frame')), hits, knob: rect(q('ui-transform-box .rotate .dot')), body: rect(q('ui-transform-box .body')),
      middle: under?.className, bar: bar && { ...rect(bar), side: bar.dataset.side, opacity: +getComputedStyle(bar).opacity, events: getComputedStyle(bar).pointerEvents, vertical: bar.classList.contains('vertical') },
      stage: rect(q('.editor')), frame: rect(q('.frame')), size: ['x', 'y', 'w', 'h'].map((_, i) => parseFloat(box?.style[['left', 'top', 'width', 'height'][i]])),
      points: [...document.querySelectorAll('demo-editor-shell ui-path-editor .knob.point')].map(rect), outline: q('ui-path-editor .outline')?.getAttribute('d'),
    };
  });
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const dotSize = touch ? 10 : 8;
  const hitSize = touch ? 44 : 24;

  for (const [zoomLabel, zoom] of [['50%', 0.5], ['100%', 1], ['300%', 3], ['800%', 8]]) {
    for (const object of ['Dot', 'Names', 'Star']) {
      const where = `${touch ? 'touch' : 'mouse'} ${zoomLabel} ${object}`;
      await choose(object);
      await choose(zoomLabel);
      const s = await read();
      const turned = object === 'Star';
      check(s.chrome && near(s.chrome.x, s.box.x, 0.6) && near(s.chrome.w, s.box.w, 1.2), `${where}: the outline is on the box`, [s.chrome, s.box]);
      if (!turned) {
        for (const h of s.hits) {
          check(near(h.dot.w, dotSize, 0.1) && near(h.dot.h, dotSize, 0.1), `${where}: ${h.id} is drawn ${dotSize}px`, h.dot);
          check(near(h.hit.w, hitSize, 0.1) && near(h.hit.h, hitSize, 0.1), `${where}: ${h.id} is ${hitSize}px to press`, h.hit);
        }
        check(near(s.knob.w, touch ? 16 : 12, 0.1), `${where}: the knob keeps its size`, s.knob);
      }
      check(String(s.middle).includes('body'), `${where}: its middle is the body`, s.middle);
      check(s.body.w >= hitSize - 0.1 && s.body.h >= hitSize - 0.1, `${where}: at least ${hitSize}px of body`, s.body);
      if (object === 'Dot' && zoom <= 1) check(s.hits.length === 4 && s.hits.every((h) => !overlap(h.dot, s.box)), `${where}: corners stand clear of it`, s.hits.length);

      // The toolbar.
      check(s.bar.opacity === 1 && s.bar.x >= s.stage.x && s.bar.y >= s.stage.y && s.bar.x + s.bar.w <= s.stage.x + s.stage.w && s.bar.y + s.bar.h <= s.stage.y + s.stage.h, `${where}: the toolbar is inside`, s.bar);
      if (s.bar.side !== 'over') check(!overlap(s.bar, s.box) && !(s.knob && overlap(s.bar, s.knob)), `${where}: the toolbar is clear of it and the knob`, [s.bar, s.box, s.knob]);
      if (!touch && zoom <= 1) check(s.bar.vertical && !overlap(s.bar, s.frame), `${where}: beside the frame`, s.bar);

      // Move it by its middle: 24 screen px, whatever the zoom.
      const cx = s.box.x + s.box.w / 2;
      const cy = s.box.y + s.box.h / 2;
      const during = await drag(cx, cy, 24, 16, read);
      check(near(during.box.x - s.box.x, 24, 1.1) && near(during.box.y - s.box.y, 16, 1.1), `${where}: drags with the pointer`, [during.box.x - s.box.x, during.box.y - s.box.y]);
      check(near(during.box.w, s.box.w, 0.1), `${where}: a drag doesn't resize it`, [s.box.w, during.box.w]);
      check(during.bar.opacity === 0 && during.bar.events === 'none', `${where}: the toolbar is gone while it drags`, during.bar);
      await page.waitForTimeout(500);
      const back = await read();
      check(back.bar.opacity === 1, `${where}: and comes back`, back.bar.opacity);
      await drag(cx + 24, cy + 16, -24, -16);

      // Resize it from its bottom right corner.
      if (!turned) resize: {
        const b = await read();
        const se = b.hits.find((h) => h.id === 'se');
        // Zoomed in, it can be off the stage or under the panel.
        const there = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('demo-editor-shell .handle'), [se.dot.x + se.dot.w / 2, se.dot.y + se.dot.h / 2]);
        if (!there) { check(zoom >= 3 && object === 'Names', `${where}: its corner can be reached`); break resize; }
        const grown = await drag(se.dot.x + se.dot.w / 2, se.dot.y + se.dot.h / 2, 16, 16, read);
        check(near(grown.box.w - b.box.w, 16, 1.1) && near(grown.box.x, b.box.x, 0.6), `${where}: the corner resizes it`, [b.box, grown.box]);
        const now = await read();
        const se2 = now.hits.find((h) => h.id === 'se');
        await drag(se2.dot.x + se2.dot.w / 2, se2.dot.y + se2.dot.h / 2, -16, -16);
      }

      if (touch) {
        // Two fingers, either side of it, one on it: twice as far apart, twice the size.
        const b = await read();
        const x = b.box.x + b.box.w / 2;
        const y = b.box.y + b.box.h / 2;
        await send('touchStart', [[x - 8, y]]);
        await send('touchStart', [[x - 8, y], [x + 32, y]]);
        for (let i = 1; i <= 8; i++) { await send('touchMove', [[x - 8 - i * 2.5, y], [x + 32 + i * 2.5, y]]); await frame(); }
        const big = await read();
        await send('touchEnd', []);
        await page.waitForTimeout(60);
        // The second finger has to be on it (the body or a handle); beside a small one, the app starts the pinch.
        const on = 32 <= Math.max(b.box.w, hitSize) / 2;
        if (on) check(near(big.size[2] / b.size[2], 2, 0.05), `${where}: pinches to twice its size`, [b.size, big.size]);
        if (!near(big.size[2], b.size[2], 0.01)) {
          await send('touchStart', [[x - 28, y]]);
          await send('touchStart', [[x - 28, y], [x + 52, y]]);
          for (let i = 1; i <= 8; i++) { await send('touchMove', [[x - 28 + i * 2.5, y], [x + 52 - i * 2.5, y]]); await frame(); }
          await send('touchEnd', []);
          await page.waitForTimeout(60);
        }
      }
    }

    // The star's points, in place.
    await choose('Star');
    const box = await read();
    await page.locator('demo-editor-shell ui-transform-box').dispatchEvent('dblclick');
    await page.waitForTimeout(260);
    const p = await read();
    const where = `${touch ? 'touch' : 'mouse'} ${zoomLabel} points`;
    const drawn = touch ? 12 : 8;
    check(p.points.length === 10, `${where}: ten points`, p.points.length);
    // Rects turned 18 degrees with the box: their bounds are cos + sin of it bigger.
    const bound = drawn * (Math.cos(Math.PI / 10) + Math.sin(Math.PI / 10));
    for (const r of p.points) check(near(r.w, bound, 0.4), `${where}: drawn ${drawn}px`, r.w);
    const mid = { x: box.box.x + box.box.w / 2, y: box.box.y + box.box.h / 2 };
    const inside = p.points.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }));
    const far = Math.max(...inside.map((c) => Math.hypot(c.x - mid.x, c.y - mid.y)));
    check(near(far, 45 * zoom, 3 * zoom + 1), `${where}: they lie on the star`, [far, 45 * zoom]);
    // One that is on the stage and not under the panel or the rail.
    const free = await page.evaluate((all) => all.findIndex((c) => document.elementFromPoint(c.x, c.y)?.closest('ui-path-editor')), inside);
    if (free < 0) check(zoom === 8, `${where}: a point can be reached`);
    else {
      const c = inside[free];
      const live = await drag(c.x, c.y, 20, 10, read);
      const m = live.points[free];
      check(near(m.x + m.w / 2 - c.x, 20, 1.2) && near(m.y + m.h / 2 - c.y, 10, 1.2), `${where}: a point follows the pointer`, [m.x + m.w / 2 - c.x, m.y + m.h / 2 - c.y]);
      await drag(c.x + 20, c.y + 10, -20, -10);
    }
    await choose('Dot');
  }
  await context.close();
}
await browser.close();
console.log(`${passed} checks passed, ${failed} failed`);
process.exit(failed || !passed ? 1 : 0);
