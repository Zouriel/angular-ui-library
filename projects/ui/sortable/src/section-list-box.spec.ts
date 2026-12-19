import { describe, expect, it } from 'vitest';
import { UiSectionList } from './section-list';

describe('ui-section-list box', () => {
  it('is positioned, so its visually hidden live region stays inside it and cannot stretch the page', () => {
    const css = ((UiSectionList as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\[_nghost-%COMP%\]\s*\{[^}]*position: relative;/);
    expect(css).toMatch(/\.sr-only[^{]*\{[^}]*position: absolute;/);
  });
});
