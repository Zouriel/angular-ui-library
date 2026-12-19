import { Component, computed, inject, input } from '@angular/core';
import { UI_PHOTO_LIST } from './photo-list';
import { UiProgressBar } from '@zouriel/ui/progress';

/**
 * `ui-project-card` — a project with a picture: a 16:10 image, a small tag (the place; a chip on the photo's
 * top start corner when there is a photo, a coloured line above the title when there is none), the title,
 * the stage and a progress bar with its percentage (isolated left-to-right). Without `href` it is
 * an article; with it, the card is one link. Lay several out with `ui-photo-grid variant="columns"`
 * for a swipe row on phones.
 */
@Component({
  selector: 'ui-project-card',
  imports: [UiProgressBar],
  host: { '[attr.role]': 'listItem ? "listitem" : null' },
  template: `
    <article class="card">
      @if (src()) { <img class="photo" [src]="src()" [alt]="alt()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
      @if (tag()) { <span class="tag" [class.on-photo]="!!src()">{{ tag() }}</span> }
      <h3 class="title">
        @if (href()) { <a class="link" [attr.href]="href()">{{ title() }}</a> } @else { {{ title() }} }
      </h3>
      @if (stage()) { <p class="stage">{{ stage() }}</p> }
      @if (progress() !== null) {
        <ui-progress-bar [value]="progress()" [label]="progressLabel() || title()" />
        <span class="meta"><bdi dir="ltr">{{ percent() }}</bdi> {{ progressText() }}</span>
      }
    </article>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card { position: relative; display: flex; flex-direction: column; gap: var(--ui-space-1); height: 100%; font-family: var(--ui-font-default); }
    .photo { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--ui-radius); margin-block-end: var(--ui-space-3); background: var(--ui-color-surface-subtle); }
    .tag { font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-color-primary); }
    .tag.on-photo { position: absolute; inset-block-start: var(--ui-space-3); inset-inline-start: var(--ui-space-3);
      padding: 2px var(--ui-space-2); border-radius: var(--ui-radius-pill); background: var(--ui-color-surface);
      color: var(--ui-color-text); font-size: 0.75rem; box-shadow: var(--ui-shadow-1); }
    .title { margin: 0; font-size: var(--ui-font-size-lg); font-weight: 600; line-height: 1.3; color: var(--ui-color-text); }
    .link { color: inherit; text-decoration: none; }
    .link::after { content: ''; position: absolute; inset: 0; }
    .link:hover { text-decoration: underline; text-underline-offset: 3px; }
    .link:focus-visible { outline: none; }
    .card:has(.link:focus-visible) { box-shadow: var(--ui-focus-ring); border-radius: var(--ui-radius); }
    .stage { margin: 0 0 var(--ui-space-2); font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .meta { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
  `,
})
export class UiProjectCard {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  protected readonly listItem = inject(UI_PHOTO_LIST, { optional: true }) ?? false;
  readonly title = input.required<string>();
  readonly href = input<string | null>(null);
  readonly src = input<string | null | undefined>(null);
  readonly alt = input('');
  readonly tag = input<string | null | undefined>(null);
  readonly stage = input<string | null | undefined>(null);
  /** 0–100, or null for no bar. */
  readonly progress = input<number | null>(null);
  /** The word after the percentage (e.g. "complete"); the app gives it in its language. */
  readonly progressText = input('');
  /** The bar's accessible name (default: the title). */
  readonly progressLabel = input<string | null>(null);
  protected readonly percent = computed(() => `${Math.round(this.progress() ?? 0)}%`);
}
