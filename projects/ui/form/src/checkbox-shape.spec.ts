import { describe, expect, it } from 'vitest';
import { UiCheckbox } from './checkbox';

describe('ui-checkbox shape', () => {
  it('caps the box radius so a theme with large small radii keeps it square, never radio-round', () => {
    const css = ((UiCheckbox as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.box[^{]*\{[^}]*border-radius: min\(var\(--[^)]*ui-radius-xs\), 4px\)/);
  });
});
