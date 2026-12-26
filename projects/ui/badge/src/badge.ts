import { Component, input } from '@angular/core';
import type { UiBadgeTier, UiStatus } from '@zouriel/ui';

/** Badge tone: any status tone or `'media'` for a translucent dark scrim pill over photos/video. */
export type UiBadgeTone = UiStatus | 'media';
export type UiBadgeAppearance = 'solid' | 'soft';

/** `ui-badge` — small status/count label. */
@Component({
  selector: 'ui-badge',
  template: `<span class="ui-badge" [attr.data-tone]="tier() ?? tone()" [attr.data-appearance]="tier() || tone() === 'media' ? null : appearance()" [class.dot]="dot()"><ng-content /></span>`,
  styles: `
    :host { display: inline-flex; }
    .ui-badge {
      display: inline-flex; align-items: center; gap: var(--ui-space-1);
      box-sizing: border-box; height: calc(var(--ui-badge-height, 20px) * var(--ui-density-scale)); padding: 0 var(--ui-badge-pad-inline, var(--ui-space-2));
      border-radius: var(--ui-radius-pill);
      /* A theme sets the size (--ui-badge-font-size, -height, -pad-inline): atoll's status pills are Figtree 13 on 24. */
      font-size: var(--ui-badge-font-size, 11px); font-weight: 600; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums;
      font-family: var(--ui-font-default);
      background: var(--ui-color-surface-raised); color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border);
    }
    /* Thaana (0.46.1): its marks below the line hang lower than Latin descenders and spilled out of the
       16px line and the fixed height. In a Dhivehi or right-to-left context the pill takes the font's own
       line height (the Thaana fallback's metrics count once it draws) and 1px more below, growing only as
       far as the text needs; Latin keeps 20px (compact: 20px, from 18px). Set lang="dv" on a Thaana badge in
       an English page to get the same. */
    .ui-badge:is(:lang(dv), :dir(rtl)) {
      height: auto; min-height: calc(var(--ui-badge-height, 20px) * var(--ui-density-scale));
      line-height: normal; padding-block: 0 1px;
    }
    .ui-badge.dot { width: 8px; height: 8px; min-height: 0; padding: 0; }
    .ui-badge { --ui-color-icon: currentColor; }
    /* Solid neutral is filled like the other solid tones: it was the outlined surface pill, so a
       neutral status beside filled ones looked like a different kind of element. */
    .ui-badge[data-appearance="solid"][data-tone="neutral"] { background: var(--ui-color-neutral-subtle); color: var(--ui-color-text); border-color: transparent; }
    .ui-badge[data-tone="primary"] { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); border-color: transparent; }
    .ui-badge[data-tone="success"] { background: var(--ui-color-success); color: var(--ui-color-success-contrast); border-color: transparent; }
    .ui-badge[data-tone="warning"] { background: var(--ui-color-warning); color: var(--ui-color-warning-contrast); border-color: transparent; }
    .ui-badge[data-tone="danger"] { background: var(--ui-color-danger); color: var(--ui-color-danger-contrast); border-color: transparent; }
    .ui-badge[data-appearance="soft"][data-tone="neutral"] { background: var(--ui-color-neutral-subtle); color: color-mix(in srgb, var(--ui-color-text-muted) 75%, var(--ui-color-text)); border-color: transparent; }
    .ui-badge[data-appearance="soft"][data-tone="primary"] { background: var(--ui-color-info-subtle); color: color-mix(in srgb, var(--ui-color-primary) 75%, var(--ui-color-text)); border-color: transparent; }
    .ui-badge[data-appearance="soft"][data-tone="success"] { background: var(--ui-color-success-subtle); color: color-mix(in srgb, var(--ui-color-success) 75%, var(--ui-color-text)); border-color: transparent; }
    .ui-badge[data-appearance="soft"][data-tone="warning"] { background: var(--ui-color-warning-subtle); color: color-mix(in srgb, var(--ui-color-warning) 75%, var(--ui-color-text)); border-color: transparent; }
    .ui-badge[data-appearance="soft"][data-tone="danger"] { background: var(--ui-color-danger-subtle); color: color-mix(in srgb, var(--ui-color-danger) 75%, var(--ui-color-text)); border-color: transparent; }
    .ui-badge[data-tone="media"] {
      background: color-mix(in srgb, var(--ui-media-scrim) 62%, transparent);
      color: var(--ui-media-on-scrim);
      border-color: transparent;
      -webkit-backdrop-filter: blur(6px);
      backdrop-filter: blur(6px);
    }
    .ui-badge[data-tone="gold"] { background: var(--ui-gradient-tier-gold); color: var(--ui-tier-gold-contrast); border-color: var(--ui-tier-gold-border); }
    .ui-badge[data-tone="platinum"] { background: var(--ui-gradient-tier-platinum); color: var(--ui-tier-platinum-contrast); border-color: var(--ui-tier-platinum-border); }
    .ui-badge[data-tone="premium"] { background: var(--ui-gradient-tier-premium); color: var(--ui-tier-premium-contrast); border-color: var(--ui-tier-premium-border); }
  `,
})
export class UiBadge {
  tone = input<UiBadgeTone>('neutral');
  appearance = input<UiBadgeAppearance>('solid');
  /** A plan tier's metal: gold, platinum or premium (violet), the same in every theme. Wins over `tone`. */
  tier = input<UiBadgeTier | null>(null);
  /** Render as a bare status dot (no content). */
  dot = input(false);
}
