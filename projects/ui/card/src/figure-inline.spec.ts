import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiFigure, UiFigureRow } from './figure-row';

@Component({
  imports: [UiFigure, UiFigureRow],
  template: `
    <ui-figure-row id="inline" variant="inline" label="This consultation">
      <ui-figure value="12" label="days left" valueTone="portal" />
      <ui-figure value="1,284" label="responses so far" />
    </ui-figure-row>
    <ui-figure-row id="strip" label="At a glance"
      ><ui-figure value="4" label="Districts"
    /></ui-figure-row>
  `,
})
class Host {}

const stylesOf = (type: unknown) =>
  ((type as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

describe('ui-figure-row variant="inline" and ui-figure valueTone', () => {
  it('reflects the variant and the value tone; the default strip and tone stay unmarked', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const inline = el.querySelector('#inline')!;
    expect(inline.getAttribute('role')).toBe('list');
    expect(inline.getAttribute('data-variant')).toBe('inline');
    expect(el.querySelector('#strip')!.getAttribute('data-variant')).toBe('strip');
    const [days, responses] = [...inline.querySelectorAll('ui-figure')];
    expect(days.getAttribute('data-value-tone')).toBe('portal');
    expect(responses.hasAttribute('data-value-tone')).toBe(false);
    expect(days.querySelector('bdi')!.textContent).toBe('12');
  });

  it('styles: the inline row has no hairlines and starts at the start edge; the portal tone reads --ui-portal-color', () => {
    const row = stylesOf(UiFigureRow);
    expect(row).toMatch(/data-variant="?inline"?\][^{]*\{ display: flex;[^}]*border-block: 0;/);
    const figure = stylesOf(UiFigure);
    expect(figure).toMatch(
      /data-value-tone="?portal"?\][^{]*\{ color: var\(--ui-portal-color\); \}/,
    );
    expect(figure).toMatch(
      /data-variant="?inline"?\][^{]*\{ align-items: flex-start; text-align: start; \}/,
    );
  });
});
