import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, signal, viewChild } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import PauseIcon from '@hugeicons/core-free-icons/PauseIcon';
import PlayIcon from '@hugeicons/core-free-icons/PlayIcon';
import { injectUiStrings } from '@zouriel/ui';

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
 *   centred from 64rem, unless `copy="narrow"`, which keeps the copy at the start side.
 *
 * `copy="narrow"` (0.129.1) holds the heading, lede, search and anything projected to a ~640px column on the start
 * side (a two-line heading over a row of links that wraps), instead of the page width.
 *
 * `video` (0.130.0) plays a muted, looping clip over the picture. The picture shows first and stays until the clip is
 * actually playing, then the clip fades in over it, so a slow or failed load, or a visitor who prefers reduced
 * motion, still sees the picture. The clip is decorative; a pause button sits at
 * the bottom inline end, because moving content that lasts more than five seconds must be stoppable (WCAG 2.2.2).
 * `fullscreen` (0.130.0) makes the hero fill the screen, the copy kept at the bottom. Since 0.130.2 that is the screen
 * left once what sits above the hero (an alert strip) and a pinned assistance bar (`--ui-assistance-bar-height`) are
 * taken off, so the search and links at the bottom of the hero are never below the fold; never under 400px. A bar that
 * waits for scrolling (`revealAfterScroll`, 0.130.3) is not taken off.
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
    '[class.fullscreen]': 'fullscreen()',
    '[class.has-video]': '!!video()',
    '[style.--ui-site-hero-offset]': "fullscreen() ? offset() + 'px' : null",
  },
  imports: [HugeiconsIconComponent],
  template: `
    <section class="hero" [attr.aria-labelledby]="headingId()">
      @if (src()) {
        <img class="photo" [src]="src()" [attr.srcset]="srcset() || null" [attr.sizes]="srcset() ? sizes() : null"
             [alt]="alt()" [style.object-position]="focal()" fetchpriority="high" decoding="async" />
      }
      @if (video()) {
        <video #clip class="photo clip" [class.ready]="started()" [src]="video()" [style.object-position]="focal()"
               [muted]="true" loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"
               (playing)="playing.set(true); started.set(true)" (pause)="playing.set(false)"></video>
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
      @if (video()) {
        <button type="button" class="motion" (click)="toggle()" [attr.aria-pressed]="!playing()"
                [attr.aria-label]="playing() ? (pauseLabel() || strings.pause) : (playLabel() || strings.play)">
          <hugeicons-icon [icon]="playing() ? pauseIcon : playIcon" [size]="16" [strokeWidth]="1.8" aria-hidden="true" />
        </button>
      }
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
    /* The clip stays invisible over the picture until it plays its first frame. */
    .clip { opacity: 0; transition: opacity 600ms var(--ui-ease-standard); }
    .clip.ready { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .clip { transition: none; } }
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
    /* Its title sits mid-photo, where the home scrim is lightest; the section scrim keeps it readable on a bright picture. */
    :host([data-size="section"]) .shade { background: var(--ui-scrim-section, var(--ui-scrim-hero)); }
    :host([data-size="section"]) .inner { padding-block-end: calc(var(--ui-space-8) + var(--ui-site-hero-overlap)); }
    @media (min-width: 64rem) {
      :host([data-size="section"]) .hero { min-height: 430px; justify-content: center; text-align: center; }
      :host([data-size="section"]) .inner { align-items: center; padding-block-end: calc(var(--ui-space-12) + var(--ui-site-hero-overlap)); }
      :host([data-size="section"]) .title { font-size: var(--ui-font-size-display-xl); max-width: 18em; }
      :host([data-size="section"]) .lede { font-size: var(--ui-font-size-lead); }
    }

    /* Narrow copy: one column of about 640px at the start side, in a section hero too (0.141.1): centring it there put
       the column in the middle of the page, away from the panels and the page grid below it. */
    @media (min-width: 64rem) {
      :host([data-size="section"][data-copy="narrow"]) .hero { text-align: start; }
      :host([data-size="section"][data-copy="narrow"]) .inner { align-items: flex-start; }
    }
    /* ::ng-deep so projected children (a row of links) are held too, not only the hero's own title and lede. */
    :host([data-copy="narrow"]) .inner ::ng-deep > * { max-width: 640px; }
    :host([data-copy="narrow"]) .lede { max-width: 32em; }

    /* Full screen: the whole first view, the copy at the bottom; svh so a phone's address bar never hides it. */
    :host(.fullscreen) .hero {
      /* A bar that only slides up once the page scrolls (--ui-assistance-bar-reveals: 1) is not on the first screen. */
      --ui-site-hero-bar: calc(var(--ui-assistance-bar-height, 0px) * (1 - var(--ui-assistance-bar-reveals, 0)));
      min-height: max(400px, calc(100vh - var(--ui-site-hero-offset, 0px) - var(--ui-site-hero-bar)));
      min-height: max(400px, calc(100svh - var(--ui-site-hero-offset, 0px) - var(--ui-site-hero-bar)));
    }
    /* The pause button: bottom inline end, over the scrim, clear of an overlapping panel. */
    .motion {
      position: absolute; inset-inline-end: var(--ui-site-hero-pad); inset-block-end: calc(var(--ui-space-4) + var(--ui-site-hero-overlap));
      display: inline-flex; align-items: center; justify-content: center; inline-size: 40px; block-size: 40px; padding: 0;
      border: 1px solid color-mix(in srgb, var(--ui-media-on-scrim) 55%, transparent); border-radius: var(--ui-radius-pill);
      background: var(--ui-media-scrim); color: var(--ui-media-on-scrim); cursor: pointer;
    }
    .motion:hover { background: var(--ui-media-bg); }
    .motion:focus-visible { outline: 2px solid var(--ui-media-on-scrim); outline-offset: 2px; }
    /* With the pause button at the inline end, the caption moves up above it. */
    :host(.has-video) .caption { inset-block-end: calc(var(--ui-space-4) + 48px + var(--ui-site-hero-overlap)); }

    /* Below 64rem a full-screen hero's copy reaches the bottom corner where a chat launcher floats
       (--ui-chat-clearance, set while one shows): the copy ends above it and the pause button moves to the left, so
       neither sits under the launcher. The left in both directions (the inline end in a right-to-left page): the
       launcher rests at the bottom right either way. */
    @media (max-width: 63.999rem) {
      :host(.fullscreen) .inner { padding-block-end: calc(var(--ui-space-12) + var(--ui-site-hero-overlap) + var(--ui-chat-clearance, 0px)); }
      :host(.fullscreen) .motion { inset-inline-end: auto; inset-inline-start: var(--ui-site-hero-pad); inset-block-end: calc(var(--ui-space-6) + var(--ui-site-hero-overlap)); }
      :host(.fullscreen:dir(rtl)) .motion { inset-inline-start: auto; inset-inline-end: var(--ui-site-hero-pad); }
    }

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
  /** `home`: tall, bottom-aligned, with search; `section`: shorter, centred from 64rem (start-aligned with `copy="narrow"`). */
  readonly size = input<'home' | 'section'>('home');
  /** `wide` (default): the copy may span the page; `narrow`: held to a ~640px column at the start side. */
  readonly copy = input<'wide' | 'narrow'>('wide');
  /** Leave room at the bottom for a panel that overlaps the photo (`--ui-site-hero-overlap`). */
  readonly overlap = input(false);
  /** Id of the heading (the section is labelled by it). */
  readonly headingId = input(`ui-site-hero-${++heroSeq}`);
  /** A muted, looping background clip (MP4 or WebM URL); `src` becomes its poster. */
  readonly video = input<string | null | undefined>(null);
  /** Fill the screen (`100svh`) instead of the size's own height. */
  readonly fullscreen = input(false);
  /** The pause button's names; default the library's "Pause" / "Play" strings. */
  readonly pauseLabel = input<string | null | undefined>(null);
  readonly playLabel = input<string | null | undefined>(null);

  protected readonly strings = injectUiStrings();
  protected readonly pauseIcon = PauseIcon;
  protected readonly playIcon = PlayIcon;
  protected readonly playing = signal(false);
  /** The clip has played a frame, so it may cover the picture; until then the picture shows. */
  protected readonly started = signal(false);
  private readonly clip = viewChild<ElementRef<HTMLVideoElement>>('clip');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** How far down the page the hero starts (an alert strip above it), taken off the full-screen height. */
  protected readonly offset = signal(0);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Measure where the hero starts, and again when anything above it changes size (an alert strip that loads later).
    afterNextRender(() => {
      const view = this.host.nativeElement.ownerDocument.defaultView;
      if (!view) return;
      const measure = () => this.offset.set(Math.max(0, Math.round(this.host.nativeElement.getBoundingClientRect().top + view.scrollY)));
      measure();
      const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
      resize?.observe(view.document.body);
      view.addEventListener('resize', measure);
      this.destroyRef.onDestroy(() => { resize?.disconnect(); view.removeEventListener('resize', measure); });
    });
    // Start the clip once it is in the page, unless the visitor asked for less motion (the poster stays).
    effect(() => {
      const clip = this.clip()?.nativeElement;
      if (!clip?.play || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      clip.muted = true;
      clip.play()?.catch(() => this.playing.set(false));
    });
  }

  protected toggle(): void {
    const clip = this.clip()?.nativeElement;
    if (!clip) return;
    if (clip.paused) clip.play()?.catch(() => this.playing.set(false));
    else clip.pause();
  }
}
