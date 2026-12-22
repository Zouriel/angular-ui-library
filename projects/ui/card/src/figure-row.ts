import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { type IconSvgObject } from '@hugeicons/angular';
import { UiIconTile, type UiIconTileTone } from './icon-tile';

/**
 * `ui-figure` — one figure in a `ui-figure-row`: a plain icon, the number (kept left-to-right in
 * Dhivehi, so "1,200" or "12%" never flips) and its label.
 *
 * `countUp` (0.130.0) counts the number up from zero the first time the figure scrolls into view, keeping what is
 * around it ("US$29.7m", "190 ha", "2nd") and its decimals and thousands commas. Screen readers get only the final
 * value; with reduced motion, no `IntersectionObserver` or no number in the value, the value simply shows.
 */
@Component({
  selector: 'ui-figure',
  imports: [UiIconTile],
  host: { role: 'listitem', '[attr.data-value-tone]': "valueTone() === 'default' ? null : valueTone()" },
  template: `
    @if (icon()) { <ui-icon-tile [icon]="icon()!" [tone]="tone()" size="sm" appearance="plain" /> }
    @if (countUp()) {
      <b class="value"><bdi dir="ltr" aria-hidden="true">{{ shown() ?? value() }}</bdi><span class="sr-only">{{ value() }}</span></b>
    } @else {
      <b class="value"><bdi dir="ltr">{{ value() }}</bdi></b>
    }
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
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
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
  /** Count the number up from zero when the figure first scrolls into view. */
  readonly countUp = input(false);
  /** How long the count takes, in milliseconds. */
  readonly countDuration = input(1200);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The text shown while counting; null shows the value itself. */
  protected readonly shown = signal<string | null>(null);
  private readonly parts = computed(() => figureParts(this.value()));
  private counted = false;
  private observer?: IntersectionObserver;
  private frame = 0;

  constructor() {
    afterNextRender(() => {
      const parts = this.parts();
      if (!this.countUp() || !parts || typeof IntersectionObserver === 'undefined'
        || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      this.shown.set(parts.at(0));
      this.observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.observer?.disconnect();
        this.run();
      }, { threshold: 0.4 });
      this.observer.observe(this.host.nativeElement);
    });
    // A value that changes after the count has run (fresh data) shows at once, without counting again.
    effect(() => { this.value(); if (this.counted) this.shown.set(null); });
    // Only a figure that is counting has a frame to cancel; a page (or test setup) without animation frames has none.
    inject(DestroyRef).onDestroy(() => { this.observer?.disconnect(); if (this.frame) globalThis.cancelAnimationFrame?.(this.frame); });
  }

  private run(): void {
    const parts = this.parts();
    if (!parts || typeof globalThis.requestAnimationFrame !== 'function') { this.shown.set(null); return; }
    // Time is taken from the frames themselves, so the first frame is the start.
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / Math.max(1, this.countDuration()));
      if (progress >= 1) { this.counted = true; this.shown.set(null); return; }
      this.shown.set(parts.at(1 - Math.pow(1 - progress, 3)));
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}

/** Splits "US$29.7m" into the text around the first number and the number itself, to show it part of the way. */
export function figureParts(value: string | number): { at(fraction: number): string } | null {
  const text = String(value);
  const match = /\d[\d,]*(?:\.\d+)?/.exec(text);
  if (!match) return null;
  const target = Number(match[0].replace(/,/g, ''));
  if (!Number.isFinite(target)) return null;
  const decimals = match[0].split('.')[1]?.length ?? 0;
  const before = text.slice(0, match.index);
  const after = text.slice(match.index + match[0].length);
  const format = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: match[0].includes(','),
  });
  return { at: (fraction) => before + format.format(target * fraction) + after };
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
