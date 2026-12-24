import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';

export type TextVariant =
  | 'display-xl' | 'display' | 'title' | 'subtitle' | 'stat'
  | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  | 'body' | 'lead' | 'caption' | 'label' | 'code' | 'quote';

/** Elements `ui-text` can render through its `as` input. */
export type TextTag =
  | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  | 'p' | 'div' | 'span' | 'small' | 'code' | 'blockquote';

/** Logical text alignment on `ui-text`. */
export type UiTextAlign = 'start' | 'center' | 'end';

/** Colour tone on `ui-text`: default, muted, or high-contrast light ink over media. */
export type UiTextTone = 'default' | 'muted' | 'on-media';

/** The tag each variant renders when `as` is not set. */
const VARIANT_TAG: Record<TextVariant, TextTag> = {
  'display-xl': 'h1', display: 'h1', title: 'h2', subtitle: 'p', stat: 'p',
  h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6',
  body: 'p', lead: 'p', caption: 'small', label: 'span', code: 'code', quote: 'blockquote',
};

/**
 * `ui-text` — the typography primitive and the ONLY text element in the
 * library. Renders the correct semantic tag per variant (keeps a11y/SEO
 * intact) and applies an optional `font` that falls back to the token.
 * `as` overrides the tag while keeping the variant's look, e.g. a heading
 * style on a `<p>` that stays out of the document outline, or an `h2` that
 * looks like an `h4`. Styles are keyed on the variant class, not the tag.
 *
 * Projected content lives in a single `<ng-content>` (captured in the
 * `#content` template) and is stamped into the chosen tag via
 * `ngTemplateOutlet`. A naive "one `<ng-content>` per `@case`" template does
 * NOT work — Angular only fills the last default slot, leaving every other
 * variant empty.
 */
