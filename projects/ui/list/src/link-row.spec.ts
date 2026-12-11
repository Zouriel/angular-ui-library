import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import Clock02Icon from '@hugeicons/core-free-icons/Clock02Icon';
import { describe, expect, it } from 'vitest';
import { UiLinkRow, UiLinkRows, UiMetaLine, type UiLinkRowMeta } from './link-row';

@Component({
  imports: [UiLinkRows, UiLinkRow],
  template: `
    <ui-link-rows [label]="label()">
      <ui-link-row
        title="Apply for a mooring permit"
        [summary]="summary()"
        href="/harbourside/mooring"
        [meta]="meta()" />
      <ui-link-row
        title="Harbourside tide tables"
        href="https://tides.example.com"
        [external]="true" />
    </ui-link-rows>
  `,
})
class LinkRowsHost {
  label = signal('Harbourside services');
  summary = signal('Register a berth at Harbourside Marina.');
  meta = signal<UiLinkRowMeta[]>([
    { label: 'Harbourside Portal', dot: 'rgb(15, 118, 110)' },
    { label: '5 working days', icon: Clock02Icon },
    { label: '$45', ltr: true },
  ]);
}

describe('UiLinkRow and UiLinkRows', () => {
  it('sets list and listitem host roles and toggles aria-label on ui-link-rows', () => {
    const f = TestBed.createComponent(LinkRowsHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const list = el.querySelector('ui-link-rows')!;
    expect(list.getAttribute('role')).toBe('list');
    expect(list.getAttribute('aria-label')).toBe('Harbourside services');

    const rows = Array.from(el.querySelectorAll('ui-link-row'));
    expect(rows.length).toBe(2);
    expect(rows[0].getAttribute('role')).toBe('listitem');
    expect(rows[1].getAttribute('role')).toBe('listitem');

    f.componentInstance.label.set('');
    f.detectChanges();
    expect(list.hasAttribute('aria-label')).toBe(false);
  });

  it('renders title, optional summary, optional meta items, and chevron', () => {
    const f = TestBed.createComponent(LinkRowsHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const rows = Array.from(el.querySelectorAll('ui-link-row'));

    expect(rows[0].querySelector('.title')?.textContent?.trim()).toBe('Apply for a mooring permit');
    expect(rows[0].querySelector('.summary')?.textContent?.trim()).toBe('Register a berth at Harbourside Marina.');

    const items = Array.from(rows[0].querySelectorAll('.meta .item'));
    expect(items.length).toBe(3);

    const dot = items[0].querySelector('.dot') as HTMLElement;
    expect(dot).not.toBeNull();
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    expect(dot.style.backgroundColor).toBe('rgb(15, 118, 110)');

    const icon = items[1].querySelector('hugeicons-icon');
    expect(icon).not.toBeNull();
    expect(icon!.getAttribute('aria-hidden')).toBe('true');

    expect(items[2].getAttribute('dir')).toBe('ltr');
    expect(items[0].hasAttribute('dir')).toBe(false);

    const chev = rows[0].querySelector('hugeicons-icon.chev');
    expect(chev).not.toBeNull();
    expect(chev!.getAttribute('aria-hidden')).toBe('true');

    f.componentInstance.summary.set('');
    f.componentInstance.meta.set([]);
    f.detectChanges();
    expect(rows[0].querySelector('.summary')).toBeNull();
    expect(rows[0].querySelector('.meta')).toBeNull();
  });

  it('omits target and rel on internal links and sets them on external links', () => {
    const f = TestBed.createComponent(LinkRowsHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll('a.row')) as HTMLAnchorElement[];

    expect(links[0].getAttribute('href')).toBe('/harbourside/mooring');
    expect(links[0].getAttribute('target')).toBeNull();
    expect(links[0].getAttribute('rel')).toBeNull();

    expect(links[1].getAttribute('href')).toBe('https://tides.example.com');
    expect(links[1].getAttribute('target')).toBe('_blank');
    expect(links[1].getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('focuses the row link and keeps the href intact in RTL', () => {
    const f = TestBed.createComponent(LinkRowsHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);

    const link = el.querySelector('a.row') as HTMLAnchorElement;
    link.focus();
    expect(document.activeElement).toBe(link);

    el.setAttribute('dir', 'rtl');
    f.detectChanges();
    expect(link.getAttribute('href')).toBe('/harbourside/mooring');

    el.remove();
  });
});

describe('ui-meta-line', () => {
  it('shows each fact with its dot or icon, isolates left-to-right ones, and is empty without items', () => {
    const f = TestBed.createComponent(UiMetaLine);
    f.componentRef.setInput('items', [{ label: 'ConnectAddu', dot: 'rgb(39, 71, 179)' }, { label: 'MVR 150', ltr: true }, { label: 'Two days', icon: Clock02Icon }]);
    f.detectChanges();
    const items = [...(f.nativeElement as HTMLElement).querySelectorAll('.item')];
    expect(items.map((item) => item.textContent?.trim())).toEqual(['ConnectAddu', 'MVR 150', 'Two days']);
    const dot = items[0].querySelector('.dot') as HTMLElement;
    expect(dot.style.backgroundColor).toBe('rgb(39, 71, 179)');
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    expect(items[1].getAttribute('dir')).toBe('ltr');
    expect(items[0].getAttribute('dir')).toBeNull();
    expect(items[2].querySelector('svg')).not.toBeNull();
    expect(items[2].querySelector('.dot')).toBeNull();
    f.componentRef.setInput('items', []);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.item')).toBeNull();
  });
});
