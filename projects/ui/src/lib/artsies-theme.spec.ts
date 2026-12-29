import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UI_CURRENT_THEMES, UiThemeService } from '@zouriel/ui/theme';

const css = readFileSync(join(process.cwd(), 'projects/ui/styles/theme-artsies.css'), 'utf8');
const block = (name: string) => new RegExp(`\\[data-theme="${name}"\\] \\{([^}]*)\\}`).exec(css)![1];
const keys = (name: string) => [...block(name).matchAll(/(--ui-[\w-]+):/g)].map((m) => m[1]).sort();

describe('artsies theme', () => {
  it('is a current day/night pair that toggle() switches between', () => {
    expect(UI_CURRENT_THEMES).toContain('artsies');
    expect(UI_CURRENT_THEMES).toContain('artsies-dark');
    const service = TestBed.inject(UiThemeService);
    service.set('artsies');
    service.toggle();
    expect(service.theme()).toBe('artsies-dark');
    service.toggle();
    expect(service.theme()).toBe('artsies');
  });

  it('sets the same tokens by day and by night', () => {
    expect(keys('artsies').length).toBeGreaterThan(60);
    expect(keys('artsies-dark')).toEqual(keys('artsies'));
  });

  it('reads in Figtree, heads in bundled Unbounded 600, with pill buttons and 18px cards', () => {
    for (const name of ['artsies', 'artsies-dark']) {
      const b = block(name);
      expect(b).toContain('--ui-font-default: "Figtree"');
      expect(b).toContain('--ui-font-display: "Unbounded"');
      expect(b).toContain('--ui-font-weight-heading: 600;');
      expect(b).toContain('--ui-button-radius: var(--ui-radius-pill);');
      expect(b).toContain('--ui-radius-lg: 18px;');
    }
    for (const [, url] of css.matchAll(/url\("\.\/([^"]+)"\)/g))
      expect(readFileSync(join(process.cwd(), 'projects/ui/styles', url)).length).toBeGreaterThan(1000);
  });
});
