import { NgTemplateOutlet } from '@angular/common';
import { Component, input, model, output, computed } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import type { IconSvgObject } from '@hugeicons/angular';
import { injectUiStrings } from '@zouriel/ui';

export interface UiSideNavItem {
  label: string;
  value: string;
  /** A HugeIcons icon (drawn in currentColor), or a short string such as a letter. */
  icon?: string | IconSvgObject;
  badge?: string | number;
  disabled?: boolean;
  /**
   * Where the item leads. With an href the item renders as a real `<a>`, so crawlers and
   * "open in new tab" can follow it. A plain click still emits `(navigate)` (and the browser's own
   * navigation is prevented) so the app can route with its router; a modified click (ctrl, cmd,
   * shift, middle button) is left to the browser.
   */
  href?: string;
}
export interface UiSideNavGroup {
  label?: string;
  items: UiSideNavItem[];
}

/**
 * `ui-side-nav` — vertical, grouped navigation rail (docs/app sidebar). Bind
 * `[(active)]` to the selected value and listen to `(navigate)`. Router-
 * agnostic: map the emitted item to a route yourself. Give items an `href` to render them as
 * links (crawlable, open-in-new-tab) while still routing through `(navigate)` on a plain click.
 */
@Component({
  selector: 'ui-side-nav',
  imports: [NgTemplateOutlet, HugeiconsIconComponent],
  template: `
    <nav class="ui-side-nav" [attr.aria-label]="labelText()">
      @for (group of groups(); track $index) {
        <div class="group">
          @if (group.label) { <div class="group-label">{{ group.label }}</div> }
          <ul role="list">
            @for (item of group.items; track item.value) {
              <li>
                @if (item.href != null) {
                  <a
                    class="item"
                    [attr.href]="item.disabled ? null : item.href"
                    [class.active]="item.value === active()"
                    [attr.aria-current]="item.value === active() ? 'page' : null"
                    [attr.aria-disabled]="item.disabled ? 'true' : null"
                    (click)="follow($event, item)">
                    <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: item }" />
                  </a>
                } @else {
                  <button
                    type="button"
                    class="item"
                    [class.active]="item.value === active()"
                    [attr.aria-current]="item.value === active() ? 'page' : null"
                    [disabled]="item.disabled"
                    (click)="choose(item)">
                    <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: item }" />
                  </button>
                }
              </li>
            }
          </ul>
        </div>
      }
    </nav>

    <ng-template #content let-item>
      @if (item.icon) {
        <span class="icon" aria-hidden="true">
          @if (isSvg(item.icon)) { <hugeicons-icon [icon]="item.icon" [size]="16" [strokeWidth]="1.8" /> } @else { {{ item.icon }} }
        </span>
      }
      <span class="label">{{ item.label }}</span>
      @if (item.badge != null) { <span class="badge">{{ item.badge }}</span> }
    </ng-template>
  `,
  styles: `
    :host { display: block; }
    .ui-side-nav { display: flex; flex-direction: column; gap: var(--ui-space-4); font-family: var(--ui-font-default); line-height: 1.35; }
    .group { display: flex; flex-direction: column; gap: var(--ui-space-1); }
    /* Group labels: small mono capitals by default; a theme can set them as plain words (--ui-side-nav-group-*). */
    .group-label { font-family: var(--ui-side-nav-group-font, var(--ui-font-mono));
      font-size: var(--ui-side-nav-group-size, 11px); font-weight: var(--ui-side-nav-group-weight, 400);
      text-transform: var(--ui-side-nav-group-transform, uppercase); letter-spacing: var(--ui-side-nav-group-tracking, 0.16em);
      color: var(--ui-side-nav-group-color, var(--ui-color-text-muted)); padding: 0 var(--ui-space-3); margin-bottom: 2px; }
    ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1px; }
    /* A theme can size the items too (--ui-side-nav-item-size, -pad-block, -gap, --ui-side-nav-icon-size) and let long
       labels wrap onto a second line instead of being cut off (--ui-side-nav-label-wrap: normal). */
    .item { position: relative; display: flex; align-items: center; gap: var(--ui-side-nav-item-gap, var(--ui-space-2)); width: 100%;
      padding: var(--ui-side-nav-item-pad-block, var(--ui-space-1)) var(--ui-space-3); background: none; border: none; border-radius: var(--ui-radius);
      color: var(--ui-side-nav-item-color, var(--ui-color-text-muted)); font: inherit; font-size: var(--ui-side-nav-item-size, var(--ui-font-size-sm)); font-weight: var(--ui-side-nav-item-weight, inherit); text-align: start; text-decoration: none; cursor: pointer;
      box-sizing: border-box;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard), color var(--ui-motion-fast) var(--ui-ease-standard); }
    .item:hover:not(:disabled):not([aria-disabled='true']) { background: var(--ui-color-surface-hover); color: var(--ui-color-text); }
    .item.active { --ui-color-icon: currentColor; }
    .item.active { background: var(--ui-color-selected); color: var(--ui-color-text); font-weight: 600; }
    .item.active:hover:not(:disabled):not([aria-disabled='true']) {
      /* Redeclared, not inherited — .item:hover:not(:disabled) above has higher specificity
         (one class + two pseudo-classes) than .item.active (two classes), so without this the
         generic hover background wins and the active highlight disappears on hover. */
      background: var(--ui-color-selected);
    }
    .item.active::before { content: ''; position: absolute; inset-inline-start: 0; inset-block: var(--ui-space-1); width: 2px; border-radius: var(--ui-radius-pill); background: var(--ui-color-primary); }
    .item:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .item:disabled, .item[aria-disabled='true'] { opacity: .5; cursor: not-allowed; }
    @media (pointer: coarse) { .item { min-height: var(--ui-size-touch); } }
    .icon { flex: none; width: max(18px, var(--ui-side-nav-icon-size, 16px)); display: inline-flex; align-items: center; justify-content: center; }
    .icon ::ng-deep svg { width: var(--ui-side-nav-icon-size, 16px); height: var(--ui-side-nav-icon-size, 16px); }
    .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: var(--ui-side-nav-label-wrap, nowrap); overflow-wrap: break-word; }
    .badge { flex: none; font-size: 11px; font-weight: 600; line-height: 16px; padding: 0 var(--ui-space-1); border-radius: var(--ui-radius-pill);
      font-variant-numeric: tabular-nums; background: var(--ui-color-surface-raised); color: var(--ui-color-text-muted); }
  `,
})
export class UiSideNav {
  protected readonly strings = injectUiStrings();
  groups = input<UiSideNavGroup[]>([]);
  active = model<string>('');
  /** Default: the built-in `sidebarLabel` (Sidebar), which follows the app's language. */
  label = input<string | undefined>(undefined);
  protected readonly labelText = computed(() => this.label() ?? this.strings.sidebarLabel);
  navigate = output<UiSideNavItem>();

  /** A HugeIcons icon is an array of [tag, attributes] pairs; a text icon is a string. */
  protected isSvg(icon: string | IconSvgObject | undefined): icon is IconSvgObject {
    return Array.isArray(icon);
  }

  protected choose(item: UiSideNavItem): void {
    if (item.disabled) return;
    this.active.set(item.value);
    this.navigate.emit(item);
  }

  /** A link item: route in-app on a plain primary click, leave anything else to the browser. */
  protected follow(event: MouseEvent, item: UiSideNavItem): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.choose(item);
  }
}
