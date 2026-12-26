import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  UiFooter,
  type UiFooterColumn,
  type UiFooterContact,
  type UiFooterContactRow,
  type UiFooterLink,
} from './footer';

@Component({
  imports: [UiFooter],
  template: `
    <ui-footer
      [columns]="columns()"
      [contacts]="contacts()"
      contactsTitle="In an emergency"
      legal="© 2026 Addu City Council"
      label="Site footer"
      [size]="size()"
      [phoneColumns]="phoneColumns()"
    >
      <div footer-brand id="brand">Addu City</div>
      <div footer-aside id="aside">Subscribe</div>
      <div footer-legal id="legal-links">Privacy</div>
    </ui-footer>
  `,
})
class FooterHost {
  columns = signal<UiFooterColumn[]>([
    {
      title: 'Services',
      links: [
        { label: 'Permits', href: '/permits' },
        { label: 'Waste', href: '/waste' },
      ],
    },
    {
      title: 'Council',
      links: [{ label: 'About', href: 'https://example.com', external: true }],
    },
  ]);
  contacts = signal<UiFooterContact[]>([
    { label: 'Police', value: '119' },
    { label: 'Hotline', value: '+960 688 5000' },
  ]);
  size = signal<'sm' | 'md' | 'lg' | 'xl' | 'full'>('xl');
  phoneColumns = signal<'accordion' | 'open'>('accordion');
}

