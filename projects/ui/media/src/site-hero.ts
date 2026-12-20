import { Component, input } from '@angular/core';

let heroSeq = 0;

/**
 * `ui-site-hero` — a website's photo hero: the picture under a scrim (`--ui-scrim-hero`), white
 * text held to the page width (`--ui-page-max-width`, `--ui-page-gutter`), with room at the top for
 * an overlay navbar (`--ui-navbar-height`).
 *
 * - `size="home"` (default): tall, the heading at the bottom; `[hero-search]` under the text and a
 *   `[hero-caption]` (photo credit or place) at the inline end from 64rem. `overlap` leaves room at
 *   the bottom (`--ui-site-hero-overlap`) for the next panel to sit over the photo with
 *   `margin-block-start: calc(-1 * var(--ui-site-hero-overlap))`.
 * - `size="section"`: shorter, for a section's landing page, `[hero-breadcrumbs]` above the heading;
 *   centred from 64rem.
 *
 * `copy="narrow"` (0.129.1) holds the heading, lede, search and anything projected to a ~640px column on the start
 * side (a two-line heading over a row of links that wraps), instead of the page width.
 *
 * The picture is decorative unless `alt` is given. It loads eagerly with high priority (it is the
 * largest thing on the page); give `srcset`/`sizes` so phones fetch a small file.
 *
 *   <ui-site-hero src="/img/road.jpg" alt="The causeway at dusk" heading="Services for residents" lede="Pay, apply and report online." [overlap]="true">
 *     <ui-search-input hero-search label="Search services" />
 *     <span hero-caption>The causeway, looking south</span>
 *   </ui-site-hero>
 */