@Component({
  selector: 'ui-text',
  imports: [NgTemplateOutlet],
  host: {
    '[style.text-align]': 'align()',
    '[class.is-truncated]': 'truncate()',
  },
  template: `
    @switch (tag()) {
      @case ('h1') { <h1 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h1> }
      @case ('h2') { <h2 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h2> }
      @case ('h3') { <h3 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h3> }
      @case ('h4') { <h4 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h4> }
      @case ('h5') { <h5 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h5> }
      @case ('h6') { <h6 [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></h6> }
      @case ('div') { <div [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></div> }
      @case ('span') { <span [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></span> }
      @case ('small') { <small [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></small> }
      @case ('code') { <code [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></code> }
      @case ('blockquote') { <blockquote [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></blockquote> }
      @default { <p [class]="cls()" [attr.data-tone]="toneAttr()" [style.font-family]="font()"><ng-container [ngTemplateOutlet]="content" /></p> }
    }
    <ng-template #content><ng-content /></ng-template>
  `,
  styles: `
    :host { color: var(--ui-color-text); display: block; }
    :host([inline]) { display: inline; }
    :host(.is-truncated) { min-width: 0; max-width: 100%; }
    .t {
      margin: 0;
      font-family: var(--ui-font-default); /* used when [font] is not set */
      line-height: 1.35;
    }
    .t.truncate {
      display: block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .v-display-xl, .v-display, .v-title, .v-stat, .v-h1, .v-h2, .v-h3 { font-family: var(--ui-font-display); }
    .v-display-xl, .v-display, .v-title, .v-stat, .v-h1, .v-h2, .v-h3, .v-h4, .v-h5, .v-h6 { text-wrap: balance; }
    /* Headings take --ui-heading-color: currentColor (inherited, as before) unless a theme sets its own, e.g. atoll's navy. */
    .v-display-xl, .v-display, .v-title, .v-stat, .v-h1, .v-h2, .v-h3, .v-h4, .v-h5 { color: var(--ui-heading-color); }
    /* Tracking tapers with size, largest heading first — matches the display type scale
       (tighter at the top, back to normal by h3/body so small text stays legible). */
    .v-display-xl { font-size: var(--ui-font-size-display-xl); font-weight: var(--ui-font-weight-heading, 700); line-height: var(--ui-line-height-heading, 1.1); letter-spacing: var(--ui-tracking-tighter); }
    .v-display { font-size: var(--ui-font-size-display-lg); font-weight: var(--ui-font-weight-heading, 700); line-height: var(--ui-line-height-heading, 1.12); letter-spacing: var(--ui-tracking-tighter); }
    .v-title { font-size: var(--ui-font-size-title); font-weight: var(--ui-font-weight-heading, 600); line-height: var(--ui-line-height-heading, 1.2); letter-spacing: var(--ui-tracking-tight); }
    .v-subtitle { font-size: var(--ui-font-size-subtitle); font-weight: var(--ui-font-weight-heading, 500); line-height: var(--ui-line-height-body, 1.45); }
    .v-stat { font-size: var(--ui-font-size-stat); font-weight: var(--ui-font-weight-heading, 700); line-height: var(--ui-line-height-heading, 1.05); letter-spacing: var(--ui-tracking-tighter); font-variant-numeric: tabular-nums; }
    .v-h1 { font-size: var(--ui-font-size-h1); font-weight: var(--ui-font-weight-heading, 700); line-height: var(--ui-line-height-heading, 1.1); letter-spacing: var(--ui-tracking-tighter); }
    .v-h2 { font-size: var(--ui-font-size-h2); font-weight: var(--ui-font-weight-heading, 700); line-height: var(--ui-line-height-heading, 1.18); letter-spacing: var(--ui-tracking-tight); }
    .v-h3 { font-size: var(--ui-font-size-h3); font-weight: var(--ui-font-weight-heading, 600); line-height: var(--ui-line-height-heading); letter-spacing: var(--ui-tracking-tight); }
    .v-h4 { font-size: var(--ui-font-size-lg); font-weight: var(--ui-font-weight-heading, 600); line-height: var(--ui-line-height-heading); }
    .v-h5 { font-size: var(--ui-font-size-h5); font-weight: var(--ui-font-weight-heading, 600); line-height: var(--ui-line-height-heading); }
    .v-h6 { font-size: var(--ui-font-size-h6); font-weight: var(--ui-font-weight-heading, 600); line-height: var(--ui-line-height-heading); text-transform: uppercase; letter-spacing: 0.04em; color: var(--ui-color-text-muted); }
    .v-body { font-size: var(--ui-font-size-md); line-height: var(--ui-line-height-body, 1.45); text-wrap: pretty; }
    .v-lead { font-size: var(--ui-font-size-lead); line-height: var(--ui-line-height-body, 1.45); color: var(--ui-color-text-secondary); text-wrap: pretty; }
    .v-caption { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .v-label { font-size: var(--ui-font-size-sm); font-weight: var(--ui-font-weight-control, 600); }
    .v-code {
      font-family: var(--ui-font-mono);
      font-size: 0.88em;
      background: var(--ui-color-surface-raised);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-xs);
      padding: 0.1em 0.35em;
    }
    .v-quote {
      border-left: 2px solid var(--ui-color-border-strong);
      padding: var(--ui-space-2) var(--ui-space-4);
      color: var(--ui-color-text-secondary); line-height: var(--ui-line-height-body, 1.45);
      font-style: italic;
    }
    .t[data-tone="muted"] { color: var(--ui-color-text-muted); }
    .t[data-tone="on-media"],
    :host-context([data-on-media]) .t:not([data-tone]) {
      color: var(--ui-media-on-scrim);
      text-shadow: 0 1px 4px color-mix(in srgb, var(--ui-media-scrim) 55%, transparent);
    }
    .t.v-caption[data-tone="on-media"],
    .t.v-h6[data-tone="on-media"],
    :host-context([data-on-media]) .t.v-caption:not([data-tone]),
    :host-context([data-on-media]) .t.v-h6:not([data-tone]) {
      color: color-mix(in srgb, var(--ui-media-on-scrim) 90%, transparent);
      text-shadow: 0 1px 3px color-mix(in srgb, var(--ui-media-scrim) 55%, transparent);
    }
  `,
})
export class UiText {
  variant = input<TextVariant>('body');
  /**
   * Element to render instead of the variant's own tag; the variant still sets the look.
   * Use it to keep the document outline right, e.g. `variant="h1" as="p"` for a heading
   * style that is not a heading, or `variant="h4" as="h2"` for a small section heading.
   */
  as = input<TextTag>();
  /** Optional font-family override; the CSS token fills in when undefined. */
  font = input<string>();
  /** Clip to a single line with an ellipsis. */
  truncate = input(false);
  /** Logical text alignment. */
  align = input<UiTextAlign | null>(null);
  /** Colour tone: default, muted, or high-contrast light ink over photos/media. */
  tone = input<UiTextTone>('default');

  protected readonly tag = computed<TextTag>(() => this.as() ?? VARIANT_TAG[this.variant()] ?? 'p');
  protected readonly cls = computed(() => 't v-' + this.variant() + (this.truncate() ? ' truncate' : ''));
  protected readonly toneAttr = computed(() => this.tone() === 'default' ? null : this.tone());
}
