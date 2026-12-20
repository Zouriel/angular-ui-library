import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import UserIcon from '@hugeicons/core-free-icons/UserIcon';

/**
 * `ui-leader-block` — a leader's message: a portrait (or a placeholder with `portraitLabel` until
 * a photo exists), a large quote, the name and role, and links (`[leader-links]`, e.g. pill
 * buttons). On phones the portrait sits small beside the quote and the links run underneath.
 * Anything else projected (a short paragraph about the person, an office line) follows the quote.
 *
 *   <ui-leader-block quote="A city that works for everyone." name="A. Name" role="Mayor" src="/img/mayor.jpg" alt="The mayor">
 *     <div leader-links><ui-button variant="outline" shape="pill" href="/council">The council</ui-button></div>
 *   </ui-leader-block>
 *
 * - `eyebrow`: a small upper-case line at the top of the text column ("Our vision", "Mayor of the city").
 * - `heading`: which line is the block's heading (`eyebrow` or `name`, at `headingLevel`); with `name` the name is
 *   set large above the quote (a profile: eyebrow, name, quote, a paragraph, buttons) instead of under it.
 * - `size="compact"` (0.129.1): for a card that shares its row with other content: a 190px portrait (220px from
 *   1200px), a 28px gap and a smaller quote; on phones a 132px portrait beside the eyebrow and the name, the quote
 *   full width under them, then the links.
 * - `size="small"`: a member card: a small portrait (92px, 120px from 600px, 150px from 1024px) beside the text
 *   at every width, a smaller quote.
 */
