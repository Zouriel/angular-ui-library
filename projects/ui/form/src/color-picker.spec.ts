import { describe, expect, it } from 'vitest';
import { UiColorPicker } from './color-picker';

/** jsdom does no layout, so the rules themselves are read; the wrapping was measured in a browser at 320px. */
const css = ((UiColorPicker as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\s+/g, ' ');
const rule = (cls: string) => new RegExp(`\\.${cls}(?:\\[[^\\]]*\\])? ?\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

describe('UiColorPicker on a narrow card', () => {
  it('lets the swatches drop under the hex field, and wrap among themselves', () => {
    expect(rule('cp')).toMatch(/flex-wrap: ?wrap/);
    expect(rule('swatches')).toMatch(/flex-wrap: ?wrap/);
  });
});
