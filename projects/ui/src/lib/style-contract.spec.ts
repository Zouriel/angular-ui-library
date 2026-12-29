import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { uiLuminance, uiResolveFeatureColors, type UiRgba } from '../../card/src/feature-colors';

/*
 * Static checks over every component's styles and the theme files. They catch the mistakes that
 * look fine in one theme on one screen and wrong elsewhere: a token that doesn't exist (the value
 * silently falls back to nothing), text too small to read, colours that only suit one theme, and
 * theme palettes whose text fails WCAG contrast. Layout, rendered contrast and alignment are checked
 * in a real browser by projects/showcase/audit/ui-audit.mjs (npm run audit:ui).
 */

const root = join(process.cwd(), 'projects/ui');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'node_modules') continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(root);
const sources = files
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts') && f.includes('/src/'))
  .map((f) => ({ file: relative(root, f), text: readFileSync(f, 'utf8') }));
const stylesheets = files.filter((f) => f.endsWith('.css')).map((f) => ({ file: relative(root, f), text: readFileSync(f, 'utf8') }));
const everything = [...sources, ...stylesheets];

/**
 * The CSS of a file: every template string in a component's `styles` (a string or an array, which
 * may hold `[attr]` selectors, so it is scanned string by string rather than up to the first `]`),
 * plus shared style constants (`export const X_STYLES = \`…\``) that components include.
 */
