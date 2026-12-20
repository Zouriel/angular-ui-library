import { describe, expect, it } from 'vitest';
import { UiDatePicker } from '../../datepicker/src/date-picker';
import { UiInput } from './input';
import { UiNumberInput } from './number-input';
import { UiPasswordInput } from './password-input';
import { UiSelect } from './select';
import { UiTextarea } from './textarea';

/**
 * A disabled or locked field still shows a real answer (a prefilled, verified ID number), so its value keeps the full
 * text colour on a filled, read-only ground; fading the whole field made a locked answer read as an empty box.
 * jsdom does not cascade, so each component's own disabled rule is asserted.
 */
const stylesOf = (component: unknown) => ((component as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
const disabledRules = (component: unknown, field: string) =>
  [...stylesOf(component).matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, selector]) => selector.includes(field) && selector.includes(':disabled'))
    .map(([, selector, body]) => ({ selector: selector.trim(), body }));

const fields: [string, unknown, string][] = [
  ['ui-input', UiInput, '.ui-input'],
  ['ui-textarea', UiTextarea, '.ui-textarea'],
  ['ui-number-input', UiNumberInput, '.ui-number'],
  ['ui-password-input', UiPasswordInput, '.ui-pw'],
  ['ui-select', UiSelect, '.ui-select'],
  ['ui-date-picker', UiDatePicker, '.ui-date'],
];

describe('disabled field values stay readable', () => {
  for (const [name, component, field] of fields) {
    it(`${name} keeps a disabled value in the text colour on a read-only ground, never faded`, () => {
      const rules = disabledRules(component, field);
      expect(rules.length, `${name} has a disabled rule`).toBeGreaterThan(0);
      // Nothing that wraps or is the value may be faded (an icon or stepper beside it may).
      for (const { selector, body } of rules.filter((r) => !/\.(slot|cal|chevron|steppers|toggle|scrub)\b/.test(r.selector))) {
        expect(body, selector).not.toMatch(/opacity:\s*\.|opacity:\s*0/);
      }
      const all = rules.map((r) => r.body).join(';');
      expect(all).toContain('color: var(--ui-color-text)');
      expect(all).toContain('-webkit-text-fill-color: var(--ui-color-text)');
      expect(all).toContain('background: var(--ui-color-neutral-subtle)');
      expect(all).toContain('cursor: not-allowed');
    });
  }
});
