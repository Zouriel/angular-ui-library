import { Component, inject, input } from '@angular/core';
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
 *
 *   <ui-photo-grid variant="row">
 *     <ui-photo-card href="/services" src="/img/street.jpg" title="Council services" description="Permits, payments, certificates" />
 *   </ui-photo-grid>
 */
@Component({
  selector: 'ui-photo-card',
  host: { '[attr.data-size]': 'size()', '[attr.data-layout]': 'layout()', '[attr.role]': 'listItem ? "listitem" : null' },
  template: `
    <a class="card" [attr.href]="href()" [attr.target]="target()">
      @if (src()) { <img class="photo" [src]="src()" [alt]="alt()" [style.object-position]="focal()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
      @if (layout() === 'overlay') { <span class="shade" aria-hidden="true"></span> }
      <span class="copy">
        @if (kicker()) { <span class="kicker">{{ kicker() }}</span> }
        <span class="bottom">
          <span class="title">{{ title() }}</span>
          @if (description()) { <span class="desc">{{ description() }}</span> }
          <ng-content />
        </span>
        @if (layout() === 'stacked' && linkLabel()) { <span class="more">{{ linkLabel() }}</span> }
      </span>
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; --ui-photo-card-height: 180px; }
    :host([data-size="sm"]) { --ui-photo-card-height: 160px; }
    :host([data-size="lg"]) { --ui-photo-card-height: 240px; }
    :host([data-size="xl"]) { --ui-photo-card-height: 210px; }
    :host([data-size="tall"]) { --ui-photo-card-height: 360px; }
    :host([data-size="tall"]) .card { aspect-ratio: 4 / 5; height: auto; }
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
    .card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .photo { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-bottom); }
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
  readonly href = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input<string | null | undefined>(null);
  readonly kicker = input<string | null | undefined>(null);
  readonly src = input<string | null | undefined>(null);
  /** Alternative text; empty (default) marks the picture decorative (the title names the link). */
  readonly alt = input('');
  readonly focal = input('50% 50%');
  /** Height, and the span in a bento grid. */
  readonly size = input<'sm' | 'md' | 'lg' | 'xl' | 'tall'>('md');
  readonly target = input<string | null>(null);
  /** `overlay` (default): text on the photo under a scrim. `stacked`: photo on top, text under it (0.127.0). */
  readonly layout = input<'overlay' | 'stacked'>('overlay');
  /** Stacked only: the words of the link line at the bottom (the card stays one link). */
  readonly linkLabel = input<string | null | undefined>(null);
}

/**
 * `ui-photo-grid` — lays out `ui-photo-card`s (or any cards).
 * - `row`: a sideways swipe row on phones (each card 72% wide, snapping), three columns from 48rem.
 * - `bento`: two columns on phones (`xl`, `md` and the last `sm` full width), six from 48rem where
 *   `sm` spans 2, `md` 3 and `xl` all 6.
 * - `columns`: `columns` equal columns from 48rem (2, 3 or 4), a swipe row on phones.
 * - `mosaic`: four children: a tall feature, two tiles beside it and a wide fourth one under them
 *   (e.g. a map preview); from 900px three columns (1.35fr 1fr 1fr) on two fixed rows, the children
 *   filling their cells. On phones two columns, the first and the fourth full width.
 */
@Component({
  selector: 'ui-photo-grid',
  providers: [{ provide: UI_PHOTO_LIST, useValue: true }],
  host: { role: 'list', '[attr.data-variant]': 'variant()', '[attr.aria-label]': 'label() || null', '[style.--ui-photo-grid-columns]': 'columns()' },
  template: `<ng-content />`,
  styles: `
    :host { display: grid; gap: var(--ui-space-3); }
    :host([data-variant="row"]), :host([data-variant="columns"]) {
      grid-auto-flow: column; grid-auto-columns: 72%; overflow-x: auto; scroll-snap-type: x mandatory;
      margin-inline: calc(-1 * var(--ui-page-gutter)); padding: 0 var(--ui-page-gutter) var(--ui-space-1);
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
  readonly label = input<string>();
}
