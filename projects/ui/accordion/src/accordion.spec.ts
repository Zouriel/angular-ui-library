import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiAccordion, UiAccordionItem, UiAccordionLinks, type UiAccordionLink } from './accordion';

@Component({
  imports: [UiAccordion, UiAccordionItem],
  template: `
    <ui-accordion [multiple]="multiple">
      <ui-accordion-item title="One">First</ui-accordion-item>
      <ui-accordion-item title="Two">Second</ui-accordion-item>
    </ui-accordion>`,
})
class Host {
  multiple = false;
}

function setup(multiple = false) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.multiple = multiple;
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const triggers = [...el.querySelectorAll<HTMLButtonElement>('.trigger')];
  const click = (i: number) => { triggers[i].click(); fixture.detectChanges(); };
  const expanded = () => triggers.map((t) => t.getAttribute('aria-expanded'));
  return { el, click, expanded };
}

describe('UiAccordion', () => {
  it('keeps one panel open unless multiple is set', () => {
    const single = setup();
    single.click(0);
    single.click(1);
    expect(single.expanded()).toEqual(['false', 'true']);

    const multi = setup(true);
    multi.click(0);
    multi.click(1);
    expect(multi.expanded()).toEqual(['true', 'true']);
  });

  it('makes a closed panel inert', () => {
    const { el, click } = setup();
    const panels = el.querySelectorAll('.panel');
    expect(panels[0].hasAttribute('inert')).toBe(true);
    click(0);
    expect(panels[0].hasAttribute('inert')).toBe(false);
  });

  it('uses title as the header text without leaving a native tooltip on the item', () => {
    const { el } = setup();
    const item = el.querySelector('ui-accordion-item')!;
    expect(item.querySelector('.title')?.textContent?.trim()).toBe('One');
    expect(item.hasAttribute('title')).toBe(false);
  });
});

@Component({
  imports: [UiAccordion, UiAccordionItem, UiAccordionLinks],
  template: `
    <ui-accordion>
      <ui-accordion-item title="Housing and land" subtitle="Plots, leases and building permits">
        <span accordion-lead id="lead">H</span>
        <ui-accordion-links [indent]="true" [links]="links" />
      </ui-accordion-item>
      <ui-accordion-item title="Plain">No subtitle</ui-accordion-item>
    </ui-accordion>`,
})
class LinksHost {
  links: UiAccordionLink[] = [
    { label: 'Apply for a plot', href: '/plot' },
    { label: 'Lease rules', href: 'https://rules.example.com', external: true },
    { label: 'All 12 services', href: '/services?topic=housing', more: true },
  ];
}

describe('UiAccordion link-list body', () => {
  function setupLinks() {
    const fixture = TestBed.createComponent(LinksHost);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows a subtitle and a lead inside the trigger only when given', () => {
    const { el } = setupLinks();
    const [first, second] = [...el.querySelectorAll<HTMLButtonElement>('.trigger')];
    expect(first.querySelector('.subtitle')?.textContent).toBe('Plots, leases and building permits');
    expect(first.querySelector('.lead #lead')).not.toBeNull();
    expect(second.querySelector('.subtitle')).toBeNull();
    expect(second.querySelector('.lead')!.children.length).toBe(0);
  });

  it('renders the links as a list, external ones in a new tab, the "more" link marked', () => {
    const { el } = setupLinks();
    const links = [...el.querySelectorAll<HTMLAnchorElement>('ui-accordion-links a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/plot', 'https://rules.example.com', '/services?topic=housing']);
    expect(links[0].getAttribute('target')).toBeNull();
    expect(links[1].getAttribute('target')).toBe('_blank');
    expect(links[1].getAttribute('rel')).toBe('noopener noreferrer');
    expect(links[2].classList.contains('more')).toBe(true);
    expect(links[2].querySelector('hugeicons-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(links[0].querySelector('hugeicons-icon')).toBeNull();
    expect(el.querySelector('ui-accordion-links')!.getAttribute('data-indent')).toBe('true');
  });

  it('keeps closed links out of the tab order and opens them from the keyboard (RTL too)', () => {
    const { fixture, el } = setupLinks();
    el.setAttribute('dir', 'rtl');
    document.body.appendChild(el);
    const trigger = el.querySelector<HTMLButtonElement>('.trigger')!;
    const panel = el.querySelector('.panel')!;
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(getComputedStyle(trigger).textAlign).toBe('start');
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(false);
    el.remove();
  });
});
