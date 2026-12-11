import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UiAlert } from '../../alert/src/alert';
import { UiInput } from '../../form/src/input';
import { UiSelect } from '../../form/src/select';
import { UiGrid } from '../../layout/src/grid';
import { UiContainer } from '../../layout/src/container';
import { UiStack } from '../../layout/src/stack';

@Component({
  imports: [UiAlert, UiStack, UiGrid, UiInput, UiSelect],
  template: `
    <ui-alert tone="warning" [appearance]="alertApp()">Careful</ui-alert>
    <ui-stack [gap]="gap()"><div class="item">A</div></ui-stack>
    <ui-grid [gap]="gridGap()"><div class="item">B</div></ui-grid>
    <ui-input aria-label="Name" />
    <ui-select aria-label="Role" [options]="[]" />
  `,
})
class Host {
  alertApp = signal<'outline' | 'soft'>('soft');
  gap = signal<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 | 20>(5);
  gridGap = signal<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 | 20>(10);
}

const stylesOf = (c: unknown) => ((c as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');

describe('addu tokens and component updates', () => {
  it('supports appearance="soft" on ui-alert', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const alert = (f.nativeElement as HTMLElement).querySelector('.ui-alert')!;
    expect(alert.getAttribute('data-appearance')).toBe('soft');
    expect(stylesOf(UiAlert)).toContain('var(--ui-color-warning-subtle)');
  });

  it('accepts gap 5, 7 and 10 on ui-stack and ui-grid', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const stack = (f.nativeElement as HTMLElement).querySelector('.ui-stack') as HTMLElement;
    const grid = (f.nativeElement as HTMLElement).querySelector('.ui-grid') as HTMLElement;
    expect(stack.style.gap).toContain('--ui-space-5');
    expect(grid.style.gap).toContain('--ui-space-10');

    f.componentInstance.gap.set(7);
    f.componentInstance.gridGap.set(7);
    f.detectChanges();
    expect(stack.style.gap).toContain('--ui-space-7');
    expect(grid.style.gap).toContain('--ui-space-7');
  });

  it('reads --ui-field-size, --ui-field-radius and --ui-control-border-width on input and select', () => {
    for (const cmp of [UiInput, UiSelect]) {
      const s = stylesOf(cmp);
      expect(s).toContain('var(--ui-field-size)');
      expect(s).toContain('var(--ui-field-radius)');
      expect(s).toContain('var(--ui-control-border-width)');
    }
  });

  it('defines [data-text-size="large"] and [data-text-size="larger"] in tokens.css with higher specificity than [data-theme]', () => {
    const tokens = readFileSync(join(process.cwd(), 'projects/ui/styles/tokens.css'), 'utf8');
    expect(tokens).toMatch(/\[data-theme\]\[data-text-size="large"\]/);
    expect(tokens).toMatch(/\[data-theme\]\[data-text-size="larger"\]/);
    expect(tokens).toContain('--ui-font-scale: 1.15;');
    expect(tokens).toContain('--ui-font-scale: 1.3;');
    expect(tokens).toContain('--ui-font-size-display-xl: calc(3.5rem * 1.15);');
    expect(tokens).not.toContain('data-contrast');
  });

  it('sets addu field size 48px, button radius pill, and compact density override', () => {
    const addu = readFileSync(join(process.cwd(), 'projects/ui/styles/theme-addu-tourism-branding.css'), 'utf8');
    expect(addu).toContain('--ui-field-size: 48px;');
    expect(addu).toContain('--ui-button-radius: var(--ui-radius-pill);');
    expect(addu).toMatch(/\[data-theme="addu-tourism-branding"\]\[data-density="compact"\][\s\S]*--ui-field-size:\s*44px;/);
  });

  it('scales a theme\'s own type scale for every text size, so a larger size never shrinks text', () => {
    const stylesDir = join(process.cwd(), 'projects/ui/styles');
    const blockOf = (css: string, selector: string) => {
      const start = css.indexOf(`${selector} {`);
      return start < 0 ? null : css.slice(start, css.indexOf('}', start));
    };
    let checked = 0;
    for (const file of readdirSync(stylesDir).filter((f) => /^theme-.*\.css$/.test(f))) {
      const css = readFileSync(join(stylesDir, file), 'utf8');
      for (const [, theme] of css.matchAll(/^\[data-theme="([^"]+)"\] \{/gm)) {
        const base = blockOf(css, `[data-theme="${theme}"]`)!;
        const sizes = [...base.matchAll(/(--ui-font-size-[\w-]+):\s*([\d.]+(?:px|rem));/g)];
        if (sizes.length === 0) continue;
        for (const [size, factor] of [['large', '1.15'], ['larger', '1.3']]) {
          const scaled = blockOf(css, `[data-theme="${theme}"][data-text-size="${size}"]`);
          expect(scaled, `${file}: ${theme} sets its own font sizes, so it needs a ${size} text-size block`).not.toBeNull();
          for (const [, token, value] of sizes) {
            expect(scaled, `${theme} ${size}: ${token}`).toContain(`${token}: calc(${value} * ${factor});`);
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('lets the addu-tourism-branding-ink island inherit the page\'s font sizes', () => {
    const addu = readFileSync(join(process.cwd(), 'projects/ui/styles/theme-addu-tourism-branding.css'), 'utf8');
    const start = addu.indexOf('[data-theme="addu-tourism-branding-ink"] {');
    const ink = addu.slice(start, addu.indexOf('}', start));
    expect(ink).toContain('--ui-color-bg: #001540;');
    expect(ink).not.toMatch(/--ui-font-size-/);
  });

  it('ships every font file the addu theme references, and loads no remote fonts', () => {
    const path = join(process.cwd(), 'projects/ui/styles/theme-addu-tourism-branding.css');
    const addu = readFileSync(path, 'utf8');
    const urls = [...addu.matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
    expect(urls.length).toBe(7);
    for (const url of urls) expect(existsSync(join(dirname(path), url)), url).toBe(true);
    expect(addu.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/@import|https?:\/\//);
  });

  it('ui-container size="page" takes the theme page width and gutters', () => {
    const f = TestBed.createComponent(UiContainer);
    f.componentRef.setInput('size', 'page');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.ui-container')!.getAttribute('data-size')).toBe('page');
    const css = stylesOf(UiContainer);
    expect(css).toContain('var(--ui-page-max-width)');
    expect(css).toContain('padding-inline: var(--ui-page-gutter)');
  });

  describe('addu-hub theme', () => {
    const path = join(process.cwd(), 'projects/ui/styles/theme-addu-hub.css');
    const hub = readFileSync(path, 'utf8');
    const block = (selector: string) => {
      const start = hub.indexOf(`${selector} {`);
      return hub.slice(start, hub.indexOf('}', start));
    };

    it('uses the library fonts only (Lexend, Figtree, MV Waheed, MV Faseyha), all shipped, none remote', () => {
      const urls = [...hub.matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
      expect(urls.length).toBe(7);
      for (const url of urls) expect(existsSync(join(dirname(path), url)), url).toBe(true);
      const families = new Set([...hub.matchAll(/font-family: "([^"]+)"/g)].map(([, f]) => f));
      expect([...families].sort()).toEqual(['Figtree', 'Lexend', 'MV Faseyha', 'MV Waheed']);
      expect(hub).not.toMatch(/Inter|Noto Sans/);
      expect(hub.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/@import|https?:\/\//);
    });

    it('sets the hub shape and size: buttons 8, fields 10, panels 14, 48px controls, white canvas', () => {
      const base = block('[data-theme="addu-hub"]');
      expect(base).toContain('--ui-button-radius: 8px;');
      expect(base).toContain('--ui-field-radius: 10px;');
      expect(base).toContain('--ui-search-radius: 10px;');
      expect(base).toContain('--ui-radius-lg: 14px;');
      expect(base).toContain('--ui-field-size: 48px;');
      expect(base).toContain('--ui-color-bg: #ffffff;');
      expect(base).toContain('--ui-page-max-width: 1240px;');
      expect(base).toContain('--ui-navbar-height: 64px;');
    });

    it('drops tracking and upper case and raises the reading size in Dhivehi', () => {
      const dv = block('[data-theme="addu-hub"]:lang(dv),\n[data-theme="addu-hub"] :lang(dv)');
      expect(dv).toContain('"MV Faseyha"');
      expect(dv).toContain('--ui-font-size-md: 18px;');
      expect(dv).toContain('--ui-line-height-body: 1.85;');
      expect(dv).toContain('--ui-tracking-tight: 0;');
      expect(dv).toContain('--ui-nav-letter-spacing: 0;');
    });

    it('sizes page heads as the prototype: heading 30 and lede 17.5 on phones, 48 / 19 and a 40 help band heading from 1024px, kept for every text size', () => {
      const base = block('[data-theme="addu-hub"]');
      expect(base).toContain('--ui-font-size-h1: 1.875rem;');
      expect(base).toContain('--ui-font-size-lead: 1.09375rem;');
      const wide = hub.slice(hub.lastIndexOf('@media (min-width: 1024px)'));
      const at = (selector: string) => wide.slice(wide.indexOf(`${selector} {`), wide.indexOf('}', wide.indexOf(`${selector} {`)));
      expect(at('[data-theme="addu-hub"]')).toContain('--ui-font-size-h1: 3rem;');
      expect(at('[data-theme="addu-hub"]')).toContain('--ui-font-size-lead: 1.1875rem;');
      expect(at('[data-theme="addu-hub"]')).toContain('--ui-help-band-heading-size: 2.5rem;');
      for (const [size, factor] of [['large', '1.15'], ['larger', '1.3']]) {
        const scaled = at(`[data-theme="addu-hub"][data-text-size="${size}"]`);
        expect(scaled, size).toContain(`--ui-font-size-h1: calc(3rem * ${factor});`);
        expect(scaled, size).toContain(`--ui-font-size-lead: calc(1.1875rem * ${factor});`);
        expect(scaled, size).toContain(`--ui-help-band-heading-size: calc(2.5rem * ${factor});`);
      }
      // The wide block comes after the text-size blocks (same specificity), or the phone size would win there.
      expect(hub.lastIndexOf('@media (min-width: 1024px)')).toBeGreaterThan(hub.lastIndexOf('[data-theme="addu-hub"][data-text-size="larger"] {', hub.lastIndexOf('@media (min-width: 1024px)')));
    });

    it('defines every new hub token in tokens.css, so other themes get a default', () => {
      const tokens = readFileSync(join(process.cwd(), 'projects/ui/styles/tokens.css'), 'utf8');
      for (const t of ['--ui-page-max-width', '--ui-page-gutter', '--ui-section-pad-block', '--ui-navbar-height', '--ui-nav-letter-spacing', '--ui-nav-font-size', '--ui-brand-stripe', '--ui-brand-stripe-height', '--ui-scrim-hero', '--ui-scrim-start', '--ui-scrim-bottom', '--ui-portal-color', '--ui-search-radius', '--ui-font-size-lead', '--ui-help-band-heading-size']) {
        expect(tokens, t).toContain(`${t}:`);
      }
    });

    it('leaves addu-tourism-branding untouched by the hub theme (separate file, no shared selectors)', () => {
      expect(hub).not.toContain('[data-theme="addu-tourism-branding"]');
      const tourism = readFileSync(join(process.cwd(), 'projects/ui/styles/theme-addu-tourism-branding.css'), 'utf8');
      expect(tourism).not.toContain('addu-hub');
    });

    it('passes the contrast check for addu-hub and addu-hub-ink, including the photo scrims and the footer', async () => {
      const { spawnSync } = await import('node:child_process');
      const run = spawnSync(process.execPath, [join(process.cwd(), 'projects/ui/styles/contrast-check.mjs'), '--json'], { encoding: 'utf8' });
      expect(run.status, run.stderr).toBe(0);
      const results = JSON.parse(run.stdout) as Record<string, { rows: { pair: string; pass: boolean }[] }>;
      for (const theme of ['addu-hub', 'addu-hub-ink']) {
        expect(results[theme].rows.length).toBeGreaterThan(70);
        expect(results[theme].rows.filter((r) => !r.pass)).toEqual([]);
      }
      const hubPairs = results['addu-hub'].rows.map((r) => r.pair).join('\n');
      expect(hubPairs).toContain('scrim-hero');
      expect(hubPairs).toContain('footer text on the footer');
    });
  });
});