@Component({
  selector: 'ui-leader-block',
  imports: [HugeiconsIconComponent, NgTemplateOutlet],
  host: { '[attr.data-size]': 'size()', '[attr.data-heading]': 'heading()' },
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
        @if (eyebrow()) {
          @if (heading() === 'eyebrow') { <ng-container [ngTemplateOutlet]="headingTag" [ngTemplateOutletContext]="{ text: eyebrow(), css: 'eyebrow' }" /> }
          @else { <p class="eyebrow">{{ eyebrow() }}</p> }
        }
        @if (heading() === 'name') {
          <figcaption class="who named">
            <ng-container [ngTemplateOutlet]="headingTag" [ngTemplateOutletContext]="{ text: name(), css: 'name-heading' }" />
            @if (role()) {<span>{{ role() }}</span>}
          </figcaption>
        }
        <blockquote class="quote"><p>{{ quote() }}</p></blockquote>
        @if (heading() !== 'name') {
          <figcaption class="who"><b>{{ name() }}</b>@if (role()) {<span>{{ role() }}</span>}</figcaption>
        }
        <div class="text"><ng-content /></div>
      </div>
      <div class="links"><ng-content select="[leader-links]" /></div>
    </figure>
    <ng-template #headingTag let-text="text" let-css="css">
      @switch (headingLevel()) {
        @case (2) { <h2 [class]="css">{{ text }}</h2> }
        @case (3) { <h3 [class]="css">{{ text }}</h3> }
        @case (4) { <h4 [class]="css">{{ text }}</h4> }
      }
    </ng-template>
  `,
  styles: `
    :host { display: block; }
    .leader { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: var(--ui-space-4) var(--ui-space-5); align-items: start; margin: 0; font-family: var(--ui-font-default); }
    .portrait { display: grid; place-content: center; justify-items: center; gap: var(--ui-space-2); aspect-ratio: 4 / 5; overflow: hidden;
      border-radius: var(--ui-radius-lg); background: var(--ui-color-surface-subtle); border: 1px solid var(--ui-color-border);
      color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); text-align: center; }
    .portrait img { width: 100%; height: 100%; object-fit: cover; }
    .placeholder-label { padding-inline: var(--ui-space-2); }
    .copy { min-width: 0; }
    .eyebrow { margin: 0 0 var(--ui-space-2); font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); font-weight: 600;
      line-height: 1.3; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ui-color-primary); }
    .eyebrow:lang(dv) { letter-spacing: 0; text-transform: none; }
    .quote { margin: 0; }
    .quote p { margin: 0; font-family: var(--ui-font-display); font-size: var(--ui-font-size-subtitle); line-height: 1.3; font-weight: 400;
      letter-spacing: var(--ui-tracking-tight); color: var(--ui-color-text); }
    .who { margin-top: var(--ui-space-4); display: flex; flex-direction: column; }
    .who b { font-weight: 600; color: var(--ui-color-text); }
    .who span { color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }
    .who.named { margin: 0 0 var(--ui-space-3); }
    .name-heading { margin: 0; font-family: var(--ui-font-display); font-size: var(--ui-font-size-title); font-weight: 500; line-height: 1.2;
      letter-spacing: var(--ui-tracking-tight); color: var(--ui-color-text); }
    .text { margin-top: var(--ui-space-3); color: var(--ui-color-text-muted); font-size: var(--ui-font-size-md); line-height: 1.55; }
    .text:empty { display: none; }
    .text ::ng-deep > p { margin: 0; max-width: 40em; }
    .links { grid-column: 1 / -1; }
    .links:empty { display: none; }
    .links ::ng-deep > [leader-links] { display: flex; flex-wrap: wrap; gap: var(--ui-space-2); }
    @media (min-width: 900px) {
      .leader { grid-template-columns: 240px minmax(0, 1fr); grid-template-rows: auto auto; gap: var(--ui-space-5) calc(var(--ui-space-8) * 2); align-items: center; }
      .portrait { grid-row: 1 / span 2; }
      .quote p { font-size: var(--ui-font-size-h2); }
      .links { grid-column: 2; align-self: start; }
      :host([data-heading="name"]) .leader { column-gap: var(--ui-space-8); }
      :host([data-heading="name"]) .name-heading { font-size: var(--ui-font-size-h1); }
      :host([data-heading="name"]) .quote p { font-size: var(--ui-font-size-h3); }
    }

    /* Compact: shares a row with other content (a card beside a list of goals). */
    @media (max-width: 899.98px) {
      :host([data-size="compact"]) .leader {
        grid-template-columns: 132px minmax(0, 1fr); column-gap: var(--ui-space-5); row-gap: 0;
        grid-template-areas: "photo top" "photo who" "quote quote" "text text" "links links";
      }
      :host([data-size="compact"]) .copy { display: contents; }
      :host([data-size="compact"]) .portrait { grid-area: photo; }
      :host([data-size="compact"]) .eyebrow { grid-area: top; align-self: end; }
      :host([data-size="compact"]) .who { grid-area: who; align-self: start; margin: 0; }
      :host([data-size="compact"]) .who b, :host([data-size="compact"]) .name-heading { font-size: var(--ui-font-size-lg); }
      :host([data-size="compact"]) .quote { grid-area: quote; margin-top: var(--ui-space-5); }
      :host([data-size="compact"]) .quote p { font-size: var(--ui-font-size-h3); }
      :host([data-size="compact"]) .text { grid-area: text; }
      :host([data-size="compact"]) .links { grid-area: links; margin-top: var(--ui-space-4); }
    }
    @media (min-width: 900px) {
      :host([data-size="compact"]) .leader { grid-template-columns: 190px minmax(0, 1fr); gap: var(--ui-space-4) var(--ui-space-7); }
      :host([data-size="compact"]) .quote p { font-size: var(--ui-font-size-title); }
      :host([data-size="compact"]) .who { margin-top: var(--ui-space-4); }
    }
    @media (min-width: 1200px) {
      :host([data-size="compact"]) .leader { grid-template-columns: 220px minmax(0, 1fr); }
      :host([data-size="compact"]) .quote p { font-size: var(--ui-font-size-h2); }
    }

    /* Small: a member card, the portrait beside the text at every width. */
    :host([data-size="small"]) .leader { grid-template-columns: 92px minmax(0, 1fr); grid-template-rows: auto 1fr; column-gap: var(--ui-space-4); row-gap: var(--ui-space-3); align-items: start; }
    :host([data-size="small"]) .portrait { grid-row: 1 / span 2; }
    :host([data-size="small"]) .links { grid-column: 2; }
    :host([data-size="small"]) .quote p { font-size: var(--ui-font-size-md); line-height: 1.45; }
    :host([data-size="small"]) .name-heading { font-size: var(--ui-font-size-h3); }
    :host([data-size="small"]) .who.named { margin-bottom: var(--ui-space-2); }
    :host([data-size="small"]) .text { margin-top: var(--ui-space-2); font-size: var(--ui-font-size-sm); }
    @media (min-width: 600px) {
      :host([data-size="small"]) .leader { grid-template-columns: 120px minmax(0, 1fr); column-gap: var(--ui-space-5); }
      :host([data-size="small"]) .quote p { font-size: var(--ui-font-size-lg); }
    }
    @media (min-width: 1024px) { :host([data-size="small"]) .leader { grid-template-columns: 150px minmax(0, 1fr); } }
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
  /** A small upper-case line at the top of the text column. */
  readonly eyebrow = input<string | null | undefined>(null);
  /** Which line is the heading: none (default), the eyebrow, or the name (then set large above the quote). */
  readonly heading = input<'eyebrow' | 'name' | null>(null);
  readonly headingLevel = input<2 | 3 | 4>(2);
  /** `default`, `compact` (beside other content in a row) or `small` (a member card). */
  readonly size = input<'default' | 'compact' | 'small'>('default');
  protected readonly userIcon = UserIcon;
}
