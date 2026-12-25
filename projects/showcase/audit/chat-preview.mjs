#!/usr/bin/env node
/*
 * ui-chat-widget's message preview (0.135), measured in a real Chromium on the Data page.
 *
 *   node projects/showcase/audit/chat-preview.mjs --url http://localhost:4310 [--shots <dir>]
 *
 * At 1440, 390 and 320 wide, light, dark and a liquid theme, floating, hover and draggable, launcher at
 * either side (and draggable near the top), small and raised, a short and a long message:
 *   - the bubble is inside the window and beside the launcher, 12px off it, level with it when shorter;
 *   - at most 260px wide and three lines, and no word runs out of it;
 *   - nothing is animated or transformed once it is in; the badge waits for it and then is in sight;
 *   - pressing its middle hits it (nothing lies over it).
 * Also: right to left, one very long word, and reduced motion (no animation at all).
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const base = arg('url', 'http://localhost:4310').replace(/\/$/, '');
const shots = arg('shots', '');
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_PATH ? undefined : 'chromium', executablePath: process.env.CHROME_PATH || undefined });
const problems = [];
let checked = 0;

const open = async (width, theme, extra = {}) => {
  const page = await (await browser.newContext({ viewport: { width, height: width > 600 ? 900 : 780 }, ...extra })).newPage();
  await page.goto(`${base}/data`, { waitUntil: 'networkidle' });
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.scrollBehavior = 'auto';
    document.querySelector('ui-chat-widget').closest('doc-section, section').scrollIntoView();
  }, theme);
  return page;
};
const press = (page, name) => page.locator('doc-demo', { has: page.locator('ui-chat-widget') }).getByText(name, { exact: true }).first().evaluate((el) => (el.closest('button, label') ?? el).click());

const measure = async (page, name, { short }) => {
  checked++;
  await page.waitForSelector('ui-chat-widget .preview');
  await page.waitForTimeout(700);
  const m = await page.evaluate(() => {
    const host = document.querySelector('ui-chat-widget');
    const rect = (s) => host.querySelector(s)?.getBoundingClientRect().toJSON();
    const box = host.querySelector('.preview');
    const text = host.querySelector('.preview-text');
    const b = box.getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 3, b.top + b.height / 2);
    return {
      preview: rect('.preview'),
      launcher: rect('.launcher'),
      badge: !!host.querySelector('.badge'),
      hit: box.contains(hit),
      lines: Math.round(text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight)),
      wide: text.scrollWidth > text.clientWidth + 1,
      transform: getComputedStyle(box).transform,
      running: box.getAnimations().length,
      w: document.documentElement.clientWidth,
      h: innerHeight,
    };
  });
  const { preview: p, launcher: l } = m;
  const say = (ok, what) => ok || problems.push(`${name}: ${what} ${JSON.stringify(m)}`);
  say(p.left >= 0 && p.right <= m.w && p.top >= 0 && p.bottom <= m.h, 'outside the window');
  const gap = p.left < l.left ? l.left - p.right : p.left - l.right;
  say(Math.abs(gap - 12) < 1, `gap ${gap}`);
  say(p.width <= 260.5, 'too wide');
  say(m.lines <= 3 && (short || m.lines >= 2), `lines ${m.lines}`);
  say(!m.wide, 'text runs out');
  if (p.height <= l.height) say(Math.abs((p.top + p.bottom) / 2 - (l.top + l.bottom) / 2) < 1, 'not level');
  say(m.transform === 'none' && m.running === 0, 'still animated or transformed');
  say(!m.badge, 'badge shows beside the preview');
  say(m.hit, 'something lies over it');
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`) });
};
const goneToBadge = async (page, name) => {
  await page.locator('ui-chat-widget .preview-close').click();
  await page.waitForTimeout(500);
  const ok = await page.evaluate(() => {
    const badge = document.querySelector('ui-chat-widget .badge');
    if (!badge || document.querySelector('ui-chat-widget .preview')) return false;
    const r = badge.getBoundingClientRect();
    return [[0.5, 0.5], [0.85, 0.3]].every(([x, y]) => badge.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)));
  });
  if (!ok) problems.push(`${name}: no badge in sight after the preview`);
  if (shots) await page.screenshot({ path: join(shots, `${name}-after.png`) });
};
/** Drags the bubble there with the mouse, preview up. */
const drag = async (page, x, y) => {
  const r = await page.locator('ui-chat-widget .launcher').boundingBox();
  await page.mouse.move(r.x + 30, r.y + 30);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 6 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.mouse.move(5, 5);
};

for (const width of [1440, 390, 320]) {
  for (const theme of ['light', 'dark', 'glacier']) {
    const page = await open(width, theme);
    const at = `${theme}@${width}`;
    await press(page, 'A new message');
    await measure(page, `${at}-floating-end`, { short: true });
    await goneToBadge(page, `${at}-floating-end`);
    await press(page, 'Dock at the start');
    await press(page, 'A long message');
    await measure(page, `${at}-floating-start-long`, {});
    await press(page, 'Dock at the end');
    await press(page, 'Hover pill');
    await press(page, 'A long message');
    await measure(page, `${at}-hover-long`, {});
    await goneToBadge(page, `${at}-hover`);
    await press(page, 'Draggable');
    await press(page, 'A long message');
    await measure(page, `${at}-draggable-end`, {});
    await drag(page, 40, 120);
    await measure(page, `${at}-draggable-top-left`, {});
    await press(page, 'Small, 96px up');
    await press(page, 'A new message');
    await measure(page, `${at}-draggable-small-left`, { short: true });
    await page.context().close();
  }
}

for (const width of [1440, 320]) {
  const page = await open(width, 'light', { hasTouch: true, isMobile: width > 600 });
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
  await press(page, 'A long message');
  await measure(page, `rtl@${width}`, {});
  // A touch screen: the pill is open with its words (a plain bubble on a phone), its badge in sight.
  await press(page, 'Hover pill');
  await press(page, 'A long message');
  await measure(page, `rtl-touch-pill@${width}`, {});
  await goneToBadge(page, `rtl-touch-pill@${width}`);
  await page.context().close();
}

{
  const page = await open(320, 'light', { reducedMotion: 'reduce' });
  await press(page, 'A long message');
  const names = await page.evaluate(() => {
    document.querySelector('ui-chat-widget .preview-text').textContent = 'https://example.com/' + 'averylongword'.repeat(20);
    return getComputedStyle(document.querySelector('ui-chat-widget .preview')).animationName;
  });
  if (names !== 'none') problems.push(`reduced motion: ${names}`);
  await measure(page, 'long-word@320', {});
  await page.context().close();
}

await browser.close();
console.log(`${checked} placements, ${problems.length} problems`);
for (const p of problems) console.log(' -', p);
process.exit(problems.length ? 1 : 0);