function componentCss(text: string): string {
  const out: string[] = [];
  for (const m of text.matchAll(/styles:\s*([[`])/g)) {
    let i = m.index! + m[0].length - 1;
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      out.push(text.slice(i + 1, end));
      continue;
    }
    // An array: collect its template strings until the bracket that closes it.
    for (i++; i < text.length && text[i] !== ']'; i++) {
      if (text[i] !== '`') continue;
      const end = text.indexOf('`', i + 1);
      out.push(text.slice(i + 1, end));
      i = end;
    }
  }
  for (const m of text.matchAll(/const\s+\w*STYLES\w*\s*=\s*`([\s\S]*?)`/g)) out.push(m[1]);
  return out.join('\n');
}
const css = sources.map((s) => ({ file: s.file, text: componentCss(s.text) })).filter((s) => s.text);
const withoutComments = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');

describe('style contract', () => {
  it('only uses --ui-* tokens that something defines', () => {
    const defined = new Set<string>();
    for (const { text } of everything) {
      for (const m of text.matchAll(/(--ui-[\w-]+)\s*:/g)) defined.add(m[1]);
      for (const m of text.matchAll(/setProperty\(\s*'(--ui-[\w-]+)'/g)) defined.add(m[1]);
      for (const m of text.matchAll(/\[style\.(--ui-[\w-]+)\]/g)) defined.add(m[1]);
      for (const m of text.matchAll(/'(--ui-[\w-]+)':/g)) defined.add(m[1]);
    }
    const missing: string[] = [];
    for (const { file, text } of everything) {
      for (const m of withoutComments(text).matchAll(/var\(\s*(--ui-[\w-]+)\s*([,)])/g)) {
        if (m[2] === ',' || m[1].endsWith('-')) continue; // has a fallback, or built dynamically
        if (!defined.has(m[1])) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it('imports icons one file at a time', () => {
    // The package root re-exports ~4,000 icons; one root import made the production build need
    // about 9 GB and the server killed it. Applies to the showcase too, since it ships the same way.
    const showcase = walk(join(process.cwd(), 'projects/showcase/src')).filter((f) => f.endsWith('.ts'));
    const all = [...sources.map((s) => join(root, s.file)), ...showcase];
    const bad = all.filter((f) => /from\s+['"]@hugeicons\/core-free-icons['"]/.test(readFileSync(f, 'utf8'))).map((f) => relative(process.cwd(), f));
    expect(bad).toEqual([]);
  });

  it('never lets a textarea be resized by hand', () => {
    // A drag handle on a text box is a box that was the wrong size; ui-textarea has autosize instead.
    const bad = everything.filter(({ text }) => /resize\s*:\s*(vertical|both|horizontal|block|inline)\b/.test(withoutComments(text))).map((s) => s.file);
    expect(bad).toEqual([]);
  });

  it('never transitions `all`', () => {
    const bad = everything.filter(({ text }) => /transition(-property)?\s*:\s*all\b/.test(withoutComments(text))).map((s) => s.file);
    expect(bad).toEqual([]);
  });

  it('keeps text at 11px or larger', () => {
    const bad: string[] = [];
    for (const { file, text } of css) {
      for (const m of withoutComments(text).matchAll(/font-size:\s*([\d.]+)px/g)) if (+m[1] < 11) bad.push(`${file}: ${m[1]}px`);
      for (const m of withoutComments(text).matchAll(/font:\s*[^;]*?\b([\d.]+)px/g)) if (+m[1] < 11) bad.push(`${file}: font ${m[1]}px`);
    }
    expect(bad).toEqual([]);
  });

  it('uses per-variant hover colours, not a brightness filter', () => {
    const bad = css.filter(({ text }) => /filter:\s*brightness\(/.test(withoutComments(text))).map((s) => s.file);
    expect(bad).toEqual([]);
  });

  it('takes colours from tokens, so every theme can restyle them', () => {
    // Allowed: media chrome that always sits on photos/video, a physical device mock, and fx
    // effects whose colours are documented, overridable inputs.
    // Also Google's brand colours on the drawn sign-in button, fixed by
    // https://developers.google.com/identity/branding-guidelines whatever the theme.
    // And Apple's black/white on the drawn Sign in with Apple button, fixed by Apple's HIG.
    const allowed = [/^media\/src\/device-frame\.ts$/, /^fx\//, /^file-viewer\/src\/media-lightbox\.ts$/, /^google-sign-in\/src\/google-button\.ts$/, /^google-sign-in\/src\/apple-button\.ts$/, /^google-sign-in\/src\/social-button\.ts$/, /^messenger\/src\/messenger-brand\.ts$/, /^messenger\/src\/messenger-button\.ts$/, /^messenger\/src\/messenger-switch\.ts$/];
    const bad: string[] = [];
    for (const { file, text } of css) {
      if (allowed.some((r) => r.test(file))) continue;
      for (const m of withoutComments(text).matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*\d/g)) bad.push(`${file}: ${m[0]}`);
    }
    expect(bad).toEqual([]);
  });
});

/* ── Theme palettes ───────────────────────────────────────────────────────────────────────────── */

type Rgba = [number, number, number, number];
function parseColor(v: string): Rgba | null {
  v = v.trim();
  const rgba = v.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/);
  if (rgba) return [+rgba[1], +rgba[2], +rgba[3], rgba[4] === undefined ? 1 : +rgba[4]];
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [parseInt(hex[1].slice(0, 2), 16), parseInt(hex[1].slice(2, 4), 16), parseInt(hex[1].slice(4, 6), 16), 1];
  return null;
}
const over = (a: Rgba, b: Rgba): Rgba => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1) as Rgba;
const lum = (c: Rgba) => {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
export function contrast(fg: Rgba, bg: Rgba): number {
  const [x, y] = [lum(over(fg, bg)), lum(bg)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** The liquid themes (theme-liquid.css): seven day/night pairs. */
const LIQUID = ['rugged', 'rugged-dark', 'glacier', 'glacier-dark', 'oxblood', 'oxblood-dark', 'graphite', 'graphite-dark', 'cocoa', 'cocoa-dark', 'violet', 'violet-dark', 'harbour', 'harbour-dark'] as const;

/** Theme blocks that set their own palette (the Winter pair is covered by styles/contrast-check.mjs). */
function themes(): { name: string; vars: Record<string, string> }[] {
  const out: { name: string; vars: Record<string, string> }[] = [];
  for (const file of ['styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
    const text = withoutComments(readFileSync(join(root, file), 'utf8'));
    for (const m of text.matchAll(/\[data-theme="([\w-]+)"\]\s*\{([^}]*)\}/g)) {
      const vars = Object.fromEntries([...m[2].matchAll(/(--ui-color-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
      if (vars['--ui-color-bg']) out.push({ name: m[1], vars });
    }
  }
  return out;
}

describe('theme palettes', () => {
  const list = themes();

  it('finds every named skin', () => {
    expect(list.map((t) => t.name).sort()).toEqual(
      ['darkOrange', 'darkPink', 'darkPurple', 'darkTeal', 'goldBlack', 'goldRed', 'lightOrange', 'lightPink', 'lightPurple', 'lightPurpleGold', 'lightTeal', 'maldives', 'maldives-dark', 'addu-tourism-branding', 'addu-tourism-branding-ink', 'addu-hub', 'addu-hub-ink', 'atoll', 'atoll-dark', 'artsies', 'artsies-dark', ...LIQUID].sort(),
    );
  });

  it('gives maldives-dark exactly the token set of maldives, as a dark theme', () => {
    const text = withoutComments(readFileSync(join(root, 'styles/theme-maldives.css'), 'utf8'));
    const keys = (name: string) => {
      const m = text.match(new RegExp(`\\[data-theme="${name}"\\]\\s*\\{([^}]*)\\}`));
      return m ? [...m[1].matchAll(/(--ui-[\w-]+):/g)].map((d) => d[1]).sort() : [];
    };
    expect(keys('maldives').length).toBeGreaterThan(40);
    expect(keys('maldives-dark')).toEqual(keys('maldives'));
    const dark = list.find((t) => t.name === 'maldives-dark')!;
    const [bg, ink] = [parseColor(dark.vars['--ui-color-bg'])!, parseColor(dark.vars['--ui-color-ocean-deep'])!];
    // Night canvas, and Ocean Deep (the ink in maldives) turned into a light ink on it.
    expect(contrast(bg, [0, 0, 0, 1])).toBeLessThan(1.5);
    expect(contrast(ink, bg)).toBeGreaterThan(7);
  });

  it('meets WCAG AA for text and status colours on every background', () => {
    const fails: string[] = [];
    for (const { name, vars } of list) {
      const c = (k: string) => parseColor(vars[`--ui-color-${k}`] ?? '');
      const grounds = (['bg', 'surface', 'surface-raised'] as const).map((k) => [k, c(k)!] as const);
      const check = (fg: string, need: number) => {
        const color = c(fg);
        if (!color) return fails.push(`${name}: --ui-color-${fg} is missing or unreadable`);
        for (const [g, bg] of grounds) {
          const r = contrast(color, bg);
          if (r < need) fails.push(`${name}: ${fg} on ${g} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
        return 0;
      };
      check('text', 7);
      check('text-muted', 4.5);
      check('primary', 4.5); // links and primary-coloured text
      check('success', 4.5);
      check('danger', 4.5);
      check('warning', 3); // warning text is paired with an icon; badges use warning-contrast
      const pair = (fg: string, bg: string, fallback?: string) => {
        const f = parseColor(vars[`--ui-color-${fg}`] ?? fallback ?? '');
        const b = c(bg);
        if (f && b && contrast(f, b) < 4.5) fails.push(`${name}: ${fg} on ${bg} is ${contrast(f, b).toFixed(2)}:1`);
      };
      pair('primary-contrast', 'primary');
      pair('secondary-contrast', 'secondary', vars['--ui-color-primary-contrast']); // secondary buttons
      pair('warning-contrast', 'warning', '#1a1d23'); // tokens.css default
      if (vars['--ui-color-accent']) pair('accent-contrast', 'accent', vars['--ui-color-primary-contrast']); // accent buttons
      // Soft status tints: explicit subtle tokens or tokens.css 10% color-mix with surface;
      // soft text leans 25% toward --ui-color-text so it holds 4.5:1 in every theme.
      const surface = c('surface');
      const textCol = c('text');
      if (surface && textCol) {
        const cmix = (a: Rgba, b: Rgba, k: number): Rgba => [0, 1, 2].map((i) => a[i] * k + b[i] * (1 - k)).concat(1) as Rgba;
        for (const [role, sub] of [['success', 'success-subtle'], ['danger', 'danger-subtle'], ['info', 'info-subtle'], ['text-muted', 'neutral-subtle'], ['warning', 'warning-subtle']] as const) {
          const baseFg = c(role === 'info' ? (vars['--ui-color-info'] ? 'info' : 'primary') : role);
          const bg = vars[`--ui-color-${sub}`] ? c(sub) : (baseFg ? cmix(baseFg, surface, 0.1) : null);
          const fg = baseFg ? cmix(baseFg, textCol, 0.75) : null;
          if (fg && bg && contrast(fg, bg) < 4.5) fails.push(`${name}: ${role} on ${sub} is ${contrast(fg, bg).toFixed(2)}:1, needs 4.5:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('keeps the QR code dark/light pair at 7:1 or more in every theme', () => {
    const tokensText = withoutComments(readFileSync(join(root, 'styles/tokens.css'), 'utf8'));
    const baseDark = tokensText.match(/--ui-qr-dark:\s*([^;]+);/)?.[1]?.trim() ?? '';
    const baseLight = tokensText.match(/--ui-qr-light:\s*([^;]+);/)?.[1]?.trim() ?? '';
    expect(baseDark, 'tokens.css --ui-qr-dark').toBeTruthy();
    expect(baseLight, 'tokens.css --ui-qr-light').toBeTruthy();
    const baseRatio = contrast(parseColor(baseDark)!, parseColor(baseLight)!);
    expect(baseRatio).toBeGreaterThanOrEqual(7);

    const fails: string[] = [];
    for (const file of ['styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8'));
      for (const m of text.matchAll(/\[data-theme="([\w-]+)"\]\s*\{([^}]*)\}/g)) {
        const darkStr = m[2].match(/--ui-qr-dark:\s*([^;]+);/)?.[1]?.trim() ?? baseDark;
        const lightStr = m[2].match(/--ui-qr-light:\s*([^;]+);/)?.[1]?.trim() ?? baseLight;
        const fg = parseColor(darkStr);
        const bg = parseColor(lightStr);
        if (!fg || !bg || contrast(fg, bg) < 7) {
          fails.push(`${m[1]}: QR pair contrast is ${fg && bg ? contrast(fg, bg).toFixed(2) : 'invalid'}:1, needs 7:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('defines six distinct chart colours in every theme', () => {
    const files = ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css'];
    const fails: string[] = [];
    for (const file of files) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8'));
      for (const m of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
        if (!/(^|\s)--ui-color-primary\s*:/.test(m[2]) || !m[1].includes('[data-theme="') || m[1].includes('[data-portal=')) continue;
        const colours = [1, 2, 3, 4, 5, 6].map((i) => new RegExp(`--ui-chart-${i}\\s*:\\s*(#[0-9a-f]{6})\\s*;`).exec(m[2])?.[1]);
        if (!colours.every(Boolean) || new Set(colours).size !== 6) fails.push(`${file}: ${m[1].trim()}`);
      }
    }
    expect(fails).toEqual([]);
  });

  /*
   * The skeleton once defaulted to surface → surface-raised, which vanished on a card wherever the two
   * are close (the dark palettes) or equal (maldives). Check the resolved colours in every theme.
   */
  it('keeps the skeleton visible on a card and its shimmer visible in every theme', () => {
    const fails: string[] = [];
    for (const file of ['styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8'));
      for (const m of text.matchAll(/\[data-theme="([\w-]+)"\]\s*\{([^}]*)\}/g)) {
        const v = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
        if (!v['--ui-color-bg']) continue;
        const raised = parseColor(v['--ui-color-surface-raised']);
        // tokens.css default: the raised surface mixed with 10% (base) and 4% (highlight) of the text.
        const text = parseColor(v['--ui-color-text']);
        const mix = (k: number): Rgba | null => (raised && text ? (raised.map((c, i) => (i < 3 ? c * (1 - k) + over(text, raised)[i] * k : 1)) as Rgba) : null);
        const base = v['--ui-skeleton-base'] ? parseColor(v['--ui-skeleton-base']) : mix(0.1);
        const high = v['--ui-skeleton-highlight'] ? parseColor(v['--ui-skeleton-highlight']) : mix(0.04);
        if (!raised || !base || !high) {
          fails.push(`${m[1]}: skeleton colours unreadable`);
          continue;
        }
        if (contrast(base, raised) < 1.1) fails.push(`${m[1]}: skeleton on a card is ${contrast(base, raised).toFixed(2)}:1`);
        if (contrast(base, high) < 1.05) fails.push(`${m[1]}: skeleton shimmer is ${contrast(base, high).toFixed(2)}:1`);
      }
    }
    expect(fails).toEqual([]);
  });

  it('gives a theme icon colour 3:1 on the page and surfaces', () => {
    const fails: string[] = [];
    for (const { name, vars } of list) {
      const icon = parseColor(vars['--ui-color-icon'] ?? '');
      if (!vars['--ui-color-icon']) continue;
      if (!icon) {
        fails.push(`${name}: --ui-color-icon unreadable`);
        continue;
      }
      for (const g of ['bg', 'surface', 'surface-raised']) {
        const r = contrast(icon, parseColor(vars[`--ui-color-${g}`])!);
        if (r < 3) fails.push(`${name}: icon on ${g} is ${r.toFixed(2)}:1`);
      }
    }
    expect(fails).toEqual([]);
  });

  /*
   * Glass panels (drawers, menus, popovers, windows) show the page through them. A drawer's page is
   * also dimmed by the overlay, so thin glass on a light theme turns muddy grey and its text, though
   * technically there, is hard to read. Check text on glass over the page and over the dimmed page.
   */
  it('keeps text readable on glass in every light theme, over the page and over a dimmed page', () => {
    const blocks: Record<string, Record<string, string>> = {};
    for (const file of ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8'));
      for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
        for (const sel of m[1].split(',').map((s) => s.trim())) blocks[sel] = { ...blocks[sel], ...decls };
      }
    }
    const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
    const light = ['winterLight', 'lightOrange', 'lightPink', 'lightTeal', 'lightPurple', 'lightPurpleGold', 'maldives', 'addu-tourism-branding', 'addu-hub', 'atoll', 'rugged', 'glacier', 'oxblood', 'graphite', 'cocoa', 'violet', 'harbour', 'artsies'];
    const fails: string[] = [];
    for (const name of light) {
      const vars = { ...base, ...blocks[`[data-theme="${name}"]`] };
      const get = (k: string, depth = 0): Rgba | null => {
        const v = vars[k] ?? '';
        const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
        return ref && depth < 5 ? get(ref[1], depth + 1) : parseColor(v);
      };
      const [bg, glass, overlay] = [get('--ui-color-bg'), get('--ui-glass-bg'), get('--ui-color-overlay')];
      if (!bg || !glass || !overlay) {
        fails.push(`${name}: bg, glass or overlay colour is missing or unreadable`);
        continue;
      }
      for (const [where, ground] of [['page', bg], ['dimmed page', over(overlay, bg)]] as const) {
        const panel = over(glass, ground);
        for (const [fg, need] of [['--ui-color-text', 7], ['--ui-color-text-muted', 4.5]] as const) {
          const r = contrast(get(fg)!, panel);
          if (r < need) fails.push(`${name}: ${fg} on glass over the ${where} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  /*
   * ui-feature-card tints its surface with 3% of the tone (6% put lightOrange's primary at 4.33:1) and its badge with 14% of primary. Keep the
   * words on the tinted surface (eyebrow and action in primary, description in text-muted) at 4.5:1
   * and the badge icon (primary) at 3:1 on its tint, in every theme.
   */
  it('keeps ui-feature-card text and badge icons readable on their tints', () => {
    const fails: string[] = [];
    const mix = (a: Rgba, b: Rgba, k: number): Rgba => [0, 1, 2].map((i) => a[i] * k + b[i] * (1 - k)).concat(1) as Rgba;
    for (const { name, vars } of list) {
      const c = (k: string) => parseColor(vars[`--ui-color-${k}`] ?? '');
      const [surface, primary, muted, accent] = [c('surface'), c('primary'), c('text-muted'), c('accent') ?? c('secondary')];
      if (!surface || !primary || !muted) {
        fails.push(`${name}: colours unreadable`);
        continue;
      }
      const solid = over(primary, surface);
      for (const [tone, t] of [['primary', solid], ['accent', accent ? over(accent, surface) : solid]] as const) {
        const wash = mix(t, surface, 0.03);
        if (contrast(primary, wash) < 4.5 && tone === 'primary') fails.push(`${name}: primary on the ${tone} wash is ${contrast(primary, wash).toFixed(2)}:1`);
        if (contrast(muted, wash) < 4.5) fails.push(`${name}: text-muted on the ${tone} wash is ${contrast(muted, wash).toFixed(2)}:1`);
      }
      const tint = mix(solid, surface, 0.14);
      if (contrast(primary, tint) < 3) fails.push(`${name}: badge icon on its tint is ${contrast(primary, tint).toFixed(2)}:1`);
    }
    expect(fails).toEqual([]);
  });

  /*
   * surface="tinted" (0.38): the card is an 8% wash of its tone over the surface with 4% of the text (5% of the
   * text alone for neutral), with no border.
   * On it the title is text, the description is text-muted deepened 25% towards text, primary-coloured words
   * (eyebrow, action) are primary deepened 25% towards text, and the primary/brand badge is an 18% tint of
   * primary under a primary icon. Checked in every theme, Winter Dark and Winter Light included, with CSS
   * color-mix semantics (premultiplied alpha, as text-muted is translucent in some themes).
   */
  it('keeps the tinted ui-feature-card readable in every theme', () => {
    const blocks: Record<string, Record<string, string>> = {};
    for (const file of ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8')).replace(/@import url\([^)]*\)[^;]*;/g, '');
      for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
        for (const sel of m[1].split(',').map((x) => x.trim())) blocks[sel] = { ...blocks[sel], ...decls };
      }
    }
    const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
    const names = ['winterDark', 'winterLight', ...list.map((t) => t.name)];
    // color-mix(in srgb, a k, b): premultiplied interpolation; the result is composited over `ground`.
    const cmix = (a: Rgba, b: Rgba, k: number): Rgba => {
      const alpha = a[3] * k + b[3] * (1 - k);
      return [0, 1, 2].map((i) => (a[i] * a[3] * k + b[i] * b[3] * (1 - k)) / alpha).concat(alpha) as Rgba;
    };
    const fails: string[] = [];
    expect(names.length).toBe(37);
    for (const name of names) {
      const vars = { ...base, ...blocks[`[data-theme="${name}"]`] };
      const get = (k: string, depth = 0): Rgba | null => {
        const v = vars[k] ?? '';
        const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
        return ref && depth < 5 ? get(ref[1], depth + 1) : parseColor(v);
      };
      const [surface, text, muted, primary, accent] = ['surface', 'text', 'text-muted', 'primary', 'accent'].map((k) => get(`--ui-color-${k}`));
      if (!surface || !text || !muted || !primary || !accent) {
        fails.push(`${name}: colours unreadable`);
        continue;
      }
      const desc = cmix(muted, text, 0.75);
      const ink = cmix(primary, text, 0.75);
      for (const [tone, k, c] of [['primary', 0.08, primary], ['accent', 0.08, accent], ['neutral', 0.05, text]] as const) {
        const ground = tone === 'neutral' ? surface : over(cmix(text, surface, 0.04), surface);
        const wash = over(cmix(c, ground, k), ground);
        const check = (what: string, fg: Rgba, need: number) => {
          const r = contrast(fg, wash);
          if (r < need) fails.push(`${name}/${tone}: ${what} on the tinted wash is ${r.toFixed(2)}:1, needs ${need}:1`);
        };
        check('title (text)', text, 4.5);
        check('description', desc, 4.5);
        if (tone === 'primary') check('eyebrow / action', ink, 4.5);
      }
      const badge = over(cmix(primary, surface, 0.18), surface);
      if (contrast(primary, badge) < 3) fails.push(`${name}: tinted badge icon is ${contrast(primary, badge).toFixed(2)}:1`);
    }
    expect(fails).toEqual([]);
  });

  /*
   * 0.39 badgeTone and colors, in every theme (Winter pair included), with the same block parsing as above:
   * - an accent card with a primary or brand badge (default and tinted surface): the icon (primary) 3:1 on
   *   its 14% / 18% primary tint, and the card's words still 4.5:1 on the accent wash;
   * - the Dhirumi colours (mint #E1F4EF and blue #E5F0FA surfaces, #4B8791 accent): on light themes the
   *   owner's colours as given, on dark themes the derived pair; title and description 4.5:1 on the
   *   surface, icon 3:1 on its badge, arrow 3:1 on the surface (4.5:1 on dark), action words 4.5:1.
   */
  it('keeps badgeTone combinations and custom feature-card colours readable in every theme', () => {
    const blocks: Record<string, Record<string, string>> = {};
    for (const file of ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8')).replace(/@import url\([^)]*\)[^;]*;/g, '');
      for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
        for (const sel of m[1].split(',').map((x) => x.trim())) blocks[sel] = { ...blocks[sel], ...decls };
      }
    }
    const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
    const names = ['winterDark', 'winterLight', ...list.map((t) => t.name)];
    const cmix = (a: Rgba, b: Rgba, k: number): Rgba => {
      const alpha = a[3] * k + b[3] * (1 - k);
      return [0, 1, 2].map((i) => (a[i] * a[3] * k + b[i] * b[3] * (1 - k)) / alpha).concat(alpha) as Rgba;
    };
    const fails: string[] = [];
    const white: Rgba = [255, 255, 255, 1];
    const rgb = (c: Rgba) => [c[0], c[1], c[2]] as const;
    const hex = (h: string) => parseColor(h) as Rgba;
    for (const name of names) {
      const vars = { ...base, ...blocks[`[data-theme="${name}"]`] };
      const get = (k: string, depth = 0): Rgba | null => {
        const v = vars[k] ?? '';
        const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
        return ref && depth < 5 ? get(ref[1], depth + 1) : parseColor(v);
      };
      const [surfaceRaw, text, muted, primary, accent] = ['surface', 'text', 'text-muted', 'primary', 'accent'].map((k) => get(`--ui-color-${k}`));
      if (!surfaceRaw || !text || !muted || !primary || !accent) {
        fails.push(`${name}: colours unreadable`);
        continue;
      }
      const surface = over(surfaceRaw, white);
      // badgeTone primary/brand on an accent card.
      for (const [surf, k] of [['default', 0.14], ['tinted', 0.18]] as const) {
        const badge = over(cmix(primary, surface, k), surface);
        const r = contrast(primary, badge);
        if (r < 3) fails.push(`${name}: primary badge on an accent ${surf} card, icon ${r.toFixed(2)}:1`);
      }
      const ground = over(cmix(text, surface, 0.04), surface);
      const accentWash = over(cmix(accent, ground, 0.08), ground);
      if (contrast(text, accentWash) < 4.5) fails.push(`${name}: title on the accent wash`);
      if (contrast(cmix(muted, text, 0.75), accentWash) < 4.5) fails.push(`${name}: description on the accent wash`);
      // Custom colours.
      const dark = uiLuminance(rgb(surface)) < 0.2;
      const theme = { surface: rgb(surface), text: text as unknown as UiRgba, muted: muted as unknown as UiRgba, dark };
      for (const [label, c] of [['mint', { surface: '#E1F4EF', accent: '#4B8791' }], ['blue', { surface: '#E5F0FA', accent: '#4B8791' }]] as const) {
        const r = uiResolveFeatureColors(c, theme);
        if (!r) {
          fails.push(`${name}/${label}: not resolved`);
          continue;
        }
        if (!dark && (r.surface !== c.surface.toLowerCase() || r.accent !== '#4b8791')) fails.push(`${name}/${label}: a light theme changed the owner's colours (${r.surface}, ${r.accent})`);
        const S = hex(r.surface);
        const need = (what: string, fg: Rgba, bg: Rgba, n: number) => {
          const x = contrast(fg, bg);
          if (x < n) fails.push(`${name}/${label}: ${what} ${x.toFixed(2)}:1, needs ${n}:1`);
        };
        need('title', text, S, 4.5);
        need('description', hex(r.desc), S, 4.5);
        need('icon on its badge', hex(r.accent), hex(r.badge), 3);
        need('arrow', hex(r.accent), S, dark ? 4.5 : 3);
        need('action words', hex(r.ink), S, 4.5);
      }
    }
    expect(names.length).toBe(37);
    expect(fails).toEqual([]);
  });

  /*
   * 0.100 ui-choice-grid tones, in every theme (Navy pair included), with the CSS the component ships
   * (5% wash at rest, 8% on hover, the tone's -subtle fill when chosen, 50% / 80% / 100% tone edge):
   * the label (text) and description (text-muted 75% toward text) hold 4.5:1 on all three fills, the tick holds 3:1 on its
   * tone badge, and the chosen edge (the tone) holds 3:1 against the chosen fill.
   */
  it('keeps toned ui-choice-grid tiles readable in every theme, at rest, on hover and chosen', () => {
    const src = readFileSync(join(root, 'form/src/choice-grid.ts'), 'utf8');
    // The fills this test models are the ones the component uses.
    expect(src).toContain('background: color-mix(in srgb, var(--ui-choice-tone) 5%, var(--ui-color-surface))');
    expect(src).toContain('background: color-mix(in srgb, var(--ui-choice-tone) 8%, var(--ui-color-surface))');
    expect(src).toContain('background: var(--ui-choice-subtle)');
    expect(src).toContain('.tile.toned .desc { color: color-mix(in srgb, var(--ui-color-text-muted) 75%, var(--ui-color-text)); }');
    const blocks: Record<string, Record<string, string>> = {};
    for (const file of ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
      const text = withoutComments(readFileSync(join(root, file), 'utf8')).replace(/@import url\([^)]*\)[^;]*;/g, '');
      for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
        for (const sel of m[1].split(',').map((x) => x.trim())) blocks[sel] = { ...blocks[sel], ...decls };
      }
    }
    const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
    const names = ['winterDark', 'winterLight', ...list.map((t) => t.name)];
    const cmix = (a: Rgba, b: Rgba, k: number): Rgba => {
      const alpha = a[3] * k + b[3] * (1 - k);
      return [0, 1, 2].map((i) => (a[i] * a[3] * k + b[i] * b[3] * (1 - k)) / alpha).concat(alpha) as Rgba;
    };
    const white: Rgba = [255, 255, 255, 1];
    const fails: string[] = [];
    for (const name of names) {
      const vars = { ...base, ...blocks[`[data-theme="${name}"]`] };
      const get = (k: string, depth = 0): Rgba | null => {
        const v = vars[k] ?? '';
        const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
        return ref && depth < 5 ? get(ref[1], depth + 1) : parseColor(v);
      };
      const [surfaceRaw, text, muted] = ['surface', 'text', 'text-muted'].map((k) => get(`--ui-color-${k}`));
      if (!surfaceRaw || !text || !muted) {
        fails.push(`${name}: colours unreadable`);
        continue;
      }
      const surface = over(surfaceRaw, white);
      const tones: [string, string, string, string | null][] = [
        ['primary', 'primary', 'primary-contrast', null],
        ['success', 'success', 'success-contrast', 'success-subtle'],
        ['info', 'info', 'info-contrast', 'info-subtle'],
        ['warning', 'warning', 'warning-contrast', 'warning-subtle'],
        ['danger', 'danger', 'danger-contrast', 'danger-subtle'],
        ['neutral', 'text-muted', 'surface', 'neutral-subtle'],
      ];
      for (const [tone, colorKey, inkKey, subtleKey] of tones) {
        const c = get(`--ui-color-${colorKey}`);
        const ink = get(`--ui-color-${inkKey}`) ?? (inkKey === 'warning-contrast' ? parseColor('#1a1d23') : null);
        if (!c || !ink) {
          fails.push(`${name}/${tone}: tone colours unreadable`);
          continue;
        }
        // A theme's own -subtle token, else the tokens.css 10% mix with the surface.
        const subtle = (subtleKey && get(`--ui-color-${subtleKey}`)) || cmix(c, surface, 0.1);
        const fills: [string, Rgba][] = [
          ['rest', over(cmix(c, surface, 0.05), surface)],
          ['hover', over(cmix(c, surface, 0.08), surface)],
          ['chosen', over(subtle, surface)],
        ];
        for (const [state, fill] of fills) {
          for (const [what, fg] of [['label', text], ['description', cmix(muted, text, 0.75)]] as const) {
            const r = contrast(fg, fill);
            if (r < 4.5) fails.push(`${name}/${tone}/${state}: ${what} ${r.toFixed(2)}:1, needs 4.5:1`);
          }
        }
        const tick = contrast(ink, over(c, surface));
        if (tick < 3) fails.push(`${name}/${tone}: tick on its badge ${tick.toFixed(2)}:1, needs 3:1`);
        const edge = contrast(over(c, surface), fills[2][1]);
        if (edge < 3) fails.push(`${name}/${tone}: chosen edge ${edge.toFixed(2)}:1 on the chosen fill, needs 3:1`);
      }
    }
    expect(names.length).toBe(37);
    expect(fails).toEqual([]);
  });
});

/* ── See-through glass over a map (ui-bottom-sheet / ui-floating-panel `glass`, 0.41.2) ─────────── */

describe('see-through glass', () => {
  const files = ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css', 'styles/theme-addu-hub.css', 'styles/theme-atoll.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css'];
  const blocks: Record<string, Record<string, string>> = {};
  /** Per selector, the properties set in a block that names only that selector. */
  const own: Record<string, Set<string>> = {};
  for (const file of files) {
    const text = withoutComments(readFileSync(join(root, file), 'utf8')).replace(/@import url\([^)]*\)[^;]*;/g, '');
    for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].replace(/\s+/g, ' ').trim()]));
      const sels = m[1].split(',').map((x) => x.trim());
      for (const sel of sels) blocks[sel] = { ...blocks[sel], ...decls };
      for (const sel of sels) for (const k of Object.keys(decls)) (own[sel] ??= new Set()).add(k);
    }
  }
  const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
  const names = ['dark', 'light', 'lightOrange', 'lightPink', 'lightTeal', 'lightPurple', 'lightPurpleGold',
    'darkPink', 'darkTeal', 'darkPurple', 'goldBlack', 'goldRed', 'darkOrange', 'maldives', 'maldives-dark', 'addu-tourism-branding', 'addu-tourism-branding-ink', 'addu-hub', 'addu-hub-ink', 'atoll', 'atoll-dark', 'artsies', 'artsies-dark', ...LIQUID];
  const resolve = (name: string) => {
    const vars = { ...base, ...blocks[`[data-theme="${name}"]`] };
    const raw = (k: string, depth = 0): string => {
      const v = vars[k] ?? '';
      const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
      return ref && depth < 5 ? raw(ref[1], depth + 1) : v;
    };
    return { raw, color: (k: string) => parseColor(raw(k)), num: (k: string) => Number(raw(k)) };
  };

  it('derives the tint and the backdrop filter from the theme, with the maths this spec models', () => {
    // The model below is only as good as these two definitions: change them together.
    expect(base['--ui-glass-sheet-bg']).toBe('color-mix(in srgb, var(--ui-color-surface) calc(var(--ui-glass-sheet-tint) * 100%), transparent)');
    expect(base['--ui-glass-sheet-filter']).toBe(
      'blur(var(--ui-glass-sheet-blur)) contrast(calc((var(--ui-glass-sheet-ceiling) - var(--ui-glass-sheet-floor)) / (var(--ui-glass-sheet-ceiling) + var(--ui-glass-sheet-floor)))) brightness(calc(var(--ui-glass-sheet-ceiling) + var(--ui-glass-sheet-floor)))',
    );
    // contrast(c) then brightness(b): v -> ((v - 0.5) * c + 0.5) * b. Black lands on the floor, white on the ceiling.
    for (const [floor, ceiling] of [[0, 0.43], [0.7, 1], [0.87, 1]]) {
      const c = (ceiling - floor) / (ceiling + floor);
      const b = ceiling + floor;
      expect(((0 - 0.5) * c + 0.5) * b).toBeCloseTo(floor, 9);
      expect(((1 - 0.5) * c + 0.5) * b).toBeCloseTo(ceiling, 9);
    }
  });

  it('sets the backdrop range in every theme’s own block, so a theme island never inherits the page’s', () => {
    const missing: string[] = [];
    for (const name of names) {
      const keys = new Set([...(own[`[data-theme="${name}"]`] ?? [])]);
      for (const k of ['--ui-glass-sheet-floor', '--ui-glass-sheet-ceiling', '--ui-glass-clear-floor', '--ui-glass-clear-ceiling', '--ui-glass-card-floor', '--ui-glass-card-ceiling']) if (!keys.has(k)) missing.push(`${name}: ${k}`);
    }
    expect(missing).toEqual([]);
  });

  it('is see-through: a translucent tint over a backdrop that still shows through', () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const [tint, floor, ceiling, blur] = [t.num('--ui-glass-sheet-tint'), t.num('--ui-glass-sheet-floor'), t.num('--ui-glass-sheet-ceiling'), t.raw('--ui-glass-sheet-blur')];
      if (!(tint > 0 && tint < 1)) fails.push(`${name}: tint ${tint} is not translucent`);
      if (!(ceiling > floor && floor >= 0 && ceiling <= 1)) fails.push(`${name}: backdrop range ${floor}-${ceiling} shows nothing`);
      if (!/^\d+px$/.test(blur) || parseFloat(blur) < 8) fails.push(`${name}: blur ${blur}`);
    }
    expect(fails).toEqual([]);
  });

  it('keeps text, muted text, primary and status colours AA over pure white and pure black in every theme', () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const surface = t.color('--ui-color-surface');
      const [tint, floor, ceiling] = [t.num('--ui-glass-sheet-tint'), t.num('--ui-glass-sheet-floor'), t.num('--ui-glass-sheet-ceiling')];
      if (!surface || surface[3] !== 1) {
        fails.push(`${name}: surface unreadable or translucent`);
        continue;
      }
      const glass: Rgba = [surface[0], surface[1], surface[2], tint];
      // A filtered channel always lies in [floor, ceiling], and luminance rises with every channel, so
      // the darkest and lightest possible panels are the ones over pure black and pure white.
      for (const [where, v] of [['black', floor], ['white', ceiling]] as const) {
        const g = v * 255;
        const panel = over(glass, [g, g, g, 1]);
        for (const [fg, need] of [['text', 4.5], ['text-muted', 4.5], ['primary', 4.5], ['success', 4.5], ['danger', 4.5], ['warning', 3], ['icon', 3]] as const) {
          const c = t.color(`--ui-color-${fg}`);
          if (!c) {
            if (fg !== 'icon' && fg !== 'warning') fails.push(`${name}: --ui-color-${fg} unreadable`);
            continue;
          }
          const r = contrast(c, panel);
          if (r < need) fails.push(`${name}: ${fg} on glass over ${where} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  // ── Clear card glass (ui-card glassStrength 'clear', 0.101.0) ──
  // A card over a busy backdrop (a liquid backdrop, a spinning model, a photo): little tint, a strong blur,
  // the backdrop's colour lifted, then the frosted squeeze, so AA holds over pure white and pure black.
  it('clear card: derives its tint and filter as this spec models them (blur and saturate, then the squeeze into the card range)', () => {
    expect(base['--ui-glass-card-clear-bg']).toBe('color-mix(in srgb, var(--ui-color-surface) calc(var(--ui-glass-card-clear-tint) * 100%), transparent)');
    expect(base['--ui-glass-card-clear-filter']).toBe(
      'blur(var(--ui-glass-card-clear-blur)) saturate(var(--ui-glass-card-clear-saturate)) contrast(calc((var(--ui-glass-card-ceiling, var(--ui-glass-sheet-ceiling)) - var(--ui-glass-card-floor, var(--ui-glass-sheet-floor))) / (var(--ui-glass-card-ceiling, var(--ui-glass-sheet-ceiling)) + var(--ui-glass-card-floor, var(--ui-glass-sheet-floor))))) brightness(calc(var(--ui-glass-card-ceiling, var(--ui-glass-sheet-ceiling)) + var(--ui-glass-card-floor, var(--ui-glass-sheet-floor))))',
    );
    // The squeeze comes last, so whatever saturate() did, every backdrop channel ends in [floor, ceiling].
    expect(base['--ui-glass-card-clear-filter'].indexOf('saturate')).toBeLessThan(base['--ui-glass-card-clear-filter'].indexOf('contrast'));
  });

  it('clear card: a light tint and a strong blur in every theme, and AA text, muted text, primary and status colours over pure white and pure black', () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const surface = t.color('--ui-color-surface')!;
      const [tint, floor, ceiling, blur, sat] = [t.num('--ui-glass-card-clear-tint'), t.num('--ui-glass-card-floor'), t.num('--ui-glass-card-ceiling'), t.raw('--ui-glass-card-clear-blur'), t.num('--ui-glass-card-clear-saturate')];
      if (!(floor >= 0 && ceiling <= 1 && ceiling - floor >= 0.05)) fails.push(`${name}: card range ${floor}-${ceiling} shows too little`);
      if (!(tint > 0 && tint <= 0.2)) fails.push(`${name}: card clear tint ${tint}`);
      if (!/^\d+px$/.test(blur) || parseFloat(blur) <= parseFloat(t.raw('--ui-glass-blur'))) fails.push(`${name}: card clear blur ${blur} is not stronger than the frosted card's ${t.raw('--ui-glass-blur')}`);
      if (!(sat >= 1 && sat <= 2)) fails.push(`${name}: card clear saturate ${sat}`);
      for (const [where, v] of [['black', floor], ['white', ceiling]] as const) {
        const g = v * 255;
        const panel = over([surface[0], surface[1], surface[2], tint], [g, g, g, 1]);
        for (const [fg, need] of [['text', 4.5], ['text-muted', 4.5], ['primary', 4.5], ['success', 4.5], ['danger', 4.5], ['warning', 3], ['icon', 3]] as const) {
          const c = t.color(`--ui-color-${fg}`);
          if (!c) continue;
          const r = contrast(c, panel);
          if (r < need) fails.push(`${name}: ${fg} on a clear card over ${where} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  // ── Liquid card glass (ui-card glassStrength 'liquid', 0.102.0) ──
  // Apple-style liquid glass: transparency first. It deliberately does not promise AA over any backdrop
  // (frosted and clear above do); it is for a scrimmed backdrop, with a text halo instead of a veil.
  it('liquid card: at least 80% transparent in every theme, a light blur and saturation, and no squeeze', () => {
    expect(base['--ui-glass-liquid-bg']).toBe('color-mix(in srgb, var(--ui-color-surface) calc(var(--ui-glass-liquid-tint) * 100%), transparent)');
    expect(base['--ui-glass-liquid-filter']).toBe('blur(var(--ui-glass-liquid-blur)) saturate(var(--ui-glass-liquid-saturate))');
    expect(base['--ui-glass-liquid-filter']).not.toMatch(/contrast|brightness/);
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const [tint, blur, sat] = [t.num('--ui-glass-liquid-tint'), t.raw('--ui-glass-liquid-blur'), t.num('--ui-glass-liquid-saturate')];
      if (!(tint > 0 && tint <= 0.2)) fails.push(`${name}: liquid tint ${tint}, needs 0-0.2`);
      if (!/^\d+px$/.test(blur) || parseFloat(blur) < 2 || parseFloat(blur) > 4) fails.push(`${name}: liquid blur ${blur}, needs 2-4px`);
      if (!(sat >= 1.2 && sat <= 1.8)) fails.push(`${name}: liquid saturate ${sat}`);
      for (const k of ['--ui-glass-liquid-rim', '--ui-glass-liquid-rim-shade', '--ui-glass-liquid-edge', '--ui-glass-liquid-sheen', '--ui-glass-liquid-text-halo']) {
        if (!t.raw(k)) fails.push(`${name}: ${k} missing`);
      }
    }
    expect(fails).toEqual([]);
    expect(base['--ui-glass-liquid-text-halo']).toContain('var(--ui-color-bg)');
  });

  // ── Clear glass (glassStrength 'clear', the default since 0.41.3) ──
  // Made for a map in the theme's own brightness. The colours MapTiler's dataviz and dataviz-dark
  // styles draw Malé in (sampled from real tiles at zoom 15-16, every colour covering more than 0.2%
  // of a 390x844 view: water, buildings, land, parks, roads; the darkest of the light style and the
  // lightest of the dark one are the realistic worst cases). Thin label text is blurred into its ground.
  const lightMap = ['#d1e6e9', '#d2e7ea', '#dedede', '#e1e1e1', '#e6e6e6', '#edf5e1', '#faf9f9', '#ffffff'];
  const darkMap = ['#000000', '#141414', '#222222', '#292929', '#323232'];
  /** CSS saturate(s) in sRGB, as the Filter Effects spec defines it. */
  const saturate = (s: number, [r, g, b]: number[]) => [
    (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b,
    (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b,
    (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b,
  ].map((v) => Math.min(1, Math.max(0, v)));
  const clearPanel = (t: ReturnType<typeof resolve>, hex: string): Rgba => {
    const surface = t.color('--ui-color-surface')!;
    const [tint, floor, ceiling, sat] = [t.num('--ui-glass-clear-tint'), t.num('--ui-glass-clear-floor'), t.num('--ui-glass-clear-ceiling'), t.num('--ui-glass-clear-saturate')];
    const ground = parseColor(hex)!.slice(0, 3).map((v) => floor + (ceiling - floor) * (v / 255));
    const seen = saturate(sat, ground).map((v) => v * 255);
    return over([surface[0], surface[1], surface[2], tint], [seen[0], seen[1], seen[2], 1]);
  };
  const isDark = (t: ReturnType<typeof resolve>) => {
    const s = t.color('--ui-color-surface')!;
    return contrast([0, 0, 0, 1], s) < contrast([255, 255, 255, 1], s);
  };

  it('clear: derives its tint and filter with the maths this spec models (squeeze, then saturate)', () => {
    expect(base['--ui-glass-clear-bg']).toBe('color-mix(in srgb, var(--ui-color-surface) calc(var(--ui-glass-clear-tint) * 100%), transparent)');
    expect(base['--ui-glass-clear-filter']).toBe(
      'blur(var(--ui-glass-clear-blur)) contrast(calc((var(--ui-glass-clear-ceiling) - var(--ui-glass-clear-floor)) / (var(--ui-glass-clear-ceiling) + var(--ui-glass-clear-floor)))) brightness(calc(var(--ui-glass-clear-ceiling) + var(--ui-glass-clear-floor))) saturate(var(--ui-glass-clear-saturate))',
    );
    // saturate() keeps a grey grey and pushes a colour away from it.
    expect(saturate(1.8, [0.5, 0.5, 0.5]).map((v) => +v.toFixed(9))).toEqual([0.5, 0.5, 0.5]);
    const water = saturate(1.8, [0.82, 0.9, 0.91]);
    expect(water[2] - water[0]).toBeGreaterThan(0.09);
  });

  it('clear: is clearly see-through in every theme, far more than frosted, with a light blur and tint', () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const [tint, floor, ceiling, blur, sat] = [t.num('--ui-glass-clear-tint'), t.num('--ui-glass-clear-floor'), t.num('--ui-glass-clear-ceiling'), t.raw('--ui-glass-clear-blur'), t.num('--ui-glass-clear-saturate')];
      // How much of the map's own contrast comes through: the squeeze times what the tint leaves.
      const through = (1 - tint) * (ceiling - floor);
      const frosted = (1 - t.num('--ui-glass-sheet-tint')) * (t.num('--ui-glass-sheet-ceiling') - t.num('--ui-glass-sheet-floor'));
      if (!(floor >= 0 && ceiling <= 1 && ceiling > floor)) fails.push(`${name}: clear range ${floor}-${ceiling}`);
      if (!(through >= 0.4)) fails.push(`${name}: only ${(through * 100).toFixed(0)}% of the map's contrast shows through clear glass, needs 40%`);
      if (!(through >= 1.5 * frosted)) fails.push(`${name}: clear (${through.toFixed(2)}) is not clearer than frosted (${frosted.toFixed(2)})`);
      if (!(tint > 0 && tint <= 0.2)) fails.push(`${name}: clear tint ${tint} is a heavy tint`);
      if (!/^\d+px$/.test(blur) || parseFloat(blur) < 2 || parseFloat(blur) > 4) fails.push(`${name}: clear blur ${blur} (2-4px keeps roads recognisable)`);
      if (!(sat >= 1 && sat <= 2)) fails.push(`${name}: saturate ${sat}`);
    }
    expect(fails).toEqual([]);
  });

  it("clear: keeps text, muted text, primary and status colours AA and icons 3:1 over a map in the theme's brightness", () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      for (const hex of isDark(t) ? darkMap : lightMap) {
        const panel = clearPanel(t, hex);
        for (const [fg, need] of [['text', 4.5], ['text-muted', 4.5], ['primary', 4.5], ['success', 4.5], ['danger', 4.5], ['warning', 3], ['icon', 3]] as const) {
          const c = t.color(`--ui-color-${fg}`);
          if (!c) continue;
          const r = contrast(c, panel);
          if (r < need) fails.push(`${name}: ${fg} on clear glass over ${hex} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('keeps fields solid inside: inputs, selects and textareas paint the opaque surface', () => {
    for (const f of ['form/src/input.ts', 'form/src/select.ts', 'form/src/textarea.ts']) {
      expect(componentCss(readFileSync(join(root, f), 'utf8'))).toMatch(/background:\s*var\(--ui-color-surface\)/);
    }
    for (const name of names) expect(resolve(name).color('--ui-color-surface')?.[3]).toBe(1);
  });

  for (const [file, sel, frosted, solid] of [
    ['dialog/src/bottom-sheet.ts', ':host(.glass) .sheet', ':host(.glass.frosted) .sheet', 'var(--ui-color-surface)'],
    ['layout/src/floating-panel.ts', ':host(.glass)', ':host(.glass.frosted)', 'var(--ui-color-surface-raised)'],
  ] as const) {
    it(`${file}: glass blurs and tints, and falls back to solid without backdrop-filter or under reduced transparency`, () => {
      const text = withoutComments(componentCss(readFileSync(join(root, file), 'utf8')));
      const rule = (scope: string, which: string = sel) => {
        const at = text.indexOf(scope);
        expect(at, scope).toBeGreaterThanOrEqual(0);
        const inner = text.slice(at);
        const m = inner.match(new RegExp(which.replace(/[().]/g, '\\$&') + '\\s*\\{([^}]*)\\}'));
        expect(m, `${scope} ${sel}`).toBeTruthy();
        return m![1];
      };
      // Clear (the default glassStrength, 0.41.3) on .glass; the 0.41.2 frosted recipe on .glass.frosted.
      const glass = rule(sel + ' {');
      expect(glass).toMatch(/background:\s*var\(--ui-glass-clear-bg\)/);
      expect(glass).toMatch(/(^|[\s;])backdrop-filter:\s*var\(--ui-glass-clear-filter\)/);
      expect(glass).toMatch(/-webkit-backdrop-filter:\s*var\(--ui-glass-clear-filter\)/);
      const thick = rule(frosted + ' {', frosted);
      expect(thick).toMatch(/background:\s*var\(--ui-glass-sheet-bg\)/);
      expect(thick).toMatch(/(^|[\s;])backdrop-filter:\s*var\(--ui-glass-sheet-filter\)/);
      expect(thick).toMatch(/-webkit-backdrop-filter:\s*var\(--ui-glass-sheet-filter\)/);
      // The solid fallbacks name the frosted selector too: it is more specific than .glass alone.
      for (const scope of ['@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))', '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)']) {
        const at = text.indexOf(scope);
        expect(at, scope).toBeGreaterThanOrEqual(0);
        const m = text.slice(at).match(/\{\s*([^{}]+)\{([^}]*)\}/);
        expect(m, scope).toBeTruthy();
        const sels = m![1].split(',').map((x) => x.trim());
        expect(sels, scope).toEqual(expect.arrayContaining([sel, frosted]));
        expect(m![2]).toContain(`background: ${solid}`);
        if (scope.startsWith('@media')) expect(m![2]).toMatch(/(^|[\s;])backdrop-filter:\s*none/);
      }
    });
  }

  // ── Map routes (ui-map routes, 0.42.0) ──
  // The colours MapTiler's streets-v2 and streets-v2-dark styles draw Male and Hulhumale in (real
  // tiles at zoom 15-16, every colour covering more than 0.2%: water 84caf9, land, roads, parks;
  // dark: ground 162030, roads 365485, grey 545454), alongside the dataviz ones above.
  const streetsLight = ['#84caf9', '#fefefe', '#f5f0e4', '#ededed', '#fcf5cd', '#e9e4d9', '#f2ecd6', '#e8e3d1', '#e4ecd7', '#dae9c7', '#e4e0d6', '#e6e4d5'];
  const streetsDark = ['#162030', '#151f2f', '#162132', '#365485', '#545454', '#25364e', '#243650', '#16465a', '#2c3758', '#2c405f', '#2e4870'];

  it('route lines: every tone holds 3:1 against the map tiles (streets-v2, dataviz) in the theme’s brightness and against the casing', () => {
    const fails: string[] = [];
    for (const name of names) {
      const t = resolve(name);
      const casing = t.color('--ui-map-route-casing');
      if (!casing || casing[3] !== 1) {
        fails.push(`${name}: route casing unreadable or translucent`);
        continue;
      }
      const tiles = (isDark(t) ? [...darkMap, ...streetsDark] : [...lightMap, ...streetsLight]).map((h) => parseColor(h)!);
      for (const tone of ['primary', 'muted', 'success', 'warning', 'danger']) {
        const raw = t.color(`--ui-map-route-${tone}`);
        if (!raw) {
          fails.push(`${name}: --ui-map-route-${tone} unreadable`);
          continue;
        }
        const line = over(raw, casing); // the line is drawn over its casing
        const worst = Math.min(...tiles.map((g) => contrast(line, g)));
        if (worst < 3) fails.push(`${name}: ${tone} route is ${worst.toFixed(2)}:1 over the tiles, needs 3:1`);
        const c = contrast(line, casing);
        if (c < 3) fails.push(`${name}: ${tone} route is ${c.toFixed(2)}:1 on its casing, needs 3:1`);
      }
    }
    expect(names.length).toBe(37);
    expect(fails).toEqual([]);
  });
});

/* ── Premium tier metals on ui-badge (0.47.8) ─────────────────────────────────────────────────────── */

describe('badge tier metals', () => {
  const blocks: Record<string, Record<string, string>> = {};
  for (const file of ['styles/tokens.css', 'styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-liquid.css', 'styles/theme-artsies.css']) {
    const text = withoutComments(readFileSync(join(root, file), 'utf8'));
    for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const decls = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
      for (const sel of m[1].split(',').map((s) => s.trim())) blocks[sel] = { ...blocks[sel], ...decls };
    }
  }
  const base = { ...blocks[':root'], ...blocks['[data-theme]'] };
  const names = Object.keys(blocks).filter((k) => /^\[data-theme="[\w-]+"\]$/.test(k));
  const tiers = ['gold', 'platinum', 'premium'] as const;

  function reader(vars: Record<string, string>) {
    const get = (k: string, depth = 0): Rgba | null => {
      const v = vars[k] ?? '';
      const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
      return ref && depth < 8 ? get(ref[1], depth + 1) : parseColor(v);
    };
    return get;
  }

  it('sees every theme', () => {
    expect(names.length).toBeGreaterThanOrEqual(27);
  });

  it('holds AA for the text on every stop of the sheen, in every theme', () => {
    const fails: string[] = [];
    for (const sel of names) {
      const vars = { ...base, ...blocks[sel] };
      const get = reader(vars);
      for (const tier of tiers) {
        const stops = [...(vars[`--ui-gradient-tier-${tier}`] ?? '').matchAll(/var\((--ui-[\w-]+)\)/g)].map((m) => m[1]);
        if (stops.length < 2) fails.push(`${sel}: ${tier} has no sheen`);
        for (const stop of stops) {
          const r = contrast(get(`--ui-tier-${tier}-contrast`)!, get(stop)!);
          if (r < 4.5) fails.push(`${sel}: ${tier} text on ${stop} is ${r.toFixed(2)}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('keeps the pill visible on every page: its edge or its fill at 3:1', () => {
    const fails: string[] = [];
    let checked = 0;
    for (const sel of names) {
      const get = reader({ ...base, ...blocks[sel] });
      const bg = get('--ui-color-bg');
      if (!bg) { fails.push(`${sel}: no readable page colour`); continue; }
      for (const tier of tiers) {
        for (const g of ['--ui-color-bg', '--ui-color-surface', '--ui-color-surface-raised']) {
          const raw = get(g);
          if (!raw) continue; // a colour-mix() surface; bg is always checked
          const ground = over(raw, bg);
          checked++;
          const best = Math.max(contrast(get(`--ui-tier-${tier}-border`)!, ground), contrast(get(`--ui-tier-${tier}`)!, ground));
          if (best < 3) fails.push(`${sel}: ${tier} on ${g} is ${best.toFixed(2)}:1`);
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(names.length * tiers.length);
    expect(fails).toEqual([]);
  });

  it('reads as the metal: gold warm, platinum cool and light, and they differ', () => {
    const get = reader(base);
    const gold = get('--ui-tier-gold')!;
    const platinum = get('--ui-tier-platinum')!;
    expect(gold[0] - gold[2]).toBeGreaterThan(120);
    expect(platinum[2]).toBeGreaterThan(platinum[0]);
    expect(lum(platinum)).toBeGreaterThan(0.5);
  });

  it('reads premium as violet, with white text, darker than the other metals', () => {
    const get = reader(base);
    const premium = get('--ui-tier-premium')!;
    expect(premium[2]).toBeGreaterThan(premium[0]);
    expect(premium[0]).toBeGreaterThan(premium[1]);
    expect(lum(premium)).toBeLessThan(lum(get('--ui-tier-gold')!));
    expect(contrast(get('--ui-tier-premium-contrast')!, [255, 255, 255, 1])).toBeLessThan(1.05);
  });

  it('keeps hover and pressed on the line between the two stops, so the label never drops below AA', () => {
    // ui-button [tier] washes the light stop over the sheen on hover and the base on press. Every
    // channel moving the same way from base to light makes each wash's luminance sit between the two.
    const get = reader(base);
    for (const tier of tiers) {
      const [a, b] = [get(`--ui-tier-${tier}`)!, get(`--ui-tier-${tier}-light`)!];
      for (let i = 0; i < 3; i++) expect(b[i], `${tier} channel ${i}`).toBeGreaterThanOrEqual(a[i]);
    }
  });

  it('draws a tier focus ring in its edge colour at 3:1 on every page', () => {
    const fails: string[] = [];
    for (const sel of names) {
      const get = reader({ ...base, ...blocks[sel] });
      const bg = get('--ui-color-bg')!;
      for (const tier of tiers) {
        const r = contrast(get(`--ui-tier-${tier}-border`)!, bg);
        if (r < 3) fails.push(`${sel}: ${tier} ring is ${r.toFixed(2)}:1 on the page`);
      }
    }
    expect(fails).toEqual([]);
  });
});

/* ── Liquid themes (theme-liquid.css): brand, backdrop and glass ──────────────────────────────────── */

describe('liquid themes', () => {
  const text = withoutComments(readFileSync(join(root, 'styles/theme-liquid.css'), 'utf8'));
  const blocks: Record<string, Record<string, string>> = {};
  for (const m of text.matchAll(/\[data-theme="([\w-]+)"\]\s*\{([^}]*)\}/g)) {
    blocks[m[1]] = Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+|color-scheme):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
  }
  const col = (name: string, k: string) => {
    const c = parseColor(blocks[name][k] ?? '');
    if (!c) throw new Error(`${name}: ${k} unreadable (${blocks[name][k]})`);
    return c;
  };
  const mixed = (a: Rgba, b: Rgba, k: number): Rgba => [0, 1, 2].map((i) => a[i] * k + b[i] * (1 - k)).concat(1) as Rgba;
  const pct = (v: string) => parseFloat(v) / 100;

  it('defines all fourteen themes, each night theme with exactly the token set of its day twin', () => {
    expect(Object.keys(blocks).sort()).toEqual([...LIQUID].sort());
    for (const day of ['rugged', 'glacier', 'oxblood', 'graphite', 'cocoa', 'violet', 'harbour']) {
      const keys = (n: string) => Object.keys(blocks[n]).sort();
      expect(keys(day).length, day).toBeGreaterThan(55);
      expect(keys(`${day}-dark`), day).toEqual(keys(day));
      expect(blocks[day]['color-scheme']).toBe('light');
      expect(blocks[`${day}-dark`]['color-scheme']).toBe('dark');
      // A night canvas, and the day canvas colour as its ink.
      const night = col(`${day}-dark`, '--ui-color-bg');
      expect(contrast(night, [0, 0, 0, 1]), day).toBeLessThan(1.5);
      expect(contrast(col(`${day}-dark`, '--ui-color-text'), night), day).toBeGreaterThan(7);
    }
  });

  it('keeps the brand colours exactly as given (60% main, 30% second, 10% accent; the ink of each night theme)', () => {
    const brand: Record<string, [string, string, string, string?]> = {
      rugged: ['#D8C3A0', '#5B5E3C', '#FFD21F'],
      'rugged-dark': ['#1E2015', '#5B5E3C', '#FFD21F', '#D8C3A0'],
      glacier: ['#F1F3F4', '#9CC6E0', '#E4002B'],
      'glacier-dark': ['#0E1A24', '#2F5670', '#FF2D4F', '#F1F3F4'],
      oxblood: ['#F2EADB', '#2B2B2E', '#7A0C1E'],
      'oxblood-dark': ['#1C1C1F', '#3A3633', '#A3162E', '#F2EADB'],
      graphite: ['#ECEDEF', '#5A5F6B', '#E84A00'],
      'graphite-dark': ['#1A1B1F', '#5A5F6B', '#FF5A0A', '#ECEDEF'],
      cocoa: ['#EEE4D6', '#3A2A21', '#E3173E'],
      'cocoa-dark': ['#1F1612', '#3A2A21', '#F2385A', '#EEE4D6'],
      violet: ['#E9ECEF', '#111316', '#7B4DFF'],
      'violet-dark': ['#111316', '#2A2D33', '#8F6BFF', '#E9ECEF'],
      harbour: ['#F2F5FA', '#1B3A6B', '#C9A227'],
      'harbour-dark': ['#0A1426', '#1E3560', '#D9B44A', '#E6ECF5'],
    };
    for (const [name, [main, second, accent, ink]] of Object.entries(brand)) {
      const b = blocks[name];
      expect([b['--ui-liquid-main'], b['--ui-liquid-second'], b['--ui-liquid-accent']], name).toEqual([main, second, accent]);
      expect(b['--ui-color-bg'], name).toBe(main);
      expect(b['--ui-color-accent'], name).toBe(accent);
      if (ink) expect(b['--ui-liquid-ink'], name).toBe(ink);
    }
  });

  it('gives harbour a navy primary, a gold accent and its own distinct status colours, AA on every surface', () => {
    // A government-service navy: the primary is navy by day (white label), lifted to a readable blue by night;
    // unlike the other liquid themes it defines --ui-color-info, so success, info, warning, danger and
    // neutral (text-muted) never share a colour and each tone tile reads differently.
    const hue = ([r, g, b]: Rgba) => {
      const [x, y, z] = [r / 255, g / 255, b / 255];
      const max = Math.max(x, y, z);
      const d = max - Math.min(x, y, z);
      if (d === 0) return 0;
      const h = max === x ? ((y - z) / d) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
      return (h * 60 + 360) % 360;
    };
    const sat = ([r, g, b]: Rgba) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    expect(blocks['harbour']['--ui-color-primary']).toBe('#1B3A6B');
    expect(blocks['harbour']['--ui-color-primary-contrast']).toBe('#FFFFFF');
    expect(blocks['harbour-dark']['--ui-color-primary-contrast']).toBe('#0A1426');
    const fails: string[] = [];
    for (const name of ['harbour', 'harbour-dark']) {
      const primary = col(name, '--ui-color-primary');
      // Navy / blue primary, gold accent.
      expect(hue(primary), `${name} primary hue`).toBeGreaterThan(205);
      expect(hue(primary), `${name} primary hue`).toBeLessThan(230);
      expect(hue(col(name, '--ui-color-accent')), `${name} accent hue`).toBeGreaterThan(38);
      expect(hue(col(name, '--ui-color-accent')), `${name} accent hue`).toBeLessThan(52);
      expect(contrast(col(name, '--ui-color-primary-contrast'), primary), name).toBeGreaterThanOrEqual(4.5);
      expect(contrast(col(name, '--ui-color-info-contrast'), col(name, '--ui-color-info')), name).toBeGreaterThanOrEqual(4.5);
      expect(contrast(col(name, '--ui-color-accent-contrast'), col(name, '--ui-color-accent')), name).toBeGreaterThanOrEqual(4.5);
      // Each status colour is its own hue family (and info is a clear blue, not the primary or the grey).
      const status: [string, Rgba][] = ['success', 'info', 'warning', 'danger'].map((k) => [k, col(name, `--ui-color-${k}`)]);
      expect(blocks[name]['--ui-color-info'].toLowerCase(), name).not.toBe(blocks[name]['--ui-color-primary'].toLowerCase());
      const info = col(name, '--ui-color-info');
      expect(hue(info), `${name} info hue`).toBeGreaterThan(190);
      expect(hue(info), `${name} info hue`).toBeLessThan(215);
      expect(sat(info), `${name} info saturation`).toBeGreaterThan(sat(col(name, '--ui-color-text-muted')) + 0.3);
      for (let i = 0; i < status.length; i++) {
        for (let j = i + 1; j < status.length; j++) {
          const d = apart(hue(status[i][1]), hue(status[j][1]));
          if (d < 25) fails.push(`${name}: ${status[i][0]} and ${status[j][0]} are only ${d.toFixed(0)}deg apart`);
        }
      }
      for (const g of ['bg', 'surface', 'surface-raised']) {
        const ground = col(name, `--ui-color-${g}`);
        for (const [k, need] of [['text', 7], ['text-muted', 4.5], ['primary', 4.5], ['info', 4.5], ['success', 4.5], ['danger', 4.5], ['warning', 4.5]] as const) {
          const r = contrast(col(name, `--ui-color-${k}`), ground);
          if (r < need) fails.push(`${name}: ${k} on ${g} is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('builds the brand gradient from brand colours that read on the page, with a label that holds 4.5:1 on every stop', () => {
    // Brand buttons put the label on it; .ui-gradient-text paints it straight onto the page (display type: 3:1).
    const fails: string[] = [];
    for (const name of LIQUID) {
      const b = blocks[name];
      const stops = [...b['--ui-gradient-brand'].matchAll(/#[0-9a-fA-F]{6}/g)].map((m) => m[0]);
      expect(stops.length, name).toBeGreaterThanOrEqual(2);
      const raw = ['--ui-liquid-main', '--ui-liquid-second', '--ui-liquid-accent', '--ui-liquid-ink'].map((k) => b[k].toLowerCase());
      expect(stops.some((s) => raw.includes(s.toLowerCase())), `${name}: a raw brand colour in the gradient`).toBe(true);
      for (const s of stops) {
        const r = contrast(col(name, '--ui-gradient-brand-contrast'), parseColor(s)!);
        if (r < 4.5) fails.push(`${name}: brand label on ${s} is ${r.toFixed(2)}:1`);
        const t = contrast(parseColor(s)!, col(name, '--ui-color-bg'));
        if (t < 3) fails.push(`${name}: gradient text stop ${s} on the page is ${t.toFixed(2)}:1`);
      }
    }
    expect(fails).toEqual([]);
  });

  /*
   * ui-liquid-backdrop pools the second and accent colours into the main one, at most at the theme's
   * --ui-liquid-*-strength. Page text sits straight on the backdrop and glass panels over it, so check
   * both on the strongest pool of each colour (the blur only ever makes a pool weaker).
   */
  it('keeps page text and glass panels readable on the strongest pool of the backdrop', () => {
    const fails: string[] = [];
    for (const name of LIQUID) {
      const b = blocks[name];
      const main = col(name, '--ui-liquid-main');
      const pools: [string, Rgba][] = [
        ['main', main],
        ['second', mixed(col(name, '--ui-liquid-second'), main, pct(b['--ui-liquid-second-strength']))],
        ['accent', mixed(col(name, '--ui-liquid-accent'), main, pct(b['--ui-liquid-accent-strength']))],
        // The sheen: the glass highlight at the backdrop's brightest sheen opacity (0.28, fx/src/liquid.ts).
        ['sheen', over([...col(name, '--ui-glass-highlight-top').slice(0, 3), col(name, '--ui-glass-highlight-top')[3] * 0.28] as Rgba, main)],
      ];
      const glass = col(name, '--ui-glass-bg');
      expect(glass[3], `${name}: glass is see-through`).toBeLessThan(1);
      for (const [pool, ground] of pools) {
        for (const [fg, need] of [['text', 4.5], ['text-muted', 4.5], ['primary', 4.5], ['icon', 3]] as const) {
          const r = contrast(col(name, `--ui-color-${fg}`), ground);
          if (r < need) fails.push(`${name}: ${fg} on the ${pool} pool is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
        const panel = over(glass, ground);
        for (const [fg, need] of [['text', 7], ['text-muted', 4.5], ['primary', 4.5], ['success', 4.5], ['danger', 4.5], ['warning', 3], ['icon', 3]] as const) {
          const r = contrast(col(name, `--ui-color-${fg}`), panel);
          if (r < need) fails.push(`${name}: ${fg} on glass over the ${pool} pool is ${r.toFixed(2)}:1, needs ${need}:1`);
        }
      }
    }
    expect(fails).toEqual([]);
  });

  it('keeps control edges, an off switch and the primary hover readable', () => {
    const fails: string[] = [];
    for (const name of LIQUID) {
      for (const g of ['bg', 'surface', 'surface-raised']) {
        const ground = col(name, `--ui-color-${g}`);
        for (const k of ['--ui-color-border-strong', '--ui-switch-track']) {
          const r = contrast(col(name, k), ground);
          if (r < 3) fails.push(`${name}: ${k} on ${g} is ${r.toFixed(2)}:1`);
        }
      }
      const r = contrast(col(name, '--ui-color-primary-contrast'), col(name, '--ui-color-primary-hover'));
      if (r < 4.5) fails.push(`${name}: primary-contrast on primary-hover is ${r.toFixed(2)}:1`);
    }
    expect(fails).toEqual([]);
  });

  it('lights a glass rim brighter on the top edge, and leaves it transparent in every other theme', () => {
    for (const name of LIQUID) {
      const [top, edge] = [col(name, '--ui-glass-highlight-top'), col(name, '--ui-glass-highlight-edge')];
      expect(top[3], name).toBeGreaterThan(edge[3]);
      expect(edge[3], name).toBeGreaterThan(0);
    }
    const tokens = withoutComments(readFileSync(join(root, 'styles/tokens.css'), 'utf8'));
    expect(tokens).toMatch(/--ui-glass-highlight-top:\s*transparent;/);
    expect(tokens).toMatch(/--ui-glass-highlight-edge:\s*transparent;/);
    expect(tokens).toMatch(/--ui-glass-highlight:\s*inset 0 1px 0 0 var\(--ui-glass-highlight-top\), inset 0 0 0 1px var\(--ui-glass-highlight-edge\);/);
    for (const file of ['styles/theme-palettes.css', 'styles/theme-dark-orange.css', 'styles/theme-maldives.css', 'styles/theme-addu-tourism-branding.css']) {
      expect(readFileSync(join(root, file), 'utf8'), file).not.toContain('--ui-glass-highlight');
    }
  });

  it('draws the rim on every glass surface in the library', () => {
    // A rule that paints a component as glass (its selector names the glass class and it sets a glass
    // background) also composes the rim into its shadow.
    const missing: string[] = [];
    let seen = 0;
    for (const { file, text: cssText } of css) {
      for (const m of withoutComments(cssText).matchAll(/([^{}]*\.glass[^{}]*)\{([^}]*)\}/g)) {
        if (!/background:\s*var\(--ui-glass-(bg|panel-bg|clear-bg)\)/.test(m[2])) continue;
        seen++;
        if (!m[2].includes('var(--ui-glass-highlight)')) missing.push(`${file}: ${m[1].trim()}`);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(17);
    expect(missing).toEqual([]);
  });
});

/* ── Navy, the default colour system (tokens.css), and its retired Winter names ──────────────────── */

describe('navy', () => {
  const text = withoutComments(readFileSync(join(root, 'styles/tokens.css'), 'utf8'));
  const blocks: { sels: string[]; decls: Record<string, string> }[] = [...text.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({
    sels: m[1].split(',').map((x) => x.trim()),
    decls: Object.fromEntries([...m[2].matchAll(/(--ui-[\w-]+|color-scheme):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])),
  }));
  /** Every declaration that reaches an element carrying only data-theme="name" (no :root). */
  const tokensFor = (name: string) => {
    const out: Record<string, string> = {};
    for (const b of blocks) if (b.sels.includes(`[data-theme="${name}"]`) || b.sels.includes('[data-theme]')) Object.assign(out, b.decls);
    return out;
  };
  const primitives = Object.assign({}, ...blocks.filter((b) => b.sels.length === 1 && b.sels[0] === ':root').map((b) => b.decls));

  it('resolves winterDark and winterLight to exactly the tokens of navy-dark and navy, as dark and light do', () => {
    for (const [alias, navy, short] of [['winterDark', 'navy-dark', 'dark'], ['winterLight', 'navy', 'light']]) {
      const n = tokensFor(navy);
      expect(Object.keys(n).length, navy).toBeGreaterThan(60);
      expect(tokensFor(alias), alias).toEqual(n);
      expect(tokensFor(short), short).toEqual(n);
      // Every block that names one of the three names names all three.
      for (const b of blocks) {
        const has = [alias, navy, short].map((t) => b.sels.some((s) => s.startsWith(`[data-theme="${t}"]`)));
        if (has.some(Boolean)) expect(has, b.sels.join(', ')).toEqual([true, true, true]);
      }
    }
  });

  it('builds on the three brand colours, with no Winter primitive left', () => {
    expect(primitives['--ui-navy-midnight']).toBe('#0f1433');
    expect(primitives['--ui-navy-powder']).toBe('#c9d6ff');
    expect(primitives['--ui-navy-sunflower']).toBe('#ffc93c');
    expect(text).not.toMatch(/--ui-winter-/);
    const resolve = (vars: Record<string, string>, k: string, depth = 0): string => {
      const v = vars[k] ?? primitives[k] ?? '';
      const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
      return ref && depth < 5 ? resolve(vars, ref[1], depth + 1) : v;
    };
    const dark = tokensFor('navy-dark');
    const light = tokensFor('navy');
    // Dark: Midnight canvas, Powder ink and secondary, Sunflower primary. Light: Midnight ink, and a
    // Sunflower deepened to AA as the primary (Sunflower itself stays the accent fill).
    expect(resolve(dark, '--ui-color-bg')).toBe('#0f1433');
    expect(resolve(dark, '--ui-color-text')).toBe('#c9d6ff');
    expect(resolve(dark, '--ui-color-secondary')).toBe('#c9d6ff');
    expect(resolve(dark, '--ui-color-primary')).toBe('#ffc93c');
    expect(resolve(light, '--ui-color-bg')).toBe('#eef2ff');
    expect(resolve(light, '--ui-color-text')).toBe('#0f1433');
    expect(resolve(light, '--ui-color-accent')).toBe('#ffc93c');
    const lightPrimary = parseColor(resolve(light, '--ui-color-primary'))!;
    expect(contrast(lightPrimary, parseColor('#eef2ff')!)).toBeGreaterThanOrEqual(4.5);
    // Powder Blue is never a large surface on dark.
    for (const k of ['--ui-color-bg', '--ui-color-surface', '--ui-color-surface-raised', '--ui-color-surface-subtle', '--ui-color-surface-hover']) {
      expect(resolve(dark, k), k).not.toBe('#c9d6ff');
    }
  });

  it('keeps page text and glass readable on the liquid backdrop in navy and navy-dark', () => {
    const fails: string[] = [];
    for (const name of ['navy', 'navy-dark']) {
      const vars = tokensFor(name);
      const get = (k: string, depth = 0): string => {
        const v = vars[k] ?? primitives[k] ?? '';
        const ref = v.match(/^var\((--ui-[\w-]+)\)$/);
        return ref && depth < 5 ? get(ref[1], depth + 1) : v;
      };
      const c = (k: string) => parseColor(get(k))!;
      const main = c('--ui-liquid-main');
      const mix = (a: Rgba, k: number): Rgba => [0, 1, 2].map((i) => a[i] * k + main[i] * (1 - k)).concat(1) as Rgba;
      const pools: [string, Rgba][] = [
        ['main', main],
        ['second', mix(c('--ui-liquid-second'), parseFloat(get('--ui-liquid-second-strength')) / 100)],
        ['accent', mix(c('--ui-liquid-accent'), parseFloat(get('--ui-liquid-accent-strength')) / 100)],
      ];
      for (const [pool, ground] of pools) {
        for (const fg of ['text', 'text-muted', 'primary']) {
          const r = contrast(c(`--ui-color-${fg}`), ground);
          if (r < 4.5) fails.push(`${name}: ${fg} on the ${pool} pool is ${r.toFixed(2)}:1`);
        }
        const panel = over(c('--ui-glass-bg'), ground);
        const r = contrast(c('--ui-color-text'), panel);
        if (r < 7) fails.push(`${name}: text on glass over the ${pool} pool is ${r.toFixed(2)}:1`);
      }
    }
    expect(fails).toEqual([]);
  });
});

describe('icons', () => {
  it('lets an icon on a filled surface follow the text colour: a theme icon colour is chosen for neutral surfaces', () => {
    const contrast = /(?<![-\w])color:\s*(?:var\(--ui-color-(?:[\w-]*contrast|on-[\w-]+)\)|#fff\b|white\b)/;
    const reset = /hugeicons-icon[^{}]*\{[^}]*(?<![-\w])color:\s*(?:inherit|currentColor)/i;
    let seen = 0;
    const wrong: string[] = [];
    for (const { file, text } of sources) {
      if (!text.includes('<hugeicons-icon')) continue;
      const rules = withoutComments(componentCss(text));
      if (reset.test(rules)) continue;
      for (const m of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!contrast.test(m[2])) continue;
        seen++;
        if (!m[2].includes('--ui-color-icon: currentColor')) wrong.push(`${file}: ${m[1].trim().replace(/\s+/g, ' ')}`);
      }
    }
    expect(seen).toBeGreaterThan(20);
    expect(wrong).toEqual([]);
  });

  it('sets a stroke width on every hugeicons-icon: without one the icon is drawn blank', () => {
    let seen = 0;
    const blank: string[] = [];
    for (const { file, text } of sources) {
      for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/<hugeicons-icon\b(?:"[^"]*"|[^>"])*>/g)) {
        seen++;
        if (!m[0].includes('strokeWidth')) blank.push(`${file}: ${m[0].replace(/\s+/g, ' ')}`);
      }
    }
    expect(seen).toBeGreaterThan(200);
    expect(blank).toEqual([]);
  });
});
