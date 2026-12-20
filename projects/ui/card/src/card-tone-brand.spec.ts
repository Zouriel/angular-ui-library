import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiCard } from './card';
import { UiHelpBand } from './help-band';

const css = (cmp: unknown) =>
  ((cmp as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n').replace(/\[_ng(host|content)-%COMP%\]/g, '').replace(/["']/g, '').replace(/\s+/g, ' ');

@Component({
  imports: [UiCard, UiHelpBand],
  template: `
    <ui-card [tone]="tone()"><p>How it works</p></ui-card>
    <ui-help-band heading="Plan your visit" text="Passes and tours.">
      <img help-brand src="/logo.png" alt="Visit" />
      <a help-actions href="/go">Go</a>
    </ui-help-band>
  `,
})
class Host {
  tone = signal<'default' | 'subtle'>('default');
}

describe('ui-card tone="subtle"', () => {
  it('tints the card and drops its border', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const card = (f.nativeElement as HTMLElement).querySelector('.ui-card')!;
    expect(card.classList.contains('subtle')).toBe(false);
    f.componentInstance.tone.set('subtle');
    f.detectChanges();
    expect(card.classList.contains('subtle')).toBe(true);
    expect(css(UiCard)).toMatch(/\.ui-card\.subtle:not\(\.glass\) \{ background: var\(--ui-color-surface-subtle\); border-color: transparent/);
  });
});

describe('ui-help-band [help-brand]', () => {
  it('puts the brand at the top of the copy, before the heading', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const copy = (f.nativeElement as HTMLElement).querySelector('ui-help-band .copy')!;
    expect(copy.firstElementChild?.classList.contains('brand')).toBe(true);
    expect(copy.querySelector('.brand img')?.getAttribute('alt')).toBe('Visit');
    expect(copy.querySelector('.actions a')).not.toBeNull();
  });
});
