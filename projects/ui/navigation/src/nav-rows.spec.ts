import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { UI_LINK_NAVIGATOR } from '@zouriel/ui';
import { UiNavRow, UiNavRows } from './nav-rows';

@Component({
  imports: [UiNavRows, UiNavRow],
  template: `
    <ui-nav-rows label="Sections">
      <ui-nav-row href="/services" label="Services" />
      <ui-nav-row href="/news" label="News" [current]="newsCurrent()" />
    </ui-nav-rows>
  `,
})
class Host {
  newsCurrent = signal<boolean | null>(null);
}

describe('ui-nav-rows', () => {
  it('is a named navigation landmark with one large link and a chevron per row', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('nav')!.getAttribute('aria-label')).toBe('Sections');
    const rows = Array.from(el.querySelectorAll('ui-nav-row'));
    expect(rows.map((r) => r.getAttribute('role'))).toEqual(['listitem', 'listitem']);
    expect(rows.map((r) => r.querySelector('a')!.textContent!.trim())).toEqual([
      'Services',
      'News',
    ]);
    expect(rows.every((r) => r.querySelector('a hugeicons-icon.chevron[aria-hidden="true"]'))).toBe(
      true,
    );
  });

  it('marks the open page from the app navigator, and an explicit current wins over it', () => {
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: UI_LINK_NAVIGATOR,
          useValue: { navigate, isCurrent: (href: string) => href === '/services' },
        },
      ],
    });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const current = () =>
      Array.from(el.querySelectorAll('a[aria-current="page"]')).map((a) => a.getAttribute('href'));
    expect(current()).toEqual(['/services']);
    f.componentInstance.newsCurrent.set(true);
    f.detectChanges();
    expect(current()).toEqual(['/services', '/news']);

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    el.querySelector('a[href="/news"]')!.dispatchEvent(click);
    expect(navigate).toHaveBeenCalledWith('/news', click);
  });

  it('marks nothing without a navigator or a current flag', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('[aria-current]')).toBeNull();
  });
});
