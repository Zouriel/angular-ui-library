import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiBadge } from './badge';

/** The component's own CSS: jsdom doesn't lay out or cascade, so a look is asserted from the rule itself. */
const css = () => ((UiBadge as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
const rule = (tone: string) => css().match(new RegExp(`\\.ui-badge\\[data-tone=["']?${tone}["']?\\][^{]*\\{([^}]*)\\}`))?.[1] ?? '';

function pill(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(UiBadge);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector('.ui-badge')!;
}

describe('UiBadge tier', () => {
  it('leaves a badge without a tier on its tone', () => {
    expect(pill({}).getAttribute('data-tone')).toBe('neutral');
    expect(pill({ tone: 'success' }).getAttribute('data-tone')).toBe('success');
  });

  it('draws the tier, and it wins over the tone', () => {
    expect(pill({ tier: 'gold' }).getAttribute('data-tone')).toBe('gold');
    expect(pill({ tier: 'platinum', tone: 'success' }).getAttribute('data-tone')).toBe('platinum');
    expect(pill({ tier: null, tone: 'danger' }).getAttribute('data-tone')).toBe('danger');
    expect(pill({ tier: 'premium', tone: 'warning' }).getAttribute('data-tone')).toBe('premium');
  });

  it('takes each metal from its own tokens', () => {
    for (const tier of ['gold', 'platinum', 'premium']) {
      const r = rule(tier);
      expect(r).toContain(`var(--ui-gradient-tier-${tier})`);
      expect(r).toContain(`var(--ui-tier-${tier}-contrast)`);
      expect(r).toContain(`var(--ui-tier-${tier}-border)`);
    }
  });

  it('supports media tone as a translucent dark scrim pill and lets tier win over it', () => {
    expect(pill({ tone: 'media' }).getAttribute('data-tone')).toBe('media');
    expect(pill({ tone: 'media', tier: 'gold' }).getAttribute('data-tone')).toBe('gold');
    const r = rule('media');
    expect(r).toContain('var(--ui-media-scrim)');
    expect(r).toContain('var(--ui-media-on-scrim)');
    expect(r).toContain('backdrop-filter');
  });

  it('supports appearance="soft" using subtle status tokens', () => {
    expect(pill({ tone: 'success' }).getAttribute('data-appearance')).toBe('solid');
    expect(pill({ tone: 'success', appearance: 'soft' }).getAttribute('data-appearance')).toBe('soft');
    expect(pill({ tone: 'media', appearance: 'soft' }).getAttribute('data-appearance')).toBeNull();
    expect(css()).toContain('var(--ui-color-success-subtle)');
    expect(css()).toContain('var(--ui-color-warning-subtle)');
    expect(css()).toContain('var(--ui-color-danger-subtle)');
    expect(css()).toContain('var(--ui-color-info-subtle)');
    expect(css()).toContain('var(--ui-color-neutral-subtle)');
  });

  it('fills the solid neutral badge like the other solid tones, with full-strength text, never an outlined white pill', () => {
    expect(pill({}).getAttribute('data-appearance')).toBe('solid');
    const solidNeutral = css().match(/\.ui-badge\[data-appearance=["']?solid["']?\]\[data-tone=["']?neutral["']?\][^{]*\{([^}]*)\}/)?.[1] ?? '';
    expect(solidNeutral).toContain('background: var(--ui-color-neutral-subtle)');
    // --ui-color-text on --ui-color-neutral-subtle is held at 4.5:1 in every theme by the style contract.
    expect(solidNeutral).toContain('color: var(--ui-color-text)');
    expect(solidNeutral).toContain('border-color: transparent');
  });
});

describe('UiBadge size tokens', () => {
  it('lets a theme size the pill (text, height, side padding), keeping 11px on 20 by default', () => {
    const base = css().replace(/\s+/g, ' ').match(/\.ui-badge(?:\[_ngcontent-%COMP%\])? \{([^}]*)\}/)![1];
    expect(base).toContain('font-size: var(--ui-badge-font-size, 11px);');
    expect(base).toContain('height: calc(var(--ui-badge-height, 20px) * var(--ui-density-scale));');
    expect(base).toContain('padding: 0 var(--ui-badge-pad-inline, var(--ui-space-2));');
    // A Thaana pill grows from the same height.
    expect(css().replace(/\s+/g, ' ')).toContain('min-height: calc(var(--ui-badge-height, 20px) * var(--ui-density-scale));');
  });
});

