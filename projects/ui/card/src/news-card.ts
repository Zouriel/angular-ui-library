import { Component, input } from '@angular/core';

/**
 * `ui-news-card` — a compact, lazy-image link card for a news list.
 *
 *   <ui-news-card href="/news/1" title="Harbour works begin" kicker="12 March · Works" />
 */
@Component({
  selector: 'ui-news-card',
  template: `
    <a class="card" [class.no-thumb]="!src()" [href]="href()">
      @if (src()) { <img class="thumb" [src]="src()!" [alt]="alt()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
      <span class="copy">
        @if (kicker()) { <small class="kicker">{{ kicker() }}</small> }
        <span class="title">{{ title() }}</span>
      </span>
    </a>
  `,
  styles: `
    :host { display: block; }
    .card { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: var(--ui-space-4); align-items: center; padding: var(--ui-space-2);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); background: var(--ui-color-surface); color: var(--ui-color-text); text-decoration: none; }
    .card.no-thumb { grid-template-columns: 1fr; }
    .card:hover .title { text-decoration: underline; text-underline-offset: 3px; }
    .card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .thumb { width: 104px; height: 80px; object-fit: cover; border-radius: var(--ui-radius); }
    .kicker { display: block; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); margin-block-end: var(--ui-space-1); }
    .title { font-weight: 500; line-height: 1.35; }
    @media (min-width: 900px) {
      .card { grid-template-columns: 150px minmax(0, 1fr); padding: var(--ui-space-3); }
      .card.no-thumb { grid-template-columns: 1fr; }
      .thumb { width: 150px; height: 112px; }
    }
  `,
})
export class UiNewsCard {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  readonly href = input.required<string>();
  readonly title = input.required<string>();
  readonly kicker = input<string | null>(null);
  readonly src = input<string | null>(null);
  readonly alt = input('');
}
