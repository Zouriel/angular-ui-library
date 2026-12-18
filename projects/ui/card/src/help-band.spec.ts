import { describe, expect, it } from 'vitest';
import { UiHelpBand } from './help-band';

describe('ui-help-band in right-to-left', () => {
  it('mirrors the scrim and doubles it under the copy, since the photo itself is not mirrored', () => {
    const css = ((UiHelpBand as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\s+/g, ' ');
    expect(css).toMatch(/\.shade[^{]*:dir\(rtl\)[^{]*\{ transform: scaleX\(-1\); background: var\(--[^)]*ui-scrim-start\), var\(--[^)]*ui-scrim-start\); \}/);
  });
});
