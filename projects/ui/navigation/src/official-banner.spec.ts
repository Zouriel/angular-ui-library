import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiOfficialBanner } from './official-banner';

@Component({
  imports: [UiOfficialBanner],
  template: `
    <ui-official-banner text="Official website of the City Council." shortText="Official Council website." label="Official site">
      <ul banner-links><li><a id="track" href="/track">Track</a></li></ul>
      <div banner-details><div><b>Official sites end in .gov</b><p>Look in the address bar.</p></div></div>
    </ui-official-banner>
  `,
})
class Host {}

/** The compiled styles without Angular's encapsulation attributes, whitespace collapsed. */
const stylesOf = () =>
  ((UiOfficialBanner as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
    .join('\n')
    .replace(/\[_ng(content|host)-%COMP%\]/g, '')
    .replace(/\s+/g, ' ');

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return { f, el, button: el.querySelector('.verify') as HTMLButtonElement, panel: el.querySelector('.panel') as HTMLElement };
}

describe('ui-official-banner', () => {
  afterEach(() => TestBed.inject(UiStringsService).set({}));

  it('shows the long and the short line, a named region, the links and the advice', () => {
    const { el } = setup();
    expect(el.querySelector('section')!.getAttribute('aria-label')).toBe('Official site');
    expect(el.querySelector('.long')!.textContent).toBe('Official website of the City Council.');
    expect(el.querySelector('.short')!.textContent).toBe('Official Council website.');
    expect(el.querySelector('.links #track')).not.toBeNull();
    expect(el.querySelector('.panel b')!.textContent).toBe('Official sites end in .gov');
  });

  it('the "How to verify" button discloses the panel: aria-expanded, aria-controls, hidden toggled; closed at first', () => {
    const { f, button, panel } = setup();
    expect(button.textContent!.trim()).toBe('How to verify');
    expect(button.getAttribute('aria-controls')).toBe(panel.id);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    button.click();
    f.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    button.click();
    f.detectChanges();
    expect(panel.hidden).toBe(true);
  });

  it('is a native button, so Enter and Space work from the keyboard, with a visible focus outline', () => {
    const { button } = setup();
    expect(button.tagName).toBe('BUTTON');
    expect(button.type).toBe('button');
    expect(stylesOf()).toContain('.verify:focus-visible { outline: 2px solid var(--ui-official-banner-link);');
  });

  it('keeps the open page\'s link light on the dark bar and, like the other utility links, not underlined at rest', () => {
    expect(stylesOf()).toContain(
      '.links a[aria-current=page] { color: var(--ui-official-banner-strong); font-weight: 700; text-decoration: none; }',
    );
    expect(stylesOf()).toContain('.links a[aria-current=page]:hover { text-decoration: underline; }');
  });

  it('gives each banner its own panel id', () => {
    const a = setup();
    const b = setup();
    expect(a.panel.id).not.toBe(b.panel.id);
  });

  it('uses the Dhivehi word for "How to verify" with the Dhivehi strings, and drops upper case and tracking in Dhivehi', () => {
    TestBed.inject(UiStringsService).set(uiStringsDv);
    const { button } = setup();
    expect(button.textContent!.trim()).toBe('ޔަގީންކުރާނެ ގޮތް');
    expect(stylesOf()).toContain('.links:lang(dv) a { text-transform: none; letter-spacing: 0;');
  });

  it('follows the page width with logical padding (RTL mirrors), shows the long line from 44rem and the links from 64rem', () => {
    const css = stylesOf();
    expect(css).toContain('padding-inline: var(--ui-official-banner-pad)');
    expect(css).toContain('margin-inline-start: auto');
    expect(css).toMatch(/min-width: 44rem\) \{ \.long \{ display: inline; \} \.short \{ display: none; \}/);
    expect(css).toMatch(/min-width: 64rem\) \{ \.links \{ display: block; white-space: nowrap; \}/);
  });
});
