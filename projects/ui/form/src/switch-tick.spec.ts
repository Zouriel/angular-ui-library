import { describe, expect, it } from 'vitest';
import { UiSwitch } from './switch';

describe('ui-switch on state', () => {
  it('draws a tick in the thumb when on, so the state reads without knowing which side is on', () => {
    const css = ((UiSwitch as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(css).toMatch(/\.native[^{]*:checked[^{]*\.thumb[^{]*::after\s*\{\s*content: ["']{2}/);
    // Only when on: an off switch keeps a plain thumb.
    expect(css.match(/::after/g)).toHaveLength(1);
  });
});
