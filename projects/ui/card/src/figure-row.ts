import { Component, input } from '@angular/core';
import { type IconSvgObject } from '@hugeicons/angular';
import { UiIconTile, type UiIconTileTone } from './icon-tile';

/**
 * `ui-figure` — one figure in a `ui-figure-row`: a plain icon, the number (kept left-to-right in
 * Dhivehi, so "1,200" or "12%" never flips) and its label.
 */
@Component({
  selector: 'ui-figure',
  imports: [UiIconTile],
  host: { role: 'listitem', '[attr.data-value-tone]': "valueTone() === 'default' ? null : valueTone()" },
  template: `
    @if (icon()) { <ui-icon-tile [icon]="icon()!" [tone]="tone()" size="sm" appearance="plain" /> }
    <b class="value"><bdi dir="ltr">{{ value() }}</bdi></b>
    <span class="label">{{ label() }}</span>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: var(--ui-space-1); text-align: center; min-width: 0; }
    .value { font-family: var(--ui-font-display); font-size: var(--ui-font-size-subtitle); font-weight: 500; line-height: 1.2;
      letter-spacing: var(--ui-tracking-tight); color: var(--ui-color-text); }
    .label { max-width: 11em; font-size: var(--ui-font-size-sm); line-height: 1.3; color: var(--ui-color-text-muted); }
    @media (min-width: 900px) { .value { font-size: var(--ui-font-size-title); } }
    :host([data-value-tone="portal"]) .value { color: var(--ui-portal-color); }
    :host([data-value-tone="primary"]) .value { color: var(--ui-color-primary); }
    /* In an inline row (ui-figure-row variant="inline"): from the start edge. */
    :host-context(ui-figure-row[data-variant="inline"]) { align-items: flex-start; text-align: start; }
    :host-context(ui-figure-row[data-variant="inline"]) .label { max-width: none; }
  `,
})
export class UiFigure {
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
  readonly icon = input<IconSvgObject | null>(null);
  readonly tone = input<UiIconTileTone>('primary');
  /**
   * The colour of the number (0.129.0): the text colour (default), the primary colour, or `portal`, the colour of
   * the part of the site it sits in (`--ui-portal-color`, set per `[data-portal]` by a theme).
   */
  readonly valueTone = input<'default' | 'primary' | 'portal'>('default');
}

/**
 * `ui-figure-row` — a strip of key figures between two hairlines: three to a row on phones, six
 * from 900px. `variant="inline"` (0.129.0) sets a few figures side by side from the start edge with no hairlines,
 * e.g. "12 days left · 1,284 responses" on a feature card.
 *
 *   <ui-figure-row label="At a glance">
 *     <ui-figure [icon]="peopleIcon" value="34,000" label="Residents" />
 *   </ui-figure-row>
 */
@Component({
  selector: 'ui-figure-row',
  host: { role: 'list', '[attr.aria-label]': 'label() || null', '[attr.data-variant]': 'variant()' },
  template: `<ng-content />`,
  styles: `
    :host { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--ui-space-5) var(--ui-space-2);
      padding-block: var(--ui-space-5); border-block: 1px solid var(--ui-color-border); }
    @media (min-width: 900px) { :host { grid-template-columns: repeat(6, minmax(0, 1fr)); padding-block: var(--ui-space-7); } }
    :host([data-variant="inline"]) { display: flex; flex-wrap: wrap; gap: var(--ui-space-3) var(--ui-space-8); padding-block: 0; border-block: 0; }
  `,
})
export class UiFigureRow {
  readonly label = input<string>();
  readonly variant = input<'strip' | 'inline'>('strip');
}
