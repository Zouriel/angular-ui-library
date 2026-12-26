import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiSideNav, UiSideNavGroup, UiSideNavItem } from './side-nav';

@Component({
  imports: [UiSideNav],
  template: `<ui-side-nav
    [groups]="groups"
    [(active)]="active"
    (navigate)="chosen.push($event)"
  />`,
})
class Host {
  active = 'one';
  chosen: UiSideNavItem[] = [];
  groups: UiSideNavGroup[] = [
    {
      label: 'Links',
      items: [
        { label: 'One', value: 'one', href: '/guide/one' },
        { label: 'Two', value: 'two', href: '/guide/two' },
        { label: 'Off', value: 'off', href: '/guide/off', disabled: true },
      ],
    },
    { label: 'Buttons', items: [{ label: 'Plain', value: 'plain' }] },
  ];
}

describe('UiSideNav links', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, el };
  }

  it('an item with an href renders as a real link a crawler can follow', () => {
    const { el } = setup();
    const links = [...el.querySelectorAll<HTMLAnchorElement>('a.item')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/guide/one', '/guide/two', null]);
    expect(links[0].getAttribute('aria-current')).toBe('page');
    expect(links[1].getAttribute('aria-current')).toBeNull();
  });

  it('a plain click emits navigate, updates active and prevents the browser navigation', () => {
    const { fixture, host, el } = setup();
    const two = el.querySelectorAll<HTMLAnchorElement>('a.item')[1];
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    two.dispatchEvent(click);
    fixture.detectChanges();
    expect(click.defaultPrevented).toBe(true);
    expect(host.chosen.map((i) => i.value)).toEqual(['two']);
    expect(host.active).toBe('two');
    expect(two.getAttribute('aria-current')).toBe('page');
  });

  it('a modified click is left to the browser (open in a new tab)', () => {
    const { host, el } = setup();
    const two = el.querySelectorAll<HTMLAnchorElement>('a.item')[1];
    // Read whether the component prevented it, then stop the test browser actually navigating.
    let preventedByNav: boolean | undefined;
    el.addEventListener('click', (e) => {
      preventedByNav = e.defaultPrevented;
      e.preventDefault();
    });
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      ctrlKey: true,
    });
    two.dispatchEvent(click);
    expect(preventedByNav).toBe(false);
    expect(host.chosen).toEqual([]);
  });

  it('a disabled link has no href and emits nothing', () => {
    const { host, el } = setup();
    const off = el.querySelectorAll<HTMLAnchorElement>('a.item')[2];
    expect(off.getAttribute('aria-disabled')).toBe('true');
    off.click();
    expect(host.chosen).toEqual([]);
  });

  it('an item without an href is still a button', () => {
    const { host, el } = setup();
    const plain = el.querySelector<HTMLButtonElement>('button.item')!;
    expect(plain.type).toBe('button');
    expect(plain.textContent?.trim()).toBe('Plain');
    plain.click();
    expect(host.chosen.map((i) => i.value)).toEqual(['plain']);
  });

  it('aligns items to the start side, so it reads right to left in dir=rtl', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const item = (f.nativeElement as HTMLElement).querySelector<HTMLElement>('.item')!;
    expect(getComputedStyle(item).textAlign).toBe('start');
  });
});

describe('UiSideNav theme tokens', () => {
  it('lets a theme set the group labels and items (font, size, weight, case, tracking, colour), keeping the defaults', () => {
    const css = (UiSideNav as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles
      .join('')
      .replace(/%NS%/g, '')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    const label = css.match(/\.group-label \{([^}]*)\}/)![1];
    expect(label).toContain('font-family: var(--ui-side-nav-group-font, var(--ui-font-mono));');
    expect(label).toContain('font-size: var(--ui-side-nav-group-size, 11px);');
    expect(label).toContain('font-weight: var(--ui-side-nav-group-weight, 400);');
    expect(label).toContain('text-transform: var(--ui-side-nav-group-transform, uppercase);');
    expect(label).toContain('letter-spacing: var(--ui-side-nav-group-tracking, 0.16em);');
    expect(label).toContain('color: var(--ui-side-nav-group-color, var(--ui-color-text-muted));');
    const item = css.match(/\.item \{([^}]*)\}/)![1];
    expect(item).toContain('color: var(--ui-side-nav-item-color, var(--ui-color-text-muted));');
    expect(item).toContain('font-weight: var(--ui-side-nav-item-weight, inherit);');
  });

  it('lets a theme size the items and icons and wrap long labels, keeping one cut-off line by default', () => {
    const css = (UiSideNav as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles
      .join('')
      .replace(/%NS%/g, '')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    const item = css.match(/\.item \{([^}]*)\}/)![1];
    expect(item).toContain('font-size: var(--ui-side-nav-item-size, var(--ui-font-size-sm));');
    expect(item).toContain('padding: var(--ui-side-nav-item-pad-block, var(--ui-space-1)) var(--ui-space-3);');
    expect(item).toContain('gap: var(--ui-side-nav-item-gap, var(--ui-space-2));');
    const label = css.match(/\.label \{([^}]*)\}/)![1];
    expect(label).toContain('white-space: var(--ui-side-nav-label-wrap, nowrap);');
    expect(label).toContain('text-overflow: ellipsis;');
    expect(css).toMatch(/\.icon svg \{ width: var\(--ui-side-nav-icon-size, 16px\); height: var\(--ui-side-nav-icon-size, 16px\); \}/);
  });
});
