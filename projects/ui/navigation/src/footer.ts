import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import Call02Icon from '@hugeicons/core-free-icons/Call02Icon';
import Clock02Icon from '@hugeicons/core-free-icons/Clock02Icon';
import Globe02Icon from '@hugeicons/core-free-icons/Globe02Icon';
import Location01Icon from '@hugeicons/core-free-icons/Location01Icon';
import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon';
import { injectUiLinkNavigator, uiFollowLink } from '@zouriel/ui';

export interface UiFooterLink {
  label: string;
  href: string;
  external?: boolean;
  /** A short value shown bold at the end of the link and isolated left-to-right (an emergency number). */
  value?: string;
}

export type UiFooterContactIcon = 'location' | 'phone' | 'web' | 'mail' | 'clock';

/** One item of the contact row under the columns (address, phone, website, opening hours). */
export interface UiFooterContactRow {
  text: string;
  icon?: UiFooterContactIcon;
  href?: string;
  /** Isolate the text left-to-right (phone numbers, web addresses) so it reads correctly in RTL. */
  ltr?: boolean;
}

export interface UiFooterColumn {
  title: string;
  links: UiFooterLink[];
  /** Draw the column as a raised card (emergency numbers): its own surface, title colour and large values. */
  card?: boolean;
}

export interface UiFooterContact {
  label: string;
  value: string;
  href?: string;
}

let footerSeq = 0;

/**
 * `ui-footer` — site footer (`contentinfo` landmark) with brand/aside slots, responsive link columns
 * (accordion closed by default under 600px, or open two to a row with `phoneColumns="open"`), emergency/key contacts as LTR `tel:` links, and legal row.
 * Reads only semantic tokens so it takes its look from the surrounding theme or `ui-theme-provider`.
 */
