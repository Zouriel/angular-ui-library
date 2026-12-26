import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, computed, inject, input, linkedSignal, output } from '@angular/core';
import { UiBadge, type UiBadgeTone } from '@zouriel/ui/badge';
import type { UiRepositionPosition } from '@zouriel/ui/reposition';
import { UiSkeleton } from '@zouriel/ui/skeleton';
import { UI_PHOTO_LIST } from './photo-list';

/**
 * `ui-photo-card` — a link laid over a photo: the picture under a scrim, a title and a line in
 * white at the bottom, an optional kicker at the top. The whole card is one link. Sizes set its
 * height and, inside `ui-photo-grid variant="bento"`, its span (`sm` 2, `md` 3, `xl` all 6 of 6
 * columns). The picture is decorative unless `alt` is given, loads lazily, and zooms a little on
 * hover unless motion is reduced. It is a list item only inside `ui-photo-grid` (see `UI_PHOTO_LIST`).
 * `layout="stacked"` (0.127.0) puts the picture on top of a bordered card and the text under it, in the
 * page's colours, with an optional `linkLabel` line at the bottom (a district card: photo, name, a line,
 * "Hithadhoo Town Office"); the bottoms line up across a row.
 * `size="tall"` (0.129.1) is a portrait card (a destination in a row of three): 4:5, at least 360px high, with a
 * larger title from 48rem; on a phone's swipe row it keeps the same shape.
 * `size="wide"` (0.140.0) is one big card across the page (a photographer's finished gallery above the guests'
 * photos): 3:2, and 21:9 (at most 400px high) from 40rem of its OWN width. It grows with its text, its scrim starts
 * above the words so they read on any photo, and without a picture (or when it fails) it is a low band in the
 * primary colour. It fills the width it is given: in a flex row, size it.
 * Without `href` the card is a button: listen to `(activate)`. With `href`, `(activate)` gets the click first, so a
 * router can take it (`$event.preventDefault()`) while Ctrl/Cmd click still opens a tab.
 *
 *   <ui-photo-card size="wide" [src]="cover" title="Our wedding" description="by Studio Reef · 312 photos"
 *     badge="Not shown to guests" (activate)="open()" />
 *
 *   <ui-photo-grid variant="row">
 *     <ui-photo-card href="/services" src="/img/street.jpg" title="Council services" description="Permits, payments, certificates" />
 *   </ui-photo-grid>
 */
