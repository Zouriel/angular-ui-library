import { Component, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import type { IconSvgObject } from '@hugeicons/angular';
import type { UiStatus } from '@zouriel/ui';

export interface UiTimelineItem {
  title: string;
  description?: string;
  meta?: string;
  /** A short line above the title, such as a year in a history ("1941"): primary colour, kept left-to-right. */
  eyebrow?: string;
  tone?: UiStatus;
  /**
   * Replaces the dot with a tone-coloured marker holding this icon: a HugeIcons icon (drawn in
   * currentColor), or a short string such as a letter or a step number.
   */
  icon?: string | IconSvgObject;
  /**
   * Where the item stands in a flow (a booking's steps). `done` and unset look as they always have;
   * `current` is marked `aria-current="step"` and gets a halo; `upcoming` is muted with a hollow dot.
   */
  state?: UiTimelineState;
}

/** A timeline item's place in a flow. */
export type UiTimelineState = 'done' | 'current' | 'upcoming';

/**
 * `ui-timeline` — vertical sequence of events with connector line. `size="lg"` (0.141.1) is for a short numbered
 * process on a page ("How it works", "What happens next"): 36px markers, headline-font titles and body-size text.
 */
@Component({
  selector: 'ui-timeline',
  imports: [HugeiconsIconComponent],
  host: { '[attr.data-size]': "size() === 'lg' ? 'lg' : null" },
  template: `
    <ol class="ui-timeline">
      @for (item of items(); track $index) {
        <li class="event" [attr.data-state]="item.state || null" [attr.aria-current]="item.state === 'current' ? 'step' : null">
          <span class="mark" aria-hidden="true">
            @if (item.icon) {
              <span class="badge" [attr.data-tone]="item.tone || 'primary'">
                @if (isSvg(item.icon)) { <hugeicons-icon [icon]="item.icon" [size]="size() === 'lg' ? 18 : 12" [strokeWidth]="2" /> } @else { {{ item.icon }} }
              </span>
            } @else {
              <span class="dot" [attr.data-tone]="item.tone || 'primary'"></span>
            }
          </span>
          <div class="body">
            @if (item.eyebrow) { <span class="eyebrow"><bdi dir="ltr">{{ item.eyebrow }}</bdi></span> }
            <div class="row">
              <span class="title">{{ item.title }}</span>
              @if (item.meta) { <span class="meta">{{ item.meta }}</span> }
            </div>
            @if (item.description) { <div class="desc">{{ item.description }}</div> }
          </div>
        </li>
      }
    </ol>
  `,
  styles: `
    :host { display: block; }
    .ui-timeline { margin: 0; padding: 0; list-style: none; font-family: var(--ui-font-default); line-height: 1.35; }
    .event { position: relative; display: flex; gap: var(--ui-space-3); padding-bottom: var(--ui-space-4); }
    .event:last-child { padding-bottom: 0; }
    /* The connector runs down the centre of the marker column, which is as wide as the widest marker in the list. */
    .event::before { content: ''; position: absolute; inset-inline-start: calc(var(--ui-tl-mark) / 2); top: var(--ui-space-4); bottom: 0; width: 1px; background: var(--ui-color-border); }
    .event:last-child::before { display: none; }
    .ui-timeline { --ui-tl-mark: 11px; }
    .ui-timeline:has(.badge) { --ui-tl-mark: 20px; }
    .mark { flex: none; width: var(--ui-tl-mark); display: flex; justify-content: center; z-index: 1; }
    .dot { width: 11px; height: 11px; border-radius: 50%; flex: none; margin-top: 4px; background: var(--ui-color-primary); box-shadow: 0 0 0 2px var(--ui-timeline-ring, var(--ui-color-surface)); }
    .badge { box-sizing: border-box; width: 20px; height: 20px; border-radius: 50%; flex: none; display: inline-flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 600; line-height: 1;
      background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor; box-shadow: 0 0 0 2px var(--ui-timeline-ring, var(--ui-color-surface)); }
    .dot[data-tone="success"], .badge[data-tone="success"] { background: var(--ui-color-success); }
    .dot[data-tone="warning"], .badge[data-tone="warning"] { background: var(--ui-color-warning); }
    .dot[data-tone="danger"], .badge[data-tone="danger"] { background: var(--ui-color-danger); }
    .dot[data-tone="neutral"], .badge[data-tone="neutral"] { background: var(--ui-color-secondary); }
    .badge[data-tone="success"] { color: var(--ui-color-success-contrast); --ui-color-icon: currentColor; }
    .badge[data-tone="warning"] { color: var(--ui-color-warning-contrast); --ui-color-icon: currentColor; }
    .badge[data-tone="danger"] { color: var(--ui-color-danger-contrast); --ui-color-icon: currentColor; }
    .badge[data-tone="neutral"] { color: var(--ui-color-secondary-contrast); --ui-color-icon: currentColor; }
    /* Current: a soft halo of its tone around the marker, and a heavier title. */
    .event[data-state="current"] :is(.dot, .badge) {
      box-shadow: 0 0 0 2px var(--ui-timeline-ring, var(--ui-color-surface)), 0 0 0 5px color-mix(in srgb, var(--ui-color-primary) 30%, transparent);
    }
    .event[data-state="current"] .title { font-weight: 600; }
    /* Upcoming: not reached yet, so hollow and muted. */
    .event[data-state="upcoming"] .dot { box-sizing: border-box; background: var(--ui-color-surface); border: 2px solid var(--ui-color-border-strong); }
    .event[data-state="upcoming"] .badge { background: var(--ui-color-surface); color: var(--ui-color-text-muted); border: 1.5px solid var(--ui-color-border-strong); }
    .event[data-state="upcoming"] .title { color: var(--ui-color-text-muted); font-weight: 400; }
    .body { min-width: 0; }
    .row { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--ui-space-2); }
    .title { font-size: var(--ui-font-size-md); color: var(--ui-color-text); font-weight: 500; min-width: 0; overflow-wrap: anywhere; }
    .meta { font-size: 12px; color: var(--ui-color-text-muted); font-variant-numeric: tabular-nums; }
    .desc { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); margin-top: 2px; }
    .eyebrow { display: block; margin-bottom: 2px; font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-color-primary); font-variant-numeric: tabular-nums; }
    /* Large: a few big numbered steps that carry a page section, not a log. */
    :host([data-size="lg"]) .ui-timeline { --ui-tl-mark: 16px; }
    :host([data-size="lg"]) .ui-timeline:has(.badge) { --ui-tl-mark: 36px; }
    :host([data-size="lg"]) .event { gap: var(--ui-space-4); padding-bottom: var(--ui-space-6); }
    :host([data-size="lg"]) .event::before { top: var(--ui-space-10); }
    :host([data-size="lg"]) .dot { width: 16px; height: 16px; margin-top: 4px; }
    :host([data-size="lg"]) .badge { width: 36px; height: 36px; font-size: var(--ui-font-size-md); }
    :host([data-size="lg"]) .title { font-family: var(--ui-font-display); font-size: var(--ui-font-size-lg); color: var(--ui-heading-color, var(--ui-color-text)); }
    :host([data-size="lg"]) .event[data-state="upcoming"] .title { color: var(--ui-color-text-muted); }
    :host([data-size="lg"]) .desc { font-size: var(--ui-font-size-md); color: var(--ui-color-text-secondary); margin-top: var(--ui-space-1); }
    :host([data-size="lg"]) .event:has(.badge) .body { padding-top: var(--ui-space-1); }
  `,
})
export class UiTimeline {
  items = input<UiTimelineItem[]>([]);
  /** `md` (default): a compact log. `lg`: 36px markers, headline-font titles and body-size descriptions. */
  size = input<'md' | 'lg'>('md');

  /** A HugeIcons icon is an array of [tag, attributes] pairs; a text icon is a string. */
  protected isSvg(icon: string | IconSvgObject | undefined): icon is IconSvgObject {
    return Array.isArray(icon);
  }
}