@Component({
  selector: 'ui-footer',
  imports: [HugeiconsIconComponent, NgTemplateOutlet],
  template: `
    <footer class="ui-footer" [attr.aria-label]="label() || null">
      <div class="inner" [attr.data-size]="size()">
        <div class="main" [attr.data-layout]="layout()" [style.--footer-cols]="columns().length || 1">
        <div class="top">
          <div class="brand-wrap">
            <div class="brand"><ng-content select="[footer-brand]" /></div>
            @if (social().length) {
              <ul role="list" class="social" [attr.aria-label]="socialLabel()">
                @for (link of social(); track link.href + link.label) {
                  <li><ng-container [ngTemplateOutlet]="linkTpl" [ngTemplateOutletContext]="{ $implicit: link, cls: 'social-link' }" /></li>
                }
              </ul>
            }
          </div>
          <div class="aside"><ng-content select="[footer-aside]" /></div>
        </div>

        @if (columns().length) {
          <div class="columns" [class.accordion]="compact()" [class.open-pairs]="phoneColumns() === 'open'">
            @for (col of columns(); track col.title; let i = $index) {
              <nav class="col" [class.card]="!!col.card" [attr.aria-label]="col.title">
                @if (compact()) {
                  <button
                    type="button"
                    class="col-toggle"
                    [attr.aria-expanded]="isOpen(i)"
                    [attr.aria-controls]="panelId(i)"
                    (click)="toggle(i)">
                    <span>{{ col.title }}</span>
                    <hugeicons-icon class="chev" [class.open]="isOpen(i)" aria-hidden="true"
                      [icon]="arrowIcon" [size]="16" [strokeWidth]="1.8" />
                  </button>
                  <ul role="list" [id]="panelId(i)" [hidden]="!isOpen(i)">
                    @for (link of col.links; track link.href + link.label) {
                      <li><ng-container [ngTemplateOutlet]="linkTpl" [ngTemplateOutletContext]="{ $implicit: link, cls: 'link' }" /></li>
                    }
                  </ul>
                } @else {
                  <h3 class="col-title">{{ col.title }}</h3>
                  <ul role="list">
                    @for (link of col.links; track link.href + link.label) {
                      <li><ng-container [ngTemplateOutlet]="linkTpl" [ngTemplateOutletContext]="{ $implicit: link, cls: 'link' }" /></li>
                    }
                  </ul>
                }
              </nav>
            }
          </div>
        }
        </div>

        @if (contactRows().length) {
          <ul role="list" class="contact-rows" [attr.aria-label]="contactRowsLabel() || null">
            @for (row of contactRows(); track row.text) {
              <li class="contact-row">
                @if (row.icon) {
                  <hugeicons-icon class="contact-icon" aria-hidden="true" [icon]="contactIcon(row.icon)" [size]="16" [strokeWidth]="1.8" />
                }
                @if (row.href) {
                  <a class="contact-row-link" [href]="row.href" [attr.dir]="row.ltr ? 'ltr' : null" [class.ltr]="row.ltr">{{ row.text }}</a>
                } @else {
                  <span [attr.dir]="row.ltr ? 'ltr' : null" [class.ltr]="row.ltr">{{ row.text }}</span>
                }
              </li>
            }
          </ul>
        }

        @if (contacts().length) {
          <div class="contacts">
            @if (contactsTitle()) {
              <h3 class="contacts-title">{{ contactsTitle() }}</h3>
            }
            <ul role="list" class="contacts-list">
              @for (c of contacts(); track c.label + c.value) {
                <li class="contact-item">
                  <span class="contact-label">{{ c.label }}</span>
                  <a class="contact-link" dir="ltr" [href]="c.href || telHref(c.value)">{{ c.value }}</a>
                </li>
              }
            </ul>
          </div>
        }

        <div class="bottom">
          @if (legal()) {
            <p class="legal-text">{{ legal() }}</p>
          }
          @if (legalLinks().length) {
            <ul role="list" class="legal-links">
              @for (link of legalLinks(); track link.href + link.label) {
                <li><ng-container [ngTemplateOutlet]="linkTpl" [ngTemplateOutletContext]="{ $implicit: link, cls: 'legal-link' }" /></li>
              }
            </ul>
          }
          <div class="legal-aside"><ng-content select="[footer-legal]" /></div>
        </div>
      </div>
      @if (stripe()) {
        <div class="stripe" aria-hidden="true"></div>
      }
    </footer>

    <ng-template #linkTpl let-link let-cls="cls">
      <a
        [class]="cls"
        [class.has-value]="!!link.value"
        [href]="link.href"
        [attr.target]="link.external ? '_blank' : null"
        [attr.rel]="link.external ? 'noopener noreferrer' : null"
        (click)="follow($event, link)"><span>{{ link.label }}</span>@if (link.value) {<b class="link-value" dir="ltr">{{ link.value }}</b>}</a>
    </ng-template>
  `,
  styles: `
    :host { display: block; }
    /* --ui-footer-bg: a theme's own footer colour (atoll-dark: footer navy); the page colour otherwise. */
    .ui-footer {
      background: var(--ui-footer-bg, var(--ui-color-bg));
      color: var(--ui-color-text);
      border-top: 1px solid var(--ui-color-border);
      font-family: var(--ui-font-default);
      font-size: var(--ui-font-size-sm);
      line-height: var(--ui-line-height-body);
    }
    /* --ui-footer-pad-block and --ui-footer-gap: a theme's own room above and below the footer and between its rows
       (atoll: 80 and 56 on wide screens, as the v2 "Footer"). */
    .inner {
      margin-inline: auto;
      padding: var(--ui-footer-pad-block, var(--ui-space-8)) var(--ui-space-4);
      width: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: var(--ui-footer-gap, var(--ui-space-6));
    }
    .inner[data-size="sm"] { max-width: 640px; }
    .inner[data-size="md"] { max-width: 860px; }
    .inner[data-size="lg"] { max-width: 1100px; }
    .inner[data-size="xl"] { max-width: 1320px; }
    .inner[data-size="full"] { max-width: none; }
    /* The page column, as ui-container size="page": the content is --ui-page-max-width wide, the gutters
       outside it, so the footer lines up with the header and page sections. */
    .inner[data-size="page"] { max-width: calc(var(--ui-page-max-width) + 2 * var(--ui-page-gutter)); padding-inline: var(--ui-page-gutter); }

    .main { display: flex; flex-direction: column; gap: var(--ui-footer-gap, var(--ui-space-6)); }

    .top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--ui-space-6);
    }
    .brand:empty, .aside:empty, .legal-aside:empty { display: none; }
    .top:has(.brand:empty):has(.aside:empty):not(:has(.social)) { display: none; }
    .brand-wrap { flex: 1 1 240px; min-width: 0; display: flex; flex-direction: column; gap: var(--ui-space-4); }
    .brand { min-width: 0; }
    .brand-wrap:has(.brand:empty):not(:has(.social)) { display: none; }
    ul.social[role="list"] { flex-direction: row; flex-wrap: wrap; gap: var(--ui-space-2) var(--ui-space-4); }
    .social-link { color: var(--ui-color-text); text-decoration: none; border-radius: var(--ui-radius-xs); }
    .social-link:hover { text-decoration: underline; }

    /* brand-column: the brand (and its social row) is the first, wider column beside the link columns
       from 1100px, as on a council site's footer (five columns with four link groups). */
    @media (min-width: 1100px) {
      .main[data-layout="brand-column"] {
        display: grid;
        grid-template-columns: 1.5fr repeat(var(--footer-cols), minmax(0, 1fr));
        gap: var(--ui-space-8);
        align-items: start;
      }
      .main[data-layout="brand-column"] .top { flex-direction: column; }
      .main[data-layout="brand-column"] .top > * { flex: none; }
      .main[data-layout="brand-column"] .aside { max-width: none; }
      .main[data-layout="brand-column"] .columns { display: contents; }
    }
    .aside { flex: 1 1 260px; max-width: 420px; min-width: 0; }

    .columns {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: var(--ui-space-6);
    }
    /* phoneColumns="open": under 600px the columns stay open, two to a row. */
    @media (max-width: 599px) {
      .columns.open-pairs { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ui-space-6) var(--ui-space-4); }
      /* A card column (emergency numbers) takes the whole row: in half a phone its labels wrapped beside the numbers
         and the other half stayed empty. */
      .columns.open-pairs .col.card { grid-column: 1 / -1; }
    }
    .columns.accordion {
      display: flex;
      flex-direction: column;
      gap: 0;
      border-top: 1px solid var(--ui-color-border);
    }
    .columns.accordion .col {
      border-bottom: 1px solid var(--ui-color-border);
    }

    .col-title {
      margin: 0 0 var(--ui-space-3);
      font-family: var(--ui-footer-title-font, var(--ui-font-display));
      font-size: var(--ui-font-size-sm);
      font-weight: var(--ui-font-weight-control);
      color: var(--ui-color-text);
    }
    .col-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-2);
      width: 100%;
      min-height: var(--ui-size-touch);
      padding: var(--ui-space-3) 0;
      background: none;
      border: none;
      color: var(--ui-color-text);
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-sm);
      font-weight: var(--ui-font-weight-control);
      text-align: start;
      cursor: pointer;
    }
    .col-toggle:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); border-radius: var(--ui-radius-xs); }
    .chev { flex: none; color: var(--ui-color-text-muted); transition: transform var(--ui-motion-fast) var(--ui-ease-standard); }
    .chev.open { transform: rotate(180deg); }

    /* --ui-footer-link-gap: the space between a column's links (atoll: 14, as the v2 "Footer"). */
    ul[role="list"] {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ui-footer-link-gap, var(--ui-space-2));
    }
    ul[role="list"][hidden] { display: none; }
    .columns.accordion ul[role="list"]:not([hidden]) {
      padding-bottom: var(--ui-space-4);
    }
    /* --ui-footer-link-size: a theme's own size for the column links (atoll: 16 on 24, as the v2 "Footer"); a link is
       never less than 24px tall, so a column of them is a list of targets a finger can hit (WCAG 2.5.8). */
    .link {
      display: inline-flex;
      align-items: center;
      min-block-size: 24px;
      font-size: var(--ui-footer-link-size, inherit);
      color: var(--ui-color-text-secondary);
      text-decoration: none;
      border-radius: var(--ui-radius-xs);
      transition: color var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .link:hover { color: var(--ui-color-text); text-decoration: underline; }
    .link:focus-visible, .social-link:focus-visible, .legal-link:focus-visible, .contact-row-link:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
    }
    .link.has-value { display: flex; justify-content: space-between; gap: var(--ui-space-3); max-width: 15rem; }
    /* A card column (emergency numbers): raised, its title in the card's colour, the numbers large. */
    .col.card {
      align-self: start;
      padding: var(--ui-space-5) var(--ui-space-6);
      border-radius: var(--ui-footer-card-radius, var(--ui-radius-lg));
      background: var(--ui-footer-card-bg, var(--ui-color-surface-raised));
    }
    .col.card .col-title { color: var(--ui-footer-card-title-color, var(--ui-color-text)); }
    .col.card .link.has-value { max-width: none; }
    .col.card .link-value { font-family: var(--ui-font-display); font-size: var(--ui-footer-card-value-size, var(--ui-font-size-lg)); font-weight: 500; }
    .link-value { color: var(--ui-color-text); font-weight: var(--ui-font-weight-control); unicode-bidi: isolate; }

    ul.contact-rows[role="list"] {
      list-style: none;
      margin: 0;
      padding: var(--ui-space-4) 0 0;
      border-top: 1px solid var(--ui-color-border);
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--ui-space-3) var(--ui-space-7);
    }
    .contact-row { display: inline-flex; align-items: center; gap: var(--ui-space-2); color: var(--ui-color-text-secondary); }
    .contact-icon { flex: none; color: var(--ui-color-text-muted); }
    .contact-row-link, .legal-link { text-decoration: none; border-radius: var(--ui-radius-xs); }
    .contact-row-link { color: inherit; }
    .contact-row-link:hover, .legal-link:hover { text-decoration: underline; }
    .ltr { unicode-bidi: isolate; }

    ul.legal-links[role="list"] { flex-direction: row; flex-wrap: wrap; gap: var(--ui-space-2) var(--ui-space-5); }
    .legal-link { color: var(--ui-color-text-secondary); }
    .legal-link:hover { color: var(--ui-color-text); }

    .stripe { height: var(--ui-brand-stripe-height); background: var(--ui-brand-stripe); }

    .contacts {
      padding-top: var(--ui-space-4);
      border-top: 1px solid var(--ui-color-border);
      display: flex;
      flex-direction: column;
      gap: var(--ui-space-3);
    }
    .contacts-title {
      margin: 0;
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-sm);
      font-weight: var(--ui-font-weight-control);
      color: var(--ui-color-text);
    }
    .contacts-list {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--ui-space-4) var(--ui-space-6);
    }
    .contact-item {
      display: inline-flex;
      align-items: baseline;
      gap: var(--ui-space-2);
    }
    .contact-label { color: var(--ui-color-text-muted); }
    .contact-link {
      color: var(--ui-color-text);
      font-weight: var(--ui-font-weight-control);
      text-decoration: none;
      unicode-bidi: isolate;
      border-radius: var(--ui-radius-xs);
    }
    .contact-link:hover { text-decoration: underline; }
    .contact-link:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }

    .bottom {
      padding-top: var(--ui-space-4);
      border-top: 1px solid var(--ui-color-border);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: var(--ui-space-3);
    }
    .bottom:has(.legal-aside:empty):not(:has(.legal-text)):not(:has(.legal-links)) { display: none; }
    .legal-text { margin: 0; color: var(--ui-color-text-muted); }
    .legal-aside { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-4); }

    @media (pointer: coarse) {
      .link, .contact-link, .social-link, .legal-link { min-height: var(--ui-size-touch); display: inline-flex; align-items: center; }
    }
    @media (prefers-reduced-motion: reduce) {
      .chev, .link { transition: none; }
    }
  `,
})
export class UiFooter {
  columns = input<UiFooterColumn[]>([]);
  contacts = input<UiFooterContact[]>([]);
  contactsTitle = input<string>('');
  legal = input<string>('');
  label = input<string>('');
  size = input<'sm' | 'md' | 'lg' | 'xl' | 'full' | 'page'>('xl');
  /** `brand-column`: from 1100px the brand block is the first column beside the link columns. */
  layout = input<'stacked' | 'brand-column'>('stacked');
  /** Social media links under the brand block (shown only when given). */
  social = input<UiFooterLink[]>([]);
  socialLabel = input<string>('Social media');
  /** Address, phone, web and hours row under the columns, each with an optional icon. */
  contactRows = input<UiFooterContactRow[]>([]);
  contactRowsLabel = input<string>('');
  /** Legal links (accessibility, privacy) in the base row beside the legal text. */
  legalLinks = input<UiFooterLink[]>([]);
  /** The theme's brand stripe (`--ui-brand-stripe`) along the bottom edge. */
  stripe = input<boolean>(false);