@Component({
  selector: 'ui-photo-card',
  imports: [NgTemplateOutlet, UiBadge, UiSkeleton],
  host: { '[attr.data-size]': 'size()', '[attr.data-layout]': 'layout()', '[attr.role]': 'listItem ? "listitem" : null' },
  template: `
    @if (pending()) {
      <div class="card pending" role="status" [attr.aria-label]="pendingLabel()"><ui-skeleton width="100%" height="100%" /></div>
    } @else if (href()) {
      <a class="card" [class.bare]="bare()" [attr.href]="href()" [attr.target]="target()" [attr.aria-label]="label() || null" (click)="activate.emit($event)">
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <button type="button" class="card" [class.bare]="bare()" [attr.aria-label]="label() || null" (click)="activate.emit($event)">
        <ng-container [ngTemplateOutlet]="body" />
      </button>
    }
    <ng-template #body>
      @if (src() && !failed()) { <img class="photo" [src]="src()" [alt]="alt()" [style.object-position]="place()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" (error)="failed.set(true)" /> }
      @if (layout() === 'overlay' && size() !== 'wide') { <span class="shade" aria-hidden="true"></span> }
      <span class="copy">
        @if (kicker()) { <span class="kicker">{{ kicker() }}</span> }
        <span class="bottom">
          <span class="title">{{ title() }}</span>
          @if (description() || badge()) {
            <span class="line">
              @if (description()) { <span class="desc">{{ description() }}</span> }
              @if (badge()) { <ui-badge [tone]="badgeTone()">{{ badge() }}</ui-badge> }
            </span>
          }
          <ng-content />
        </span>
        @if (layout() === 'stacked' && linkLabel()) { <span class="more">{{ linkLabel() }}</span> }
      </span>
    </ng-template>
  `,
  styles: `
    :host { display: block; min-width: 0; --ui-photo-card-height: 180px; }
    :host([data-size="sm"]) { --ui-photo-card-height: 160px; }
    :host([data-size="lg"]) { --ui-photo-card-height: 240px; }
    :host([data-size="xl"]) { --ui-photo-card-height: 210px; }
    :host([data-size="tall"]) { --ui-photo-card-height: 360px; }
    :host([data-size="tall"]) .card { aspect-ratio: 4 / 5; height: auto; width: 100%; }
    @media (min-width: 48rem) {
      :host([data-size="md"]) { --ui-photo-card-height: 240px; }
      :host([data-size="sm"]) { --ui-photo-card-height: 260px; }
      :host([data-size="lg"]) { --ui-photo-card-height: 300px; }
      :host([data-size="xl"]) { --ui-photo-card-height: 340px; }
    }
    .card {
      position: relative; isolation: isolate; overflow: hidden; display: flex; box-sizing: border-box;
      height: 100%; min-height: var(--ui-photo-card-height); border-radius: var(--ui-radius-lg);
      background: var(--ui-gradient-hero); color: var(--ui-media-on-scrim); text-decoration: none; font-family: var(--ui-font-default);
    }
    button.card { width: 100%; padding: 0; border: 0; font-size: inherit; text-align: start; cursor: pointer; }
    .card.pending { background: none; }
    .card.pending ui-skeleton { position: absolute; inset: 0; border-radius: inherit; }
    .line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-1) var(--ui-space-3); }
    .card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .photo { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-bottom); }
    /* A kicker sits at the top, where the bottom scrim is clear: a band of 65% scrim behind it, so white reads on a
       white sky or wall (it was 1.3:1 on bright photos; 65% keeps it above 4.5:1 on pure white). */
    .card:has(.kicker) .shade {
      background: linear-gradient(to bottom, color-mix(in srgb, var(--ui-media-scrim) 65%, transparent) 0, color-mix(in srgb, var(--ui-media-scrim) 65%, transparent) var(--ui-space-8), transparent var(--ui-space-20)), var(--ui-scrim-bottom);
    }
    .copy { display: flex; flex-direction: column; justify-content: space-between; gap: var(--ui-space-2); width: 100%; padding: var(--ui-space-4) var(--ui-space-5); }
    .kicker { font-size: var(--ui-font-size-sm); font-weight: 600; color: color-mix(in srgb, var(--ui-media-on-scrim) 88%, transparent); }
    .bottom { display: flex; flex-direction: column; gap: 2px; margin-top: auto; }
    .title { font-family: var(--ui-font-display); font-size: var(--ui-font-size-subtitle); font-weight: 500; line-height: 1.15; letter-spacing: var(--ui-tracking-tight); max-width: 16em; }
    .desc { font-size: var(--ui-font-size-sm); line-height: 1.45; color: color-mix(in srgb, var(--ui-media-on-scrim) 86%, transparent); max-width: 34em; }
    .card:hover .title { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
    @media (min-width: 48rem) {
      .copy { padding: var(--ui-space-5) var(--ui-space-6); }
      :host([data-size="xl"]) .title, :host([data-size="lg"]) .title { font-size: var(--ui-font-size-h2); }
      :host([data-size="tall"]) .title { font-size: var(--ui-font-size-h3); }
    }
    /* Wide (0.140.0): shaped by the card's own width, and as tall as its words when they need more. A grid, not the
       base flex: a row flex box keeps its aspect-ratio height and cuts the words off (measured in Chromium). */
    :host([data-size="wide"][data-layout="overlay"]) { container-type: inline-size; width: 100%; }
    :host([data-size="wide"][data-layout="overlay"]) .card { display: grid; height: auto; min-height: auto; aspect-ratio: 3 / 2; overflow: clip; }
    :host([data-size="wide"][data-layout="overlay"]) .copy { padding: 0; gap: 0; }
    :host([data-size="wide"][data-layout="overlay"]) .kicker {
      padding: var(--ui-space-4) var(--ui-space-4) var(--ui-space-8); color: inherit;
      background: linear-gradient(to top, transparent 0, color-mix(in srgb, var(--ui-media-scrim) 60%, transparent) var(--ui-space-8));
    }
    /* The scrim belongs to the words: 60% before the first line, so white reads on a white photo however long they run. */
    :host([data-size="wide"][data-layout="overlay"]) .bottom {
      gap: var(--ui-space-1); padding: var(--ui-space-8) var(--ui-space-4) var(--ui-space-4);
      background: linear-gradient(to bottom, transparent 0, color-mix(in srgb, var(--ui-media-scrim) 60%, transparent) var(--ui-space-8), color-mix(in srgb, var(--ui-media-scrim) 88%, transparent) 100%);
    }
    :host([data-size="wide"][data-layout="overlay"]) .title {
      font-size: var(--ui-font-size-h3); max-width: none; overflow-wrap: anywhere;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; padding-bottom: 0.1em;
    }
    :host([data-size="wide"][data-layout="overlay"]) .desc { color: inherit; max-width: none; overflow-wrap: anywhere; }
    :host([data-size="wide"][data-layout="overlay"]) .card.bare {
      aspect-ratio: auto; height: 100%; min-height: 128px; background: var(--ui-color-primary); color: var(--ui-color-primary-contrast);
    }
    :host([data-size="wide"][data-layout="overlay"]) .card.bare :is(.bottom, .kicker) { background: none; }
    @container (min-width: 40rem) {
      :host([data-size="wide"][data-layout="overlay"]) .card:not(.bare) { aspect-ratio: 21 / 9; max-height: 400px; }
      :host([data-size="wide"][data-layout="overlay"]) .bottom { padding-inline: var(--ui-space-6); padding-bottom: var(--ui-space-5); }
      :host([data-size="wide"][data-layout="overlay"]) .kicker { padding-inline: var(--ui-space-6); padding-top: var(--ui-space-5); }
      :host([data-size="wide"][data-layout="overlay"]) .title { font-size: var(--ui-font-size-h2); }
    }
    /* Stacked: the photo on top of a bordered card, the text under it in the page's colours. */
    :host([data-layout="stacked"]) .card {
      flex-direction: column; min-height: 0; background: var(--ui-color-surface); color: var(--ui-color-text);
      border: 1px solid var(--ui-color-border);
    }
    :host([data-layout="stacked"]) .photo {
      position: static; z-index: auto; height: auto; aspect-ratio: 16 / 10; flex: none; background: var(--ui-color-surface-subtle);
    }
    :host([data-layout="stacked"]) .copy { flex: 1; box-sizing: border-box; justify-content: flex-start; padding: var(--ui-space-4); }
    :host([data-layout="stacked"]) .bottom { margin-top: 0; gap: var(--ui-space-1); }
    :host([data-layout="stacked"]) .kicker { color: var(--ui-color-text-muted); }
    :host([data-layout="stacked"]) .title { font-size: var(--ui-font-size-lg); max-width: none; }
    :host([data-layout="stacked"]) .desc { color: var(--ui-color-text-muted); }
    :host([data-layout="stacked"]) .more {
      margin-top: auto; padding-top: var(--ui-space-3); font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-color-primary);
    }
    :host([data-layout="stacked"]) .card:hover .title { text-decoration: none; }
    :host([data-layout="stacked"]) .card:hover .more { text-decoration: underline; text-underline-offset: 3px; }
    @media (min-width: 48rem) {
      :host([data-layout="stacked"]) .copy { padding: var(--ui-space-4) var(--ui-space-5) var(--ui-space-5); }
      :host([data-layout="stacked"]) .title { font-size: var(--ui-font-size-lg); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .photo { transition: transform 0.6s var(--ui-ease-standard); }
      .card:hover .photo { transform: scale(1.03); }
      :host([data-size="wide"]) .card { transition: transform var(--ui-motion-fast) var(--ui-ease-standard); }
      :host([data-size="wide"]) .card:active:not(.pending) { transform: scale(0.99); }
    }
  `,
})
export class UiPhotoCard {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  protected readonly listItem = inject(UI_PHOTO_LIST, { optional: true }) ?? false;
  /** Where the card goes. Without it the card is a button and `(activate)` says what it does. */
  readonly href = input<string | null | undefined>(null);
  readonly title = input.required<string>();
  readonly description = input<string | null | undefined>(null);
  readonly kicker = input<string | null | undefined>(null);
  readonly src = input<string | null | undefined>(null);
  /** Alternative text; empty (default) marks the picture decorative (the title names the link). */
  readonly alt = input('');
  readonly focal = input('50% 50%');
  /** The focal point as `ui-reposition` saves it (percent); wins over `focal`. */
  readonly position = input<UiRepositionPosition | null | undefined>(null);
  /** A short state beside the description, e.g. "Not shown to guests". */
  readonly badge = input<string | null | undefined>(null);
  readonly badgeTone = input<UiBadgeTone>('neutral');
  /** The accessible name, when the card's own words are not enough. It replaces them, so include them. */
  readonly label = input<string | null | undefined>(null);
  /** Nothing to show yet: a shimmer in the card's shape, read out as `pendingLabel`, with no link or button. */
  readonly pending = input(false);
  readonly pendingLabel = input('Loading');
  /** The click on the card, link or button. */
  readonly activate = output<MouseEvent>();
  /** The picture failed to load; resets when `src` changes. */
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly bare = computed(() => this.size() === 'wide' && this.layout() === 'overlay' && (!this.src() || this.failed()));
  protected readonly place = computed(() => {
    const p = this.position();
    return p ? `${p.x}% ${p.y}%` : this.focal();
  });
  /** Height, and the span in a bento grid. */
  readonly size = input<'sm' | 'md' | 'lg' | 'xl' | 'tall' | 'wide'>('md');
  readonly target = input<string | null>(null);
  /** `overlay` (default): text on the photo under a scrim. `stacked`: photo on top, text under it (0.127.0). */
  readonly layout = input<'overlay' | 'stacked'>('overlay');
  /** Stacked only: the words of the link line at the bottom (the card stays one link). */
  readonly linkLabel = input<string | null | undefined>(null);
}

