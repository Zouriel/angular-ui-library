import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import Flag01Icon from '@hugeicons/core-free-icons/Flag01Icon';
import { UI_LINK_NAVIGATOR } from '@zouriel/ui';
import { UiPillLink, UiPillLinks } from './pill-links';

@Component({
  imports: [UiPillLinks, UiPillLink],
  template: `
    <ui-pill-links label="Popular">
      <ui-pill-link href="/report" [icon]="flag" label="Report a problem" />
      <ui-pill-link href="/pay" label="Pay a bill" />
      <ui-pill-link href="/services" label="All services" [emphasis]="true" />
    </ui-pill-links>
    <ui-pill-links id="plain" ariaLabel="Shortcuts" appearance="surface"
      ><ui-pill-link href="/a" label="A"
    /></ui-pill-links>
    <ui-pill-links id="tabs" ariaLabel="Connect Addu" appearance="tabs">
      <ui-pill-link href="/services" label="Services" [current]="true" />
      <ui-pill-link href="/my" label="My applications" />
    </ui-pill-links>
  `,
})
class Host {
  flag = Flag01Icon;
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('ui-pill-links', () => {
  it('is a navigation landmark named by its visible label, holding a list of real links', () => {
    const el = setup();
    const nav = el.querySelector('ui-pill-links nav')!;
    const label = nav.querySelector('.label')!;
    expect(label.textContent).toBe('Popular');
    expect(nav.getAttribute('aria-labelledby')).toBe(label.id);
    expect(nav.querySelector('[role="list"]')).not.toBeNull();
    const items = Array.from(nav.querySelectorAll('ui-pill-link'));
    expect(items.every((i) => i.getAttribute('role') === 'listitem')).toBe(true);
    expect(
      Array.from(nav.querySelectorAll('a')).map((a) => [
        a.getAttribute('href'),
        a.textContent!.trim(),
      ]),
    ).toEqual([
      ['/report', 'Report a problem'],
      ['/pay', 'Pay a bill'],
      ['/services', 'All services'],
    ]);
  });

  it('draws an icon only where given, and an arrow only on the emphasised pill', () => {
    const el = setup();
    const [report, pay, all] = Array.from(
      el.querySelectorAll('ui-pill-links:not(#plain) ui-pill-link'),
    );
    expect(report.querySelectorAll('hugeicons-icon').length).toBe(1);
    expect(pay.querySelectorAll('hugeicons-icon').length).toBe(0);
    expect(all.hasAttribute('data-emphasis')).toBe(true);
    expect(report.hasAttribute('data-emphasis')).toBe(false);
    expect(all.querySelectorAll('hugeicons-icon.arrow').length).toBe(1);
  });

  it('without a label it is named by ariaLabel; appearance is reflected for the theme', () => {
    const el = setup();
    const plain = el.querySelector('#plain')!;
    expect(plain.querySelector('nav')!.getAttribute('aria-label')).toBe('Shortcuts');
    expect(plain.querySelector('.label')).toBeNull();
    expect(plain.getAttribute('data-appearance')).toBe('surface');
    expect(el.querySelector('ui-pill-links')!.getAttribute('data-appearance')).toBe('media');
  });

  it('tabs: marks the current pill as the current page and tints it (accent tint, link colour); the others plain', () => {
    const el = setup();
    const tabs = el.querySelector('#tabs')!;
    expect(tabs.getAttribute('data-appearance')).toBe('tabs');
    const [current, other] = Array.from(tabs.querySelectorAll('ui-pill-link'));
    expect(current.getAttribute('data-current')).not.toBeNull();
    expect(current.querySelector('a')!.getAttribute('aria-current')).toBe('page');
    expect(other.hasAttribute('data-current')).toBe(false);
    expect(other.querySelector('a')!.hasAttribute('aria-current')).toBe(false);
    const css = [UiPillLinks, UiPillLink]
      .flatMap((c) => (c as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles)
      .join('\n')
      .replace(/\s+/g, ' ');
    expect(css).toContain('--ui-pill-link-current-color: var(--ui-link-color)');
    expect(css).toContain('--ui-pill-link-current-bg: var(--ui-color-accent-subtle)');
    expect(css).toMatch(
      /\[data-appearance=.?tabs.?\][^{]*\{ --ui-pill-link-color: var\(--ui-color-text\); --ui-pill-link-bg: transparent; --ui-pill-link-border: transparent;/,
    );
    expect(css).toMatch(
      /\[data-current\][^{]*\.pill[^{]*\{ font-weight: 600; color: var\(--ui-pill-link-current-color\); background: var\(--ui-pill-link-current-bg\);/,
    );
  });

  it('hands a plain click to the app navigator, and leaves a Ctrl-click to the browser', () => {
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: UI_LINK_NAVIGATOR, useValue: { navigate } }],
    });
    const el = setup();
    const link = el.querySelector('a[href="/pay"]') as HTMLAnchorElement;
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(plain);
    expect(navigate).toHaveBeenCalledWith('/pay', plain);
    expect(plain.defaultPrevented).toBe(true);
    const ctrl = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    link.dispatchEvent(ctrl);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(ctrl.defaultPrevented).toBe(false);
  });
});
