import {
  Component, contentChildren, forwardRef, inject, input, signal,
} from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { injectUiLinkNavigator, uiFollowLink } from '@zouriel/ui';

let accSeq = 0;

/** `ui-accordion-item` — a titled, collapsible panel. Use inside `ui-accordion`. */
@Component({
  selector: 'ui-accordion-item',
  // `title` is an input here, not a tooltip: drop the native attribute so hovering doesn't show one.
  host: { '[attr.title]': 'null' },
  template: `
    <div class="item">
      <h3 class="head">
        <button
          type="button"
          class="trigger"
          [id]="btnId"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="panelId"
          (click)="toggle()">
          <span class="lead"><ng-content select="[accordion-lead]" /></span>
          <span class="title">{{ title() }}@if (subtitle()) {<small class="subtitle">{{ subtitle() }}</small>}</span>
          <span class="chevron" [class.open]="open()" aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </button>
      </h3>
      <div class="panel" [class.open]="open()" role="region" [id]="panelId" [attr.aria-labelledby]="btnId" [attr.inert]="open() ? null : ''">
        <div class="panel-inner"><div class="pad"><ng-content /></div></div>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; border-bottom: 1px solid var(--ui-color-border); }
    .head { margin: 0; }
    .trigger {
      display: flex; align-items: center; justify-content: space-between; gap: var(--ui-space-3);
      width: 100%; min-height: var(--ui-size-lg); box-sizing: border-box;
      padding: var(--ui-space-2);
      background: none; border: none; cursor: pointer;
      font: inherit; font-family: var(--ui-font-default); font-size: var(--ui-font-size-md); font-weight: 500; line-height: 1.35;
      color: var(--ui-color-text); text-align: start;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard);
    }
    @media (pointer: coarse) { .trigger { min-height: var(--ui-size-touch); } }
    .trigger:hover { background: var(--ui-color-surface-hover); }
    /* Full-width row: an inset ring, so neighbours and the item borders don't cover it. */
    .trigger:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); border-radius: var(--ui-radius-xs); }
    .lead { display: inline-flex; flex: none; }
    .lead:empty { display: none; }
    .title { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .subtitle { display: block; margin-top: 2px; font-size: var(--ui-font-size-sm); font-weight: 400; color: var(--ui-color-text-muted); }
    .chevron { flex: none; display: inline-flex; transition: transform var(--ui-motion-base) var(--ui-ease-standard); color: var(--ui-color-text-muted); }
    .chevron.open { transform: rotate(180deg); }
    .panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--ui-motion-base) var(--ui-ease-standard); }
    .panel.open { grid-template-rows: 1fr; }
    .panel-inner { overflow: hidden; }
    .pad { padding: var(--ui-space-1) var(--ui-space-2) var(--ui-space-3); color: var(--ui-color-text-muted); font-family: var(--ui-font-default); line-height: 1.45; }
  `,
})
export class UiAccordionItem {
  private parent = inject(forwardRef(() => UiAccordion), { optional: true });
  title = input.required<string>();
  /** A one-line description under the title (what the group holds). */
  subtitle = input<string>('');
  readonly open = signal(false);
  private readonly seq = accSeq++;
  readonly btnId = `ui-acc-btn-${this.seq}`;
  readonly panelId = `ui-acc-panel-${this.seq}`;

  protected toggle(): void {
    if (this.parent) this.parent.toggle(this);
    else this.open.update((v) => !v);
  }
}

/** `ui-accordion` — groups `ui-accordion-item`s. Single-open unless `multiple`. */
@Component({
  selector: 'ui-accordion',
  template: `<div class="ui-accordion"><ng-content /></div>`,
  styles: `
    :host { display: block; }
    .ui-accordion { border-top: 1px solid var(--ui-color-border); }
  `,
})
export class UiAccordion {
  multiple = input(false);
  readonly items = contentChildren(UiAccordionItem);

  toggle(item: UiAccordionItem): void {
    const willOpen = !item.open();
    if (willOpen && !this.multiple()) {
      for (const other of this.items()) if (other !== item) other.open.set(false);
    }
    item.open.set(willOpen);
  }
}

export interface UiAccordionLink {
  label: string;
  href: string;
  external?: boolean;
  /** The closing "see all" link: emphasised, with an arrow, on its own full-width line. */
  more?: boolean;
}

/**
 * `ui-accordion-links` — the body of an accordion item that is a list of links (a topic's services):
 * one column, two from 700px. `indent` lines the links up with the title when the item has an
 * `[accordion-lead]` icon.
 */
@Component({
  selector: 'ui-accordion-links',
  imports: [HugeiconsIconComponent],
  host: { '[attr.data-indent]': 'indent() || null' },
  template: `
    <ul role="list" class="links">
      @for (link of links(); track link.href + link.label) {
        <li [class.more]="link.more">
          <a
            class="link"
            [class.more]="link.more"
            [href]="link.href"
            [attr.target]="link.external ? '_blank' : null"
            [attr.rel]="link.external ? 'noopener noreferrer' : null"
            (click)="follow($event, link)">{{ link.label }}@if (link.more) {<hugeicons-icon class="arrow" aria-hidden="true" [icon]="arrowIcon" [size]="16" [strokeWidth]="1.8" />}</a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; }
    :host([data-indent]) .links { padding-inline-start: var(--ui-space-12); }
    .links { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
    @media (min-width: 700px) {
      .links { grid-template-columns: 1fr 1fr; column-gap: var(--ui-space-6); }
      li.more { grid-column: 1 / -1; }
    }
    .link {
      display: inline-flex; align-items: center; gap: var(--ui-space-1); min-height: 36px;
      color: var(--ui-color-text-secondary); text-decoration: none; font-family: var(--ui-font-default);
      font-size: var(--ui-font-size-md); border-radius: var(--ui-radius-xs);
    }
    .link:hover { color: var(--ui-color-primary); text-decoration: underline; }
    .link.more { color: var(--ui-color-primary); font-weight: 600; }
    .link:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    :host-context([dir="rtl"]) .arrow { transform: scaleX(-1); }
    @media (pointer: coarse) { .link { min-height: var(--ui-size-touch); } }
  `,
})
export class UiAccordionLinks {
  links = input<UiAccordionLink[]>([]);
  indent = input(false);
  protected readonly arrowIcon = ArrowRight01Icon;
  private readonly navigator = injectUiLinkNavigator();

  protected follow(event: MouseEvent, link: UiAccordionLink): void {
    uiFollowLink(this.navigator, link.href, event, link.external ? '_blank' : undefined);
  }
}