const ITEM_WIDTH = /^(\d+|\d*\.\d+)(%|px|rem|em|ch|vw|vi)$/;

/**
 * `ui-photo-grid` — lays out `ui-photo-card`s (or any cards).
 * - `row`: a sideways swipe row on phones (each card `itemWidth` wide, 72% by default, snapping), three
 *   columns from 48rem.
 * - `bento`: two columns on phones (`xl`, `md` and the last `sm` full width), six from 48rem where
 *   `sm` spans 2, `md` 3 and `xl` all 6.
 * - `columns`: `columns` equal columns from 48rem (2, 3 or 4), a swipe row on phones.
 * - `mosaic`: four children: a tall feature, two tiles beside it and a wide fourth one under them
 *   (e.g. a map preview); from 900px three columns (1.35fr 1fr 1fr) on two fixed rows, the children
 *   filling their cells. On phones two columns, the first and the fourth full width.
 *
 * On phones the swipe row runs to the page's edges: it reaches out by `--ui-page-gutter` and starts and ends its
 * cards that far in. A page with another side padding sets that variable to it. A card reached with the keyboard
 * comes fully into view (0.143.0).
 * It is a list: `label` names it. `ui-photo-card` and `ui-project-card` are its items; give any other child
 * `role="listitem"`.
 *
 *   <ui-photo-grid variant="columns" [columns]="3" itemWidth="44%" label="Beach weddings"> … portrait cards … </ui-photo-grid>
 */
