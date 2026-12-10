import { Component, input } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';

/** The colour of an icon tile's icon (and, `soft`, its fill). */
export type UiIconTileTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'portal';

/**
 * `ui-icon-tile` — a small square that holds one icon: the glyph of a task card, a figure, a
 * contact row. `outline` (default): white with a hairline and a coloured icon; `soft`: the tone's
 * subtle fill; `plain`: just the coloured icon. `tone="portal"` takes `--ui-portal-color`, so a
 * `data-portal` ancestor picks it. Decorative: the text next to it names the thing.
 *
 *   <ui-icon-tile [icon]="ticketIcon" tone="danger" />
 */
@Component({
  selector: 'ui-icon-tile',
  imports: [HugeiconsIconComponent],
  host: { '[attr.data-size]': 'size()', '[attr.data-tone]': 'tone()', '[attr.data-appearance]': 'appearance()', 'aria-hidden': 'true' },
  template: `<hugeicons-icon [icon]="icon()" [size]="glyph[size()]" [strokeWidth]="1.6" />`,
  styles: `
    :host {
      --ui-icon-tile-size: 38px; --ui-icon-tile-color: var(--ui-color-primary);
      display: inline-grid; place-items: center; flex: none; box-sizing: border-box;
      inline-size: var(--ui-icon-tile-size); block-size: var(--ui-icon-tile-size);
      border-radius: calc(var(--ui-radius-sm) + 1px);
      color: var(--ui-icon-tile-color); background: var(--ui-color-surface); border: 1px solid var(--ui-color-border);
    }
    :host([data-size="sm"]) { --ui-icon-tile-size: 30px; border-radius: var(--ui-radius-xs); }
    :host([data-size="lg"]) { --ui-icon-tile-size: 44px; border-radius: var(--ui-radius); }
    :host([data-tone="success"]) { --ui-icon-tile-color: var(--ui-color-success); }
    :host([data-tone="warning"]) { --ui-icon-tile-color: var(--ui-color-warning); }
    :host([data-tone="danger"]) { --ui-icon-tile-color: var(--ui-color-danger); }
    :host([data-tone="info"]) { --ui-icon-tile-color: var(--ui-color-info); }
    :host([data-tone="neutral"]) { --ui-icon-tile-color: var(--ui-color-text-muted); }
    :host([data-tone="portal"]) { --ui-icon-tile-color: var(--ui-portal-color); }
    :host([data-appearance="soft"]) { border-color: transparent; background: color-mix(in srgb, var(--ui-icon-tile-color) 10%, var(--ui-color-surface)); }
    :host([data-appearance="plain"]) { border-color: transparent; background: transparent; }
  `,
})
export class UiIconTile {
  readonly icon = input.required<IconSvgObject>();
  /** 30, 38 (default) or 44px. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly tone = input<UiIconTileTone>('primary');
  readonly appearance = input<'outline' | 'soft' | 'plain'>('outline');
  protected readonly glyph = { sm: 18, md: 19, lg: 22 } as const;
}
