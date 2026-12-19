import { Component, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import UserIcon from '@hugeicons/core-free-icons/UserIcon';

/**
 * `ui-leader-block` — a leader's message: a portrait (or a placeholder with `portraitLabel` until
 * a photo exists), a large quote, the name and role, and links (`[leader-links]`, e.g. pill
 * buttons). On phones the portrait sits small beside the quote and the links run underneath.
 *
 *   <ui-leader-block quote="A city that works for everyone." name="A. Name" role="Mayor" src="/img/mayor.jpg" alt="The mayor">
 *     <div leader-links><ui-button variant="outline" shape="pill" href="/council">The council</ui-button></div>
 *   </ui-leader-block>
 */
@Component({
  selector: 'ui-leader-block',
  imports: [HugeiconsIconComponent],
  template: `
    <figure class="leader">
      <div class="portrait">
        @if (src()) { <img [src]="src()" [alt]="alt()" [attr.loading]="loading()" [attr.fetchpriority]="loading() === 'eager' ? 'high' : null" decoding="async" /> }
        @else {
          <hugeicons-icon class="placeholder" [icon]="userIcon" [size]="40" [strokeWidth]="1.2" aria-hidden="true" />
          @if (portraitLabel()) { <span class="placeholder-label">{{ portraitLabel() }}</span> }
        }
      </div>
      <div class="copy">
        <blockquote class="quote"><p>{{ quote() }}</p></blockquote>
        <figcaption class="who"><b>{{ name() }}</b>@if (role()) {<span>{{ role() }}</span>}</figcaption>
      </div>
      <div class="links"><ng-content select="[leader-links]" /></div>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .leader { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: var(--ui-space-4) var(--ui-space-5); align-items: start; margin: 0; font-family: var(--ui-font-default); }
    .portrait { display: grid; place-content: center; justify-items: center; gap: var(--ui-space-2); aspect-ratio: 4 / 5; overflow: hidden;
      border-radius: var(--ui-radius-lg); background: var(--ui-color-surface-subtle); border: 1px solid var(--ui-color-border);
      color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); text-align: center; }
    .portrait img { width: 100%; height: 100%; object-fit: cover; }
    .placeholder-label { padding-inline: var(--ui-space-2); }
    .quote { margin: 0; }
    .quote p { margin: 0; font-family: var(--ui-font-display); font-size: var(--ui-font-size-subtitle); line-height: 1.3; font-weight: 400;
      letter-spacing: var(--ui-tracking-tight); color: var(--ui-color-text); }
    .who { margin-top: var(--ui-space-4); display: flex; flex-direction: column; }
    .who b { font-weight: 600; color: var(--ui-color-text); }
    .who span { color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }
    .links { grid-column: 1 / -1; }
    .links:empty { display: none; }
    .links ::ng-deep > [leader-links] { display: flex; flex-wrap: wrap; gap: var(--ui-space-2); }
    @media (min-width: 900px) {
      .leader { grid-template-columns: 240px minmax(0, 1fr); grid-template-rows: auto auto; gap: var(--ui-space-5) calc(var(--ui-space-8) * 2); align-items: center; }
      .portrait { grid-row: 1 / span 2; }
      .quote p { font-size: var(--ui-font-size-h2); }
      .links { grid-column: 2; align-self: start; }
    }
  `,
})
export class UiLeaderBlock {
  /**
   * How the browser loads the picture: `lazy` (default) waits until it is near the screen; `eager` (with high
   * fetch priority) is for a card in the page's first screen, so it does not pop in late.
   */
  readonly loading = input<'lazy' | 'eager'>('lazy');
  readonly quote = input.required<string>();
  readonly name = input.required<string>();
  readonly role = input<string | null | undefined>(null);
  readonly src = input<string | null | undefined>(null);
  readonly alt = input('');
  /** Shown in the placeholder while there is no portrait (e.g. "Photo to come"). */
  readonly portraitLabel = input<string | null | undefined>(null);
  protected readonly userIcon = UserIcon;
}
