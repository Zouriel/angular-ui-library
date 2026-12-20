import { Component, input } from '@angular/core';

let helpSeq = 0;

/**
 * `ui-help-band` — a photo callout ("Need help?"): an optional eyebrow and heading over a picture under a start-side scrim
 * (`--ui-scrim-start`, mirrored in RTL), a heading, a line and actions (`[help-actions]`).
 * `bridge` paints the band half page, half `--ui-help-band-under` (the footer's colour in the
 * hub theme) so the card straddles the page and the footer below it.
 * `layout="split"` is the light variant for a feature in the page (e.g. an open consultation): a bordered
 * card with the photo at the start (on top on phones) and the copy beside it in the page's text colours.
 * `[help-brand]` (0.129.2) puts a logo or mark at the top of the copy, above the eyebrow and the heading.
 *
 *   <ui-help-band eyebrow="Support" heading="Need help?" text="Call us or visit an office." src="/img/office.jpg" [bridge]="true">
 *     <ui-button help-actions href="/contact">Contact us</ui-button>
 *   </ui-help-band>
 */
@Component({
  selector: 'ui-help-band',
  host: { '[class.bridge]': 'bridge()', '[attr.data-layout]': 'layout()' },
  template: `
    <section class="card" [attr.aria-labelledby]="id">
      @if (src()) { <img class="photo" [src]="src()" [alt]="alt()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
      <span class="shade" aria-hidden="true"></span>
      <div class="copy">
        <div class="brand"><ng-content select="[help-brand]" /></div>
        @if (eyebrow()) { <p class="eyebrow">{{ eyebrow() }}</p> }
        <h2 class="heading" [id]="id">{{ heading() }}</h2>
        @if (text()) { <p class="text">{{ text() }}</p> }
        <div class="actions"><ng-content select="[help-actions]" /></div>
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    :host { display: block; padding-inline: var(--ui-page-gutter); padding-block-start: var(--ui-space-6); }
    :host(.bridge) { background: linear-gradient(180deg, var(--ui-color-bg) 0, var(--ui-color-bg) 50%, var(--ui-help-band-under) 50%, var(--ui-help-band-under) 100%); }
    .card {
      position: relative; isolation: isolate; overflow: hidden; display: flex; align-items: center;
      max-width: var(--ui-page-max-width); margin-inline: auto; min-height: 280px;
      border-radius: var(--ui-radius-xl); background: var(--ui-gradient-hero); box-shadow: var(--ui-shadow-3);
      color: var(--ui-media-on-scrim); font-family: var(--ui-font-default);
    }
    .photo { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-start); }
    /* Mirrored for right-to-left copy, and doubled there: the photo is not mirrored, so the copy lands on the
       side the picture was not composed to keep quiet. */
    .shade:dir(rtl), :host-context([dir="rtl"]) .shade { transform: scaleX(-1); background: var(--ui-scrim-start), var(--ui-scrim-start); }
    .copy { max-width: 560px; padding: var(--ui-space-7) var(--ui-space-5); }
    .eyebrow { margin: 0 0 var(--ui-space-2); font-size: 0.8125rem; font-weight: 600;
      letter-spacing: var(--ui-tracking-wide, 0.04em); text-transform: uppercase; color: color-mix(in srgb, var(--ui-media-on-scrim) 86%, transparent); }
    .heading { margin: 0; color: var(--ui-media-on-scrim); font-family: var(--ui-font-display); font-weight: var(--ui-font-weight-heading, 400);
      font-size: var(--ui-font-size-title); line-height: var(--ui-line-height-heading); letter-spacing: var(--ui-tracking-tighter); }
    .text { margin: var(--ui-space-3) 0 var(--ui-space-5); color: color-mix(in srgb, var(--ui-media-on-scrim) 86%, transparent); }
    .actions { display: flex; flex-wrap: wrap; gap: var(--ui-space-3); }
    .actions:empty { display: none; }
    .brand { margin-block-end: var(--ui-space-4); }
    .brand:empty { display: none; }
    .brand ::ng-deep > img { display: block; height: 36px; width: auto; }
    :host([data-layout="split"]) .card {
      display: grid; grid-template-columns: minmax(0, 1fr); align-items: stretch; min-height: 0;
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); background: var(--ui-color-surface);
      box-shadow: var(--ui-shadow-1); color: var(--ui-color-text);
    }
    :host([data-layout="split"]) .photo { position: static; z-index: auto; aspect-ratio: 16 / 9; height: auto; }
    :host([data-layout="split"]) .shade { display: none; }
    :host([data-layout="split"]) .copy { align-self: center; max-width: none; padding: var(--ui-space-6) var(--ui-space-5); }
    :host([data-layout="split"]) .eyebrow { text-transform: none; letter-spacing: normal; color: var(--ui-color-primary); }
    :host([data-layout="split"]) .heading { color: var(--ui-color-text); }
    :host([data-layout="split"]) .text { color: var(--ui-color-text-muted); }
    @media (min-width: 900px) {
      :host([data-layout="split"]) .card { grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr); min-height: 340px; }
      /* The copy sets the card's height; the photo only fills its half (height 0 keeps its own size out of the row). */
      :host([data-layout="split"]) .photo { aspect-ratio: auto; height: 0; min-height: 100%; }
      :host([data-layout="split"]) .copy { padding: var(--ui-space-8) var(--ui-space-10); }
      :host([data-layout="split"]) .heading { font-size: var(--ui-font-size-title); }
      .card { min-height: 320px; }
      .copy { padding: var(--ui-space-10) var(--ui-space-12); }
      .heading { font-size: var(--ui-help-band-heading-size); }
    }
  `,
})
export class UiHelpBand {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  readonly heading = input.required<string>();
  readonly eyebrow = input<string | null | undefined>(null);
  readonly text = input<string | null | undefined>(null);
  readonly src = input<string | null | undefined>(null);
  readonly alt = input('');
  /** Paint the band half page, half `--ui-help-band-under`, so the card bridges into the footer. */
  readonly bridge = input(false);
  /** `overlay` (default): copy over the photo under a scrim. `split`: a light card, photo beside the copy. */
  readonly layout = input<'overlay' | 'split'>('overlay');
  protected readonly id = `ui-help-band-${++helpSeq}`;
}