describe('UiFooter', () => {
  const originalMatchMedia = window.matchMedia;
  let narrow = false;

  beforeEach(() => {
    narrow = false;
    window.matchMedia = ((q: string) => ({
      matches: narrow,
      media: q,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('renders a contentinfo landmark with named nav columns, slots, and container size', () => {
    const f = TestBed.createComponent(FooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const footer = el.querySelector('footer');
    expect(footer).not.toBeNull();
    expect(footer!.getAttribute('aria-label')).toBe('Site footer');

    expect(el.querySelector('#brand')?.textContent).toContain('Addu City');
    expect(el.querySelector('#aside')?.textContent).toContain('Subscribe');
    expect(el.querySelector('#legal-links')?.textContent).toContain('Privacy');
    expect(el.querySelector('.legal-text')?.textContent).toContain('© 2026 Addu City Council');

    const navs = Array.from(el.querySelectorAll('footer nav'));
    expect(navs.length).toBe(2);
    expect(navs[0].getAttribute('aria-label')).toBe('Services');
    expect(navs[1].getAttribute('aria-label')).toBe('Council');
    expect(navs[0].querySelectorAll('ul[role="list"] li a').length).toBe(2);

    const ext = navs[1].querySelector('a')!;
    expect(ext.getAttribute('target')).toBe('_blank');
    expect(ext.getAttribute('rel')).toBe('noopener noreferrer');

    const inner = el.querySelector('.inner')!;
    expect(inner.getAttribute('data-size')).toBe('xl');
    f.componentInstance.size.set('md');
    f.detectChanges();
    expect(inner.getAttribute('data-size')).toBe('md');
  });

  it('draws a card column as a raised card with its own title colour and large values; the others stay plain', () => {
    const f = TestBed.createComponent(FooterHost);
    f.componentInstance.columns.set([
      { title: 'Council', links: [{ label: 'Jobs', href: '/jobs' }] },
      {
        title: 'In an emergency',
        card: true,
        links: [{ label: 'Police', href: 'tel:119', value: '119' }],
      },
    ]);
    f.detectChanges();
    const [plain, card] = Array.from((f.nativeElement as HTMLElement).querySelectorAll('nav.col'));
    expect(plain.classList.contains('card')).toBe(false);
    expect(card.classList.contains('card')).toBe(true);
    expect(card.querySelector('.link-value')!.textContent).toBe('119');
    const css = (UiFooter as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles
      .join('')
      .replace(/%NS%/g, '')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    expect(css).toContain('background: var(--ui-footer-bg, var(--ui-color-bg));');
    expect(css).toContain('font-family: var(--ui-footer-title-font, var(--ui-font-display));');
    expect(css).toMatch(
      /\.col\.card \{ align-self: start; padding: var\(--ui-space-5\) var\(--ui-space-6\); border-radius: var\(--ui-footer-card-radius, var\(--ui-radius-lg\)\); background: var\(--ui-footer-card-bg, var\(--ui-color-surface-raised\)\); \}/,
    );
    expect(css).toContain(
      '.col.card .col-title { color: var(--ui-footer-card-title-color, var(--ui-color-text)); }',
    );
  });

  it('renders contacts as LTR tel: links', () => {
    const f = TestBed.createComponent(FooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll('.contact-link')) as HTMLAnchorElement[];
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('tel:119');
    expect(links[0].getAttribute('dir')).toBe('ltr');
    expect(links[1].getAttribute('href')).toBe('tel:+9606885000');
    expect(links[1].getAttribute('dir')).toBe('ltr');
  });

  it('collapses columns into an accordion closed by default under 600px', () => {
    narrow = true;
    const f = TestBed.createComponent(FooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const toggles = Array.from(el.querySelectorAll('button.col-toggle')) as HTMLButtonElement[];
    expect(toggles.length).toBe(2);
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    expect(toggles[1].getAttribute('aria-expanded')).toBe('false');

    const lists = Array.from(el.querySelectorAll('.columns ul')) as HTMLElement[];
    expect(lists[0].hasAttribute('hidden')).toBe(true);
    expect(lists[1].hasAttribute('hidden')).toBe(true);
    document.body.appendChild(el);
    expect(getComputedStyle(lists[0]).display).toBe('none');

    toggles[0].click();
    f.detectChanges();
    expect(toggles[0].getAttribute('aria-expanded')).toBe('true');
    expect(lists[0].hasAttribute('hidden')).toBe(false);
    expect(getComputedStyle(lists[0]).display).toBe('flex');
    expect(lists[1].hasAttribute('hidden')).toBe(true);
    el.remove();
  });

  it('phoneColumns="open": under 600px the columns stay open with their headings, two to a row', () => {
    narrow = true;
    const f = TestBed.createComponent(FooterHost);
    f.componentInstance.phoneColumns.set('open');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('button.col-toggle').length).toBe(0);
    expect(Array.from(el.querySelectorAll('h3.col-title')).map((h) => h.textContent)).toEqual([
      'Services',
      'Council',
    ]);
    const columns = el.querySelector('.columns') as HTMLElement;
    expect(columns.classList).toContain('open-pairs');
    expect(columns.classList).not.toContain('accordion');
    expect(
      Array.from(el.querySelectorAll('.columns ul')).every((ul) => !ul.hasAttribute('hidden')),
    ).toBe(true);
    // Back to the default, the same narrow footer folds again.
    f.componentInstance.phoneColumns.set('accordion');
    f.detectChanges();
    expect(el.querySelectorAll('button.col-toggle').length).toBe(2);
  });

  it('renders the site-footer extras: social row, contact rows, legal links, stripe and brand column', () => {
    const f = TestBed.createComponent(SiteFooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const social = el.querySelector('ul.social')!;
    expect(social.getAttribute('aria-label')).toBe('Follow us');
    expect(Array.from(social.querySelectorAll('a')).map((a) => a.textContent?.trim())).toEqual([
      'Photos',
      'Videos',
    ]);
    expect(social.querySelector('a')!.getAttribute('rel')).toBe('noopener noreferrer');
    expect(el.querySelector('.brand-wrap')!.contains(social)).toBe(true);

    const rows = Array.from(el.querySelectorAll('.contact-rows li'));
    expect(rows.length).toBe(3);
    expect(rows[0].querySelector('hugeicons-icon')!.getAttribute('aria-hidden')).toBe('true');
    const phone = rows[1].querySelector('a')!;
    expect(phone.getAttribute('href')).toBe('tel:1500');
    expect(phone.getAttribute('dir')).toBe('ltr');
    expect(rows[2].querySelector('hugeicons-icon')).toBeNull();
    expect(rows[2].querySelector('span')!.hasAttribute('dir')).toBe(false);

    const legal = Array.from(el.querySelectorAll('.bottom .legal-links a'));
    expect(legal.map((a) => a.getAttribute('href'))).toEqual(['/accessibility', '/privacy']);

    const value = el.querySelector('nav .link.has-value .link-value')!;
    expect(value.textContent).toBe('119');
    expect(value.getAttribute('dir')).toBe('ltr');
    expect(el.querySelectorAll('nav .link-value').length).toBe(1);

    const stripe = el.querySelector('.stripe')!;
    expect(stripe.getAttribute('aria-hidden')).toBe('true');
    expect(stripe.parentElement!.tagName).toBe('FOOTER');

    const main = el.querySelector('.main') as HTMLElement;
    expect(main.getAttribute('data-layout')).toBe('brand-column');
    expect(main.style.getPropertyValue('--footer-cols')).toBe('2');
    expect(el.querySelector('.inner')!.getAttribute('data-size')).toBe('page');
  });

  it('leaves the extras out by default (no social row, contact rows, legal links or stripe)', () => {
    const f = TestBed.createComponent(FooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('ul.social')).toBeNull();
    expect(el.querySelector('.contact-rows')).toBeNull();
    expect(el.querySelector('.legal-links')).toBeNull();
    expect(el.querySelector('.stripe')).toBeNull();
    expect(el.querySelector('.main')!.getAttribute('data-layout')).toBe('stacked');
  });

  it('keeps every link reachable by keyboard in RTL, social and legal links included', () => {
    const f = TestBed.createComponent(SiteFooterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    el.setAttribute('dir', 'rtl');
    const links = Array.from(el.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links.length).toBe(2 + 1 + 3 + 2);
    for (const a of links) {
      expect(a.hasAttribute('href')).toBe(true);
      expect(a.tabIndex).toBe(0);
    }
    links[0].focus();
    expect(document.activeElement).toBe(links[0]);
  });

  it('phoneColumns="open": a card column (emergency numbers) takes the whole row on a phone, not half of it', () => {
    const css = ((UiFooter as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    const phone = css.split('@media (max-width: 599px)')[1] ?? '';
    expect(phone).toMatch(/^ \{ \.columns\.open-pairs \{[^}]*\} \.columns\.open-pairs \.col\.card \{ grid-column: 1 \/ -1; \} \}/);
  });

  it('links are at least 24px tall, with the link size, link gap, padding and row gap a theme sets (atoll: the v2 footer)', () => {
    const css = ((UiFooter as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    expect(css).toMatch(/\.link \{ display: inline-flex; align-items: center; min-block-size: 24px; font-size: var\(--ui-footer-link-size, inherit\);/);
    expect(css).toMatch(/ul\[role="?list"?\] \{ list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var\(--ui-footer-link-gap, var\(--ui-space-2\)\); \}/);
    expect(css).toContain('padding: var(--ui-footer-pad-block, var(--ui-space-8)) var(--ui-space-4);');
    expect(css).toMatch(/\.inner \{[^}]*gap: var\(--ui-footer-gap, var\(--ui-space-6\)\); \}/);
    expect(css).toContain('.main { display: flex; flex-direction: column; gap: var(--ui-footer-gap, var(--ui-space-6)); }');
  });

  it('size page: the same column as ui-container size="page" (content at --ui-page-max-width, gutters outside), so it lines up with the header', () => {
    const css = ((UiFooter as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\[_ng(content|host)-%COMP%\]/g, '')
      .replace(/\s+/g, ' ');
    expect(css).toMatch(
      /\.inner\[data-size="?page"?\] \{ max-width: calc\(var\(--ui-page-max-width\) \+ 2 \* var\(--ui-page-gutter\)\); padding-inline: var\(--ui-page-gutter\); \}/,
    );
    // The other sizes keep their fixed widths.
    expect(css).toMatch(/\.inner\[data-size="?xl"?\] \{ max-width: 1320px; \}/);
  });
});

@Component({
  imports: [UiFooter],
  template: `
    <ui-footer
      layout="brand-column"
      size="page"
      [columns]="columns"
      [social]="social"
      socialLabel="Follow us"
      [contactRows]="rows"
      [legalLinks]="legalLinks"
      [stripe]="true"
      legal="© 2026 Harbourside City Council"
    >
      <div footer-brand>Harbourside City</div>
    </ui-footer>
  `,
})
class SiteFooterHost {
  columns: UiFooterColumn[] = [
    {
      title: 'Services',
      links: [
        { label: 'All services', href: '/services' },
        { label: 'Report a problem', href: '/report' },
      ],
    },
    { title: 'Emergency', links: [{ label: 'Police', href: 'tel:119', value: '119' }] },
  ];
  social: UiFooterLink[] = [
    { label: 'Photos', href: 'https://photos.example.com', external: true },
    { label: 'Videos', href: 'https://videos.example.com', external: true },
  ];
  rows: UiFooterContactRow[] = [
    { icon: 'location', text: 'Town Hall, Harbourside' },
    { icon: 'phone', text: '1500', href: 'tel:1500', ltr: true },
    { text: 'Sunday to Thursday, 08:00 to 14:00' },
  ];
  legalLinks: UiFooterLink[] = [
    { label: 'Accessibility', href: '/accessibility' },
    { label: 'Privacy', href: '/privacy' },
  ];
}