  protected readonly arrowIcon = ArrowDown01Icon;
  /**
   * The link columns under 600px: `accordion` (default) folds each into a button that opens it; `open` (0.129.0)
   * keeps them open, two to a row.
   */
  phoneColumns = input<'accordion' | 'open'>('accordion');
  private readonly narrow = signal(false);
  protected readonly compact = computed(() => this.narrow() && this.phoneColumns() === 'accordion');
  private readonly openCols = signal<ReadonlySet<number>>(new Set());
  private readonly idPrefix = `ui-footer-${footerSeq++}`;
  private readonly navigator = injectUiLinkNavigator();
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    if (!isPlatformBrowser(this.platformId) || typeof window.matchMedia !== 'function') return;
    effect((onCleanup) => {
      const mql = window.matchMedia('(max-width: 599px)');
      const apply = () => this.narrow.set(mql.matches);
      apply();
      mql.addEventListener('change', apply);
      onCleanup(() => mql.removeEventListener('change', apply));
    });
  }

  private static readonly contactIcons = {
    location: Location01Icon,
    phone: Call02Icon,
    web: Globe02Icon,
    mail: Mail01Icon,
    clock: Clock02Icon,
  } as const;

  protected contactIcon(icon: UiFooterContactIcon) {
    return UiFooter.contactIcons[icon];
  }

  protected isOpen(index: number): boolean {
    return this.openCols().has(index);
  }

  protected toggle(index: number): void {
    this.openCols.update((set) => {
      const next = new Set(set);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  protected panelId(index: number): string {
    return `${this.idPrefix}-col-${index}`;
  }

  protected telHref(value: string): string {
    return `tel:${value.replace(/\s+/g, '')}`;
  }

  protected follow(event: MouseEvent, link: UiFooterLink): void {
    uiFollowLink(this.navigator, link.href, event, link.external ? '_blank' : undefined);
  }
}