@Component({
  selector: 'ui-photo-grid',
  providers: [{ provide: UI_PHOTO_LIST, useValue: true }],
  host: { role: 'list', '[attr.data-variant]': 'variant()', '[attr.aria-label]': 'label() || null', '[style.--ui-photo-grid-columns]': 'columns()', '[style.--ui-photo-grid-item]': 'item()', '(focusin)': 'reveal($event)' },
  template: `<ng-content />`,
  styles: `
    :host { display: grid; gap: var(--ui-space-3); }
    :host([data-variant="row"]), :host([data-variant="columns"]) {
      grid-auto-flow: column; grid-auto-columns: min(var(--ui-photo-grid-item), 100%); overflow-x: auto; scroll-snap-type: x mandatory;
      /* A scroller clips up and down too: the padding is room for the focus ring, and the margins take it back. */
      margin-block: calc(-1 * var(--ui-space-2)) calc(var(--ui-space-1) - var(--ui-space-2));
      margin-inline: calc(-1 * var(--ui-page-gutter)); padding: var(--ui-space-2) var(--ui-page-gutter);
      scroll-padding-inline: var(--ui-page-gutter); scrollbar-width: none;
    }
    :host([data-variant="row"])::-webkit-scrollbar, :host([data-variant="columns"])::-webkit-scrollbar { display: none; }
    :host([data-variant="row"]) ::ng-deep > *, :host([data-variant="columns"]) ::ng-deep > * { scroll-snap-align: start; }
    :host([data-variant="bento"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([data-variant="bento"]) ::ng-deep > [data-size="xl"], :host([data-variant="bento"]) ::ng-deep > [data-size="md"],
    :host([data-variant="bento"]) ::ng-deep > [data-size="lg"], :host([data-variant="bento"]) ::ng-deep > [data-size="sm"]:last-child { grid-column: 1 / -1; }
    :host([data-variant="mosaic"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([data-variant="mosaic"]) ::ng-deep > :first-child, :host([data-variant="mosaic"]) ::ng-deep > :nth-child(4) { grid-column: 1 / -1; }
    @media (min-width: 900px) {
      :host([data-variant="mosaic"]) { grid-template-columns: 1.35fr 1fr 1fr; grid-template-rows: 280px 300px; gap: var(--ui-space-5); }
      :host([data-variant="mosaic"]) ::ng-deep > :first-child { grid-column: 1; grid-row: 1 / span 2; }
      :host([data-variant="mosaic"]) ::ng-deep > :nth-child(2) { grid-column: 2; grid-row: 1; }
      :host([data-variant="mosaic"]) ::ng-deep > :nth-child(3) { grid-column: 3; grid-row: 1; }
      :host([data-variant="mosaic"]) ::ng-deep > :nth-child(4) { grid-column: 2 / span 2; grid-row: 2; }
      :host([data-variant="mosaic"]) ::ng-deep > ui-photo-card { --ui-photo-card-height: 0px; }
    }
    @media (min-width: 48rem) {
      :host([data-variant="row"]), :host([data-variant="columns"]) {
        grid-auto-flow: row; grid-auto-columns: auto; overflow: visible; margin: 0; padding: 0; gap: var(--ui-space-5);
      }
      :host([data-variant="row"]) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      :host([data-variant="columns"]) { grid-template-columns: repeat(var(--ui-photo-grid-columns), minmax(0, 1fr)); }
      :host([data-variant="bento"]) { grid-template-columns: repeat(6, minmax(0, 1fr)); }
      :host([data-variant="bento"]) ::ng-deep > [data-size="sm"], :host([data-variant="bento"]) ::ng-deep > [data-size="sm"]:last-child { grid-column: span 2; }
      :host([data-variant="bento"]) ::ng-deep > [data-size="md"] { grid-column: span 3; }
      :host([data-variant="bento"]) ::ng-deep > [data-size="lg"] { grid-column: span 4; }
      :host([data-variant="bento"]) ::ng-deep > [data-size="xl"] { grid-column: 1 / -1; }
    }
  `,
})
export class UiPhotoGrid {
  readonly variant = input<'row' | 'bento' | 'columns' | 'mosaic'>('row');
  /** `columns` variant: how many from 48rem. */
  readonly columns = input<2 | 3 | 4>(4);
  /** The list's name for a screen reader, e.g. the words of the heading above it. */
  readonly label = input<string>();
  /**
   * `row` and `columns` on phones: how wide each card is, as a percentage of the page's content ("44%") or a length
   * ("160px", "10rem"), never wider than the content. Anything else is the default, 72% (0.143.0).
   */
  readonly itemWidth = input<string | null | undefined>('72%');
  protected readonly item = computed(() => {
    const width = String(this.itemWidth() ?? '').trim();
    return ITEM_WIDTH.test(width) && parseFloat(width) > 0 ? width : '72%';
  });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /**
   * The browser scrolls a focused card just into view, then the row snaps to the nearest card, which can push it
   * back out. So a card reached with the keyboard that is not fully in view goes to the row's start.
   */
  protected reveal(event: FocusEvent): void {
    const row = this.el;
    let card = event.target as HTMLElement | null;
    if (!card || row.scrollWidth <= row.clientWidth + 1 || !card.matches(':focus-visible')) return;
    while (card && card.parentElement !== row) card = card.parentElement;
    if (!card) return;
    const edge = parseFloat(getComputedStyle(row).paddingInlineStart) || 0;
    const a = card.getBoundingClientRect();
    const b = row.getBoundingClientRect();
    if (a.left >= b.left + edge - 1 && a.right <= b.right - edge + 1) return;
    card.scrollIntoView({ block: 'nearest', inline: 'start' });
  }
}
