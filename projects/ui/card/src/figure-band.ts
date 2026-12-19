import { Component, input } from '@angular/core';

let bandSeq = 0;

/**
 * `ui-figure-band` — key figures on a full-width photo band ("Addu in numbers"): the picture under an even scrim
 * (`--ui-scrim-band`, so every figure reads white whatever part of the photo it sits on), a heading, a
 * `ui-figure-row` and an optional source line (`[band-note]`). Inside, figures sit at the start with a hairline above,
 * and the row's own hairlines go. The photo is decorative and loads lazily; without one the band shows the hero
 * gradient.
 *
 *   <ui-figure-band heading="In numbers" src="/road.jpg">
 *     <ui-figure-row><ui-figure value="14 km" label="Link Road" /></ui-figure-row>
 *     <p band-note>Source: Census 2022.</p>
 *   </ui-figure-band>
 */
@Component({
  selector: 'ui-figure-band',
  host: { '[attr.aria-labelledby]': 'heading() ? id : null', '[attr.role]': 'heading() ? "region" : null' },
  template: `
    @if (src()) { <img class="photo" [src]="src()" alt="" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
    <span class="shade" aria-hidden="true"></span>
    <div class="inner">
      @if (heading()) { <h2 class="heading" [id]="id">{{ heading() }}</h2> }
      <ng-content />
      <div class="note"><ng-content select="[band-note]" /></div>
    </div>
  `,
  styles: `
    :host {
      position: relative; isolation: isolate; overflow: hidden; display: block;
      padding: var(--ui-section-pad-block) var(--ui-page-gutter);
      background: var(--ui-gradient-hero); color: var(--ui-media-on-scrim); font-family: var(--ui-font-default);
      --ui-color-text: var(--ui-media-on-scrim);
      --ui-color-text-muted: color-mix(in srgb, var(--ui-media-on-scrim) 86%, transparent);
      --ui-color-primary: var(--ui-media-on-scrim);
    }
    .photo { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; z-index: -1; background: var(--ui-scrim-band); }
    .inner { max-width: var(--ui-page-max-width); margin-inline: auto; }
    .heading { margin: 0 0 var(--ui-space-5); font-family: var(--ui-font-display); font-size: var(--ui-font-size-h3);
      font-weight: 400; line-height: 1.2; color: var(--ui-media-on-scrim); }
    :host ::ng-deep ui-figure-row { border-block: 0; padding-block: 0; }
    :host ::ng-deep ui-figure { align-items: flex-start; text-align: start;
      padding-block-start: var(--ui-space-3); border-block-start: 1px solid color-mix(in srgb, var(--ui-media-on-scrim) 22%, transparent); }
    .note { margin-block-start: var(--ui-space-5); font-size: var(--ui-font-size-sm); color: color-mix(in srgb, var(--ui-media-on-scrim) 86%, transparent); }
    .note:empty { display: none; }
    .note ::ng-deep p { margin: 0; }
  `,
})
export class UiFigureBand {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  readonly heading = input<string | null>(null);
  readonly src = input<string | null>(null);
  protected readonly id = `ui-figure-band-${++bandSeq}`;
}
