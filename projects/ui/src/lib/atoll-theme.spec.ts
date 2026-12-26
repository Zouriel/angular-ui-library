import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UI_CURRENT_THEMES } from '../../theme/src/ui-theme.service';
import { UiLink } from '../../link/src/link';
import { UiText } from '../../text/src/text';

/*
 * The atoll theme (theme-atoll.css) carries a design file's tokens, every one of them: its variables (brand, roles in
 * a light and a "navy sections" mode, space & shape, screens, a linked colour library), 24 text styles, 4 effects and
 * 4 grids. atoll-tokens.fixture.json lists them, generated from the file; these tests fail if any token is missing
 * or has drifted, and pin how the library roles read them.
 */
const fixture = JSON.parse(
  readFileSync(join(process.cwd(), 'projects/ui/src/lib/atoll-tokens.fixture.json'), 'utf8'),
) as {
  shared: Record<string, string>;
  light: Record<string, string>;
  dark: Record<string, string>;
};

describe('atoll theme', () => {
  const path = join(process.cwd(), 'projects/ui/styles/theme-atoll.css');
  const css = readFileSync(path, 'utf8');
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (selector: string, from = code) => {
    const start = from.indexOf(`${selector} {`);
    expect(start, selector).toBeGreaterThanOrEqual(0);
    return from.slice(start, from.indexOf('}', start));
  };
  const decls = (body: string) =>
    Object.fromEntries(
      [...body.matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
    );
  const BOTH = ':is([data-theme="atoll"], [data-theme="atoll-dark"])';
  const shared = decls(block(BOTH));
  const light = decls(block('[data-theme="atoll"]'));
  const dark = decls(block('[data-theme="atoll-dark"]'));
  /** A token's final value in a colour set, following var() through that set and the shared block. */
  const value = (set: Record<string, string>, name: string): string => {
    const vars = { ...shared, ...set };
    let v = vars[name];
    for (let i = 0; v?.startsWith('var(') && i < 10; i++) v = vars[v.slice(4, -1)];
    return v;
  };

  it('is a current built-in theme with its dark set', () => {
    expect(UI_CURRENT_THEMES).toContain('atoll');
    expect(UI_CURRENT_THEMES).toContain('atoll-dark');
  });

  it('declares every design token, with the exact value the design gives it', () => {
    expect(Object.keys(fixture.shared).length).toBe(233);
    for (const [name, v] of Object.entries(fixture.shared)) expect(shared[name], name).toBe(v);
  });

  it('declares every colour role in both modes, aliased as the design aliases them', () => {
    expect(Object.keys(fixture.light).length).toBe(19);
    expect(Object.keys(fixture.dark)).toEqual(Object.keys(fixture.light));
    for (const [name, v] of Object.entries(fixture.light)) expect(light[name], name).toBe(v);
    for (const [name, v] of Object.entries(fixture.dark)) expect(dark[name], name).toBe(v);
  });

  it('only aliases tokens that exist', () => {
    for (const [set, vars] of [
      ['light', light],
      ['dark', dark],
      ['shared', shared],
    ] as const) {
      for (const [name, v] of Object.entries(vars)) {
        for (const [, ref] of v.matchAll(/var\((--ui-atoll-[\w-]+)\)/g))
          expect({ ...shared, ...light, ...dark }[ref], `${set} ${name} -> ${ref}`).toBeDefined();
      }
    }
  });

  it('uses the library fonts only (Lexend, Figtree, MV Waheed, MV Faseyha), all shipped, none remote', () => {
    const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
    expect(urls.length).toBe(7);
    for (const url of urls) expect(existsSync(join(dirname(path), url)), url).toBe(true);
    const families = new Set([...css.matchAll(/font-family: "([^"]+)"/g)].map(([, f]) => f));
    expect([...families].sort()).toEqual(['Figtree', 'Lexend', 'MV Faseyha', 'MV Waheed']);
    expect(code).not.toMatch(/@import|https?:\/\//);
  });

  it('reads the library colour roles from the design roles: navy actions and headings, green links, charcoal text', () => {
    expect(value(light, '--ui-color-primary')).toBe('#19344d');
    expect(value(light, '--ui-color-primary-hover')).toBe('#10293e');
    expect(value(light, '--ui-color-primary-active')).toBe('#0b1f2e');
    expect(value(light, '--ui-heading-color')).toBe('#19344d');
    expect(value(light, '--ui-link-color')).toBe('#207040');
    expect(value(light, '--ui-color-selected')).toBe('#eaf4ec');
    expect(value(light, '--ui-color-text')).toBe('#1e2a32');
    expect(value(light, '--ui-color-text-secondary')).toBe('#44525f');
    expect(value(light, '--ui-color-text-muted')).toBe('#526474');
    expect(value(light, '--ui-color-text-disabled')).toBe('#57615e');
    expect(value(light, '--ui-control-border')).toBe('#647382');
    expect(value(light, '--ui-color-surface-subtle')).toBe('#f7f8f6');
    expect(value(light, '--ui-color-border')).toBe('#daddd7');
    expect(value(light, '--ui-color-border-focus')).toBe('#19344d');
  });

  it('draws the header 96px tall from 1024px (the v2 header frame) and icon buttons on surface/cool', () => {
    expect(code).toMatch(
      /@media \(min-width: 1024px\) \{\s*:is\(\[data-theme="atoll"\], \[data-theme="atoll-dark"\]\) \{[^}]*--ui-navbar-height: var\(--ui-atoll-space-96\);/,
    );
    expect(shared['--ui-atoll-space-96']).toBe('96px');
    expect(value(light, '--ui-color-secondary')).toBe(value(light, '--ui-atoll-surface-cool'));
    expect(value(light, '--ui-color-secondary-hover')).toBe(value(light, '--ui-atoll-navy-100'));
  });

  it('gives atoll-dark footers the v2 footer: footer navy, a raised emergency card with an amber title, Figtree titles', () => {
    expect(value(dark, '--ui-footer-bg')).toBe(value(dark, '--ui-atoll-footer-navy'));
    expect(value(dark, '--ui-footer-card-bg')).toBe(value(dark, '--ui-atoll-footer-navy-raised'));
    expect(value(dark, '--ui-footer-card-title-color')).toBe(
      value(dark, '--ui-atoll-footer-amber'),
    );
    expect(dark['--ui-footer-title-font']).toBe('var(--ui-font-default)');
    expect(value(dark, '--ui-footer-card-value-size')).toBe('20px');
  });

  it('sets the admin sidebar as 07.01: lime group words in Figtree 13 semibold, white items in medium', () => {
    expect(value(dark, '--ui-side-nav-group-color')).toBe(value(dark, '--ui-atoll-action-lime'));
    expect(dark['--ui-side-nav-group-font']).toBe('var(--ui-font-default)');
    expect(dark['--ui-side-nav-group-size']).toBe('13px');
    expect(dark['--ui-side-nav-group-weight']).toBe('600');
    expect(dark['--ui-side-nav-group-transform']).toBe('none');
    expect(dark['--ui-side-nav-group-tracking']).toBe('normal');
    expect(dark['--ui-side-nav-item-color']).toBe('var(--ui-color-text)');
    expect(dark['--ui-side-nav-item-weight']).toBe('500');
    // Items Figtree 14 on 34 with 18px icons 10 from the label; long labels wrap instead of being cut off.
    expect(dark['--ui-side-nav-item-size']).toBe('14px');
    expect(value(dark, '--ui-side-nav-item-pad-block')).toBe('8px');
    expect(dark['--ui-side-nav-item-gap']).toBe('10px');
    expect(dark['--ui-side-nav-icon-size']).toBe('18px');
    expect(dark['--ui-side-nav-label-wrap']).toBe('normal');
  });

  it('sizes status pills as v2 draws them (Figtree 13 on 24) and count bubbles 12 on 18', () => {
    expect(value(shared, '--ui-badge-font-size')).toBe('13px');
    expect(shared['--ui-badge-height']).toBe('24px');
    expect(shared['--ui-badge-pad-inline']).toBe('10px');
    expect(shared['--ui-icon-button-badge-size']).toBe('12px');
    expect(shared['--ui-icon-button-badge-box']).toBe('18px');
  });

  it('writes staff initials in lime on navy (07.01)', () => {
    expect(value(light, '--ui-avatar-primary-color')).toBe(value(light, '--ui-atoll-action-lime'));
  });

  it('makes the accent button the design main button: action lime with navy-700 text, in both sets', () => {
    // The screens draw "Start this application", "Give your view"... in action/lime #c4db6a (not the logo lime).
    for (const set of [light, dark]) {
      expect(value(set, '--ui-color-accent')).toBe(value(set, '--ui-atoll-action-lime'));
      expect(value(set, '--ui-color-accent-contrast')).toBe(value(set, '--ui-atoll-navy-700'));
    }
  });

  it('holds each library role at exactly the value of the design token its comment names, in both sets', () => {
    // Library roles hold literal colours (the contrast tooling reads them), each marked with its source token.
    let checked = 0;
    for (const selector of ['[data-theme="atoll"]', '[data-theme="atoll-dark"]']) {
      const start = css.indexOf(`${selector} {`);
      const body = css.slice(start, css.indexOf('\n}', start));
      const set = selector.includes('dark') ? dark : light;
      for (const [, name, literal, token] of body.matchAll(
        / {2}(--ui-(?!atoll-)[\w-]+): ([^;]+); \/\* (--ui-atoll-[\w-]+)/g,
      )) {
        expect(literal, `${selector} ${name}`).toBe(value(set, token));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(80);
  });

  it('keeps the brand guide status pairs (in review, done, action needed, failed)', () => {
    const pair = (k: string) => [
      value(light, `--ui-color-${k}`),
      value(light, `--ui-color-${k}-subtle`),
    ];
    expect(pair('info')).toEqual(['#244b73', '#eef4fb']);
    expect(pair('success')).toEqual(['#2f522a', '#f1f6ec']);
    expect(pair('warning')).toEqual(['#754700', '#fff4d9']);
    expect(pair('danger')).toEqual(['#962c3c', '#fff0f1']);
  });

  it('switches every role for navy sections in atoll-dark: navy-900 page, white action, lime links and focus', () => {
    expect(value(dark, '--ui-color-bg')).toBe('#0b1f2e');
    expect(value(dark, '--ui-color-surface-raised')).toBe('#10293e');
    expect(value(dark, '--ui-color-text')).toBe('#ffffff');
    expect(value(dark, '--ui-heading-color')).toBe('#ffffff');
    expect(value(dark, '--ui-color-text-muted')).toBe('#b8c6d3');
    expect(value(dark, '--ui-color-primary')).toBe('#ffffff');
    expect(value(dark, '--ui-color-primary-contrast')).toBe('#0b1f2e');
    expect(value(dark, '--ui-link-color')).toBe('#bfda70');
    expect(value(dark, '--ui-color-border-focus')).toBe('#bfda70');
    expect(value(dark, '--ui-color-selected')).toBe('#2b4a66');
    expect(block('[data-theme="atoll-dark"]')).toContain('color-scheme: dark');
  });

  it('sets every colour role in atoll-dark that atoll sets, so it works as a whole page as well as an island', () => {
    const roles = (vars: Record<string, string>) =>
      Object.keys(vars)
        .filter((k) => k.startsWith('--ui-color-'))
        .sort();
    expect(roles(dark)).toEqual(expect.arrayContaining(roles(light)));
  });

  it('colours ui-link and ui-text headings through --ui-link-color and --ui-heading-color, defaulting to the old colours', () => {
    const stylesOf = (c: unknown) =>
      ((c as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(stylesOf(UiLink)).toContain('color: var(--ui-link-color)');
    expect(stylesOf(UiLink)).toContain('color: var(--ui-link-color-hover)');
    expect(stylesOf(UiText)).toContain('color: var(--ui-heading-color)');
    const tokens = readFileSync(join(process.cwd(), 'projects/ui/styles/tokens.css'), 'utf8');
    expect(tokens).toContain('--ui-link-color: var(--ui-color-primary);');
    expect(tokens).toContain('--ui-link-color-hover: var(--ui-color-primary-hover);');
    expect(tokens).toContain('--ui-heading-color: currentColor;');
  });

  it('gives atoll-dark the same shape, size and type as atoll, so a dark page is not left on the library defaults', () => {
    for (const k of [
      '--ui-button-radius',
      '--ui-field-size',
      '--ui-font-display',
      '--ui-font-size-md',
      '--ui-page-max-width',
    ]) {
      expect(light[k], k).toBeUndefined();
      expect(dark[k], k).toBeUndefined();
      expect(shared[k], k).toBeDefined();
    }
  });

  it('is soft but not bubbly: pill buttons, fields 12, cards 20, big panels 32, 48px controls, 44px touch targets', () => {
    const get = (k: string) => value({}, k);
    expect(get('--ui-button-radius')).toBe('999px');
    expect(get('--ui-field-radius')).toBe('12px');
    expect(get('--ui-radius')).toBe('12px');
    expect(get('--ui-radius-lg')).toBe('20px');
    expect(get('--ui-radius-xl')).toBe('32px');
    expect(get('--ui-field-size')).toBe('48px');
    expect(get('--ui-size-touch')).toBe('44px');
  });

  it('uses the design effects: navy-tinted shadows and a 3px navy keyboard ring with a 2px white gap', () => {
    expect(light['--ui-shadow-1']).toBe(shared['--ui-atoll-shadow-1-resting']);
    for (const s of ['--ui-shadow-1', '--ui-shadow-2', '--ui-shadow-3'])
      expect(value(light, s), s).toMatch(/rgba\(25, 52, 77, [\d.]+\)/);
    expect(value(light, '--ui-focus-ring')).toBe(
      '0px 0px 0px 2px #ffffff, 0px 0px 0px 5px #19344d',
    );
  });

  it('sets the type from the text styles: Lexend Medium headings, Figtree 16px body, phone sizes first, desktop from 1024px', () => {
    const get = (k: string) => value({}, k);
    expect(get('--ui-font-display')).toMatch(/^"Lexend"/);
    expect(get('--ui-font-default')).toMatch(/^"Figtree"/);
    expect(get('--ui-font-weight-heading')).toBe('500');
    expect(get('--ui-font-size-md')).toBe('16px');
    expect(get('--ui-font-size-h1')).toBe('32px');
    expect(get('--ui-font-size-display-xl')).toBe('40px');
    expect(get('--ui-tracking-wide')).toBe('0.12em');
    const wide = code.slice(code.lastIndexOf('@media (min-width: 1024px)'));
    const desktop = decls(block(BOTH, wide));
    expect(desktop['--ui-font-size-h1']).toBe('var(--ui-atoll-type-desktop-heading-1-size)');
    expect(shared['--ui-atoll-type-desktop-heading-1-size']).toBe('44px');
    expect(desktop['--ui-font-size-display-xl']).toBe(
      'var(--ui-atoll-type-desktop-display-xl-size)',
    );
    expect(desktop['--ui-font-size-stat']).toBe('var(--ui-atoll-type-number-big-stat-size)');
    for (const [size, factor] of [
      ['large', '1.15'],
      ['larger', '1.3'],
    ]) {
      expect(block(`${BOTH}[data-text-size="${size}"]`, wide), size).toContain(
        `--ui-font-size-h1: calc(var(--ui-atoll-type-desktop-heading-1-size) * ${factor});`,
      );
    }
    // Same specificity as the text-size blocks, so the desktop block must come after them.
    expect(code.lastIndexOf('@media (min-width: 1024px)')).toBeGreaterThan(
      code.indexOf(`${BOTH}[data-text-size="larger"] {`),
    );
  });

  it('raises the reading size and drops tracking in Dhivehi, for both sets', () => {
    const dv = block(
      '[data-theme="atoll"]:lang(dv),\n[data-theme="atoll"] :lang(dv),\n[data-theme="atoll-dark"]:lang(dv),\n[data-theme="atoll-dark"] :lang(dv)',
    );
    expect(dv).toContain('"MV Faseyha"');
    expect(dv).toContain('"MV Waheed"');
    expect(dv).toContain('--ui-font-size-md: 18px;');
    expect(dv).toContain('--ui-line-height-body: 1.85;');
    expect(dv).toContain('--ui-tracking-wide: 0;');
  });

  it('lays out the grids: 1200px of content, margins 20 / 40, sections 64 / 96 apart', () => {
    expect(value({}, '--ui-page-gutter')).toBe('20px');
    expect(value({}, '--ui-section-pad-block')).toBe('64px');
    const px = (k: string) => parseInt(value({}, k), 10);
    expect(px('--ui-atoll-grid-desktop-frame') - 2 * px('--ui-atoll-grid-desktop-margin')).toBe(
      1200,
    );
    expect(shared['--ui-page-max-width']).toBe(
      'calc(var(--ui-atoll-grid-desktop-frame) - 2 * var(--ui-atoll-grid-desktop-margin) + 2 * var(--ui-atoll-grid-phone-margin))',
    );
    const tablet = decls(block(BOTH, code.slice(code.indexOf('@media (min-width: 600px)'))));
    expect(tablet['--ui-page-gutter']).toBe('var(--ui-atoll-grid-tablet-margin)');
    const desktop = decls(block(BOTH, code.slice(code.indexOf('@media (min-width: 1024px)'))));
    expect(desktop['--ui-section-pad-block']).toBe('var(--ui-atoll-space-96)');
  });
});
