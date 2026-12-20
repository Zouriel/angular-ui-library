import { describe, expect, it } from 'vitest';
import { UiCheckbox } from './checkbox';
import { UiCheckboxGroup } from './checkbox-group';

const stylesOf = (component: unknown) =>
  ((component as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');

describe('ui-checkbox shape', () => {
  it('caps the box radius so a theme with large small radii keeps it square, never radio-round', () => {
    expect(stylesOf(UiCheckbox)).toMatch(/\.box[^{]*\{[^}]*border-radius: min\(var\(--[^)]*ui-radius-xs\), 4px\)/);
  });

  it('caps the checkbox group box radius the same way, so a group never looks like a radio group', () => {
    expect(stylesOf(UiCheckboxGroup)).toMatch(/\.box[^{]*\{[^}]*border-radius: min\(var\(--[^)]*ui-radius-xs\), 4px\)/);
  });
});