@Component({
  selector: 'ui-site-hero',
  host: {
    '[attr.data-size]': 'size()',
    '[class.overlap]': 'overlap()',
    '[class.no-image]': '!src()',
    '[attr.data-copy]': 'copy()',
  },
  template: `
    <section class="hero" [attr.aria-labelledby]="headingId()">
      @if (src()) {
        <img class="photo" [src]="src()" [attr.srcset]="srcset() || null" [attr.sizes]="srcset() ? sizes() : null"
             [alt]="alt()" [style.object-position]="focal()" fetchpriority="high" decoding="async" />
      }
      <span class="shade" aria-hidden="true"></span>
      <div class="inner">
        <div class="crumbs"><ng-content select="[hero-breadcrumbs]" /></div>
        @if (eyebrow()) { <p class="eyebrow">{{ eyebrow() }}</p> }
        <h1 class="title" [id]="headingId()">{{ heading() }}</h1>
        @if (lede()) { <p class="lede">{{ lede() }}</p> }
        <div class="search"><ng-content select="[hero-search]" /></div>
        <ng-content />
      </div>
      <p class="caption"><ng-content select="[hero-caption]" /></p>
    </section>
  `,
  styles: `
    :host { display: block; --ui-site-hero-overlap: 0px; }
    :host(.overlap) { --ui-site-hero-overlap: 44px; }
    @media (min-width: 48rem) { :host(.overlap) { --ui-site-hero-overlap: 64px; } }

    .hero {
      position: relative; isolation: isolate; overflow: hidden;
      display: flex; flex-direction: column; justify-content: flex-end;
      min-height: 400px; background: var(--ui-gradient-hero);
      font-family: var(--ui-font-default);
      /* Everything inside reads white over the scrim, projected controls included. */
      color: var(--ui-media-on-scrim);
      --ui-site-hero-pad: max(var(--ui-page-gutter), calc((100% - var(--ui-page-max-width)) / 2));
    }
    .photo { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-hero); pointer-events: none; }
    .inner {
      position: relative; display: flex; flex-direction: column; align-items: flex-start;
      padding-inline: var(--ui-site-hero-pad);
      padding-block: calc(var(--ui-navbar-height) + var(--ui-space-8)) calc(var(--ui-space-12) + var(--ui-site-hero-overlap));
    }
    .crumbs:empty, .search:empty, .caption:empty { display: none; }
    .crumbs { margin-block-end: var(--ui-space-3); color: color-mix(in srgb, var(--ui-media-on-scrim) 85%, transparent);
      --ui-color-text: var(--ui-media-on-scrim); --ui-color-text-muted: var(--ui-media-on-scrim); --ui-color-primary: var(--ui-media-on-scrim); }
    .eyebrow { display: none; margin: 0 0 var(--ui-space-2); font-size: var(--ui-nav-font-size); font-weight: 600;
      letter-spacing: var(--ui-nav-letter-spacing); text-transform: uppercase; color: color-mix(in srgb, var(--ui-media-on-scrim) 90%, transparent); }
    .eyebrow:lang(dv) { text-transform: none; letter-spacing: 0; }
    .title {
      margin: 0; max-width: 15em; color: var(--ui-media-on-scrim);
      font-family: var(--ui-font-display); font-weight: var(--ui-font-weight-heading, 400);
      font-size: var(--ui-font-size-h2); line-height: var(--ui-line-height-heading); letter-spacing: var(--ui-tracking-tighter);
      text-wrap: balance;
    }
    .lede { margin: var(--ui-space-3) 0 0; max-width: 46em; font-size: var(--ui-font-size-lg); line-height: var(--ui-line-height-body);
      color: color-mix(in srgb, var(--ui-media-on-scrim) 92%, transparent); }
    .search { width: 100%; max-width: 640px; margin-block-start: var(--ui-space-5); }
    .caption { display: none; position: absolute; inset-inline-end: var(--ui-site-hero-pad); inset-block-end: calc(var(--ui-space-6) + var(--ui-site-hero-overlap));
      margin: 0; font-size: var(--ui-font-size-sm); text-align: end; color: color-mix(in srgb, var(--ui-media-on-scrim) 78%, transparent); }

    @media (min-width: 48rem) {
      :host([data-size="home"]) .hero { min-height: 520px; }
      :host([data-size="home"]) .title { font-size: var(--ui-font-size-display-lg); }
      .eyebrow { display: block; }
    }
    @media (min-width: 64rem) {
      :host([data-size="home"]) .hero { min-height: 620px; }
      :host([data-size="home"]) .inner { padding-block-end: calc(var(--ui-space-20) + var(--ui-site-hero-overlap)); }
      :host([data-size="home"]) .title { font-size: var(--ui-font-size-display-xl); }
      .search { margin-block-start: var(--ui-space-7); }
      .caption { display: block; }
    }

    /* Section hero: shorter; centred on wide screens. */
    :host([data-size="section"]) .hero { min-height: 250px; }
    :host([data-size="section"]) .inner { padding-block-end: calc(var(--ui-space-8) + var(--ui-site-hero-overlap)); }
    @media (min-width: 64rem) {
      :host([data-size="section"]) .hero { min-height: 430px; justify-content: center; text-align: center; }
      :host([data-size="section"]) .inner { align-items: center; padding-block-end: calc(var(--ui-space-12) + var(--ui-site-hero-overlap)); }
      :host([data-size="section"]) .title { font-size: var(--ui-font-size-display-xl); max-width: 18em; }
      :host([data-size="section"]) .lede { font-size: var(--ui-font-size-lead); }
    }

    /* Narrow copy: one column of about 640px at the start side. */
    /* ::ng-deep so projected children (a row of links) are held too, not only the hero's own title and lede. */
    :host([data-copy="narrow"]) .inner ::ng-deep > * { max-width: 640px; }
    :host([data-copy="narrow"]) .lede { max-width: 32em; }

    @media (forced-colors: active) { .shade { background: Canvas; opacity: 0.6; } }
  `,
})
export class UiSiteHero {
  /** Picture URL. Without one the hero shows the theme's hero gradient. */
  readonly src = input<string | null | undefined>(null);
  /** Responsive sources for the picture (`srcset`), with `sizes` (default the full width). */
  readonly srcset = input<string | null>(null);
  readonly sizes = input('100vw');
  /** Alternative text; empty (the default) marks the picture decorative. */
  readonly alt = input('');
  /** Focal point (`object-position`), e.g. `50% 30%`. */
  readonly focal = input('50% 50%');
  /** The page heading (rendered as the h1). */
  readonly heading = input.required<string>();
  /** A sentence under the heading. */
  readonly lede = input<string | null | undefined>(null);
  /** A small upper-case line above the heading (from 48rem). */
  readonly eyebrow = input<string | null | undefined>(null);
  /** `home`: tall, bottom-aligned, with search; `section`: shorter, centred from 64rem. */
  readonly size = input<'home' | 'section'>('home');
  /** `wide` (default): the copy may span the page; `narrow`: held to a ~640px column at the start side. */
  readonly copy = input<'wide' | 'narrow'>('wide');
  /** Leave room at the bottom for a panel that overlaps the photo (`--ui-site-hero-overlap`). */
  readonly overlap = input(false);
  /** Id of the heading (the section is labelled by it). */
  readonly headingId = input(`ui-site-hero-${++heroSeq}`);
}
