import { Component, inject, input, output } from '@angular/core';
import { UI_CONFIG, injectUiStrings } from '@zouriel/ui';

export type UiAlertTone = 'info' | 'success' | 'warning' | 'danger';
/** `banner` (0.117.0): a full-width strip across the page (site-wide advisories), content held to the page width. */
export type UiAlertAppearance = 'outline' | 'soft' | 'banner';

/**
 * `ui-alert` — inline contextual message. Uses role="alert" for danger/warning.
 *
 * `appearance="banner"`: a full-width strip in the tone's soft colours with a hairline under it, the
 * content lined up with the page (`--ui-page-max-width`, `--ui-page-gutter`), the heading run into
 * the text, and an optional `[alert-action]` link at the end. For site-wide notices above a header:
 *   <ui-alert appearance="banner" tone="danger" heading="Flood warning">Avoid low roads.
 *     <a alert-action href="/alerts">More</a></ui-alert>
 */
@Component({
  selector: 'ui-alert',
  template: `
    <div
      class="ui-alert"
      [attr.data-tone]="tone()"
      [attr.data-appearance]="appearance()"
      [class.no-radius]="!radius()"
      [attr.role]="tone() === 'danger' || tone() === 'warning' ? 'alert' : 'status'">
      <span class="icon" aria-hidden="true">
          @switch (tone()) {
            @case ('success') { <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 12.5l2.7 2.7L16 9.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> }
            @case ('warning') { <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> }
            @case ('danger') { <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9.5 9.5l5 5M14.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> }
            @default { <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v5M12 8h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> }
          }
      </span>
      <div class="content">
        @if (heading()) { <strong class="title">{{ heading() }}</strong> }
        <div class="body"><ng-content /></div>
      </div>
      <span class="action"><ng-content select="[alert-action]" /></span>
      @if (dismissible()) {
        <button class="x" type="button" [attr.aria-label]="strings.dismiss" (click)="dismiss.emit()"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .ui-alert {
      display: flex; gap: var(--ui-space-2); align-items: flex-start;
      padding: var(--ui-space-2) var(--ui-space-3);
      position: relative;
      padding-inline-start: calc(var(--ui-space-3) + 2px);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius);
      --ui-alert-accent: var(--ui-color-info);
      background: var(--ui-color-surface);
      color: var(--ui-color-text); font-family: var(--ui-font-default);
      font-size: var(--ui-font-size-md); line-height: 1.35;
    }
    .ui-alert.no-radius { border-radius: 0; }
    /* The tone accent is a straight bar over the start border, not a thick border, which would bend into a
       bracket around the rounded corners. */
    .ui-alert::before {
      content: ''; position: absolute; inset-block: -1px; inset-inline-start: -1px; width: 3px;
      background: var(--ui-alert-accent);
      border-start-start-radius: inherit; border-end-start-radius: inherit;
    }
    /* One line tall, so the icon centres on the first line of text. */
    .icon { flex: none; display: inline-flex; align-items: center; height: 1.35em; color: var(--ui-color-info); }
    .ui-alert[data-tone="success"] .icon { color: var(--ui-color-success); }
    .ui-alert[data-tone="warning"] .icon { color: var(--ui-color-warning); }
    .ui-alert[data-tone="danger"]  .icon { color: var(--ui-color-danger); }
    .content { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .title { display: block; margin-bottom: 2px; letter-spacing: var(--ui-tracking-tight); }
    .body { color: var(--ui-color-text-muted); }
    .ui-alert { --ui-color-icon: currentColor; }
    .ui-alert[data-tone="info"]    { --ui-alert-accent: var(--ui-color-info); }
    .ui-alert[data-tone="success"] { --ui-alert-accent: var(--ui-color-success); }
    .ui-alert[data-tone="warning"] { --ui-alert-accent: var(--ui-color-warning); }
    .ui-alert[data-tone="danger"]  { --ui-alert-accent: var(--ui-color-danger); }
    .ui-alert[data-appearance="soft"] { border-color: transparent; padding-inline-start: var(--ui-space-3); }
    .ui-alert:is([data-appearance="soft"], [data-appearance="banner"])::before { content: none; }
    .ui-alert[data-appearance="soft"][data-tone="info"]    { background: var(--ui-color-info-subtle); color: color-mix(in srgb, var(--ui-color-info) 75%, var(--ui-color-text)); }
    .ui-alert[data-appearance="soft"][data-tone="success"] { background: var(--ui-color-success-subtle); color: color-mix(in srgb, var(--ui-color-success) 75%, var(--ui-color-text)); }
    .ui-alert[data-appearance="soft"][data-tone="warning"] { background: var(--ui-color-warning-subtle); color: color-mix(in srgb, var(--ui-color-warning) 75%, var(--ui-color-text)); }
    .ui-alert[data-appearance="soft"][data-tone="danger"]  { background: var(--ui-color-danger-subtle); color: color-mix(in srgb, var(--ui-color-danger) 75%, var(--ui-color-text)); }
    .ui-alert[data-appearance="soft"] .body { color: inherit; }
    .action:empty { display: none; }
    .action { flex: none; align-self: center; font-weight: 700; white-space: nowrap; }
    .action ::ng-deep a { color: inherit; }

    /* Banner: a full-width strip; the content keeps to the page width. */
    .ui-alert[data-appearance="banner"] {
      border: 0; border-radius: 0; border-block-end: 1px solid var(--ui-alert-banner-rule);
      padding-block: var(--ui-space-3);
      padding-inline: max(var(--ui-page-gutter), calc((100% - var(--ui-page-max-width)) / 2));
      gap: var(--ui-space-3); flex-wrap: wrap;
      --ui-alert-banner-tone: var(--ui-color-info);
      background: var(--ui-alert-banner-fill);
      color: color-mix(in srgb, var(--ui-alert-banner-tone) 75%, var(--ui-color-text));
      --ui-alert-banner-fill: var(--ui-color-info-subtle);
      --ui-alert-banner-rule: color-mix(in srgb, var(--ui-alert-banner-tone) 22%, var(--ui-alert-banner-fill));
    }
    .ui-alert[data-appearance="banner"][data-tone="success"] { --ui-alert-banner-tone: var(--ui-color-success); --ui-alert-banner-fill: var(--ui-color-success-subtle); }
    .ui-alert[data-appearance="banner"][data-tone="warning"] { --ui-alert-banner-tone: var(--ui-color-warning); --ui-alert-banner-fill: var(--ui-color-warning-subtle); }
    .ui-alert[data-appearance="banner"][data-tone="danger"]  { --ui-alert-banner-tone: var(--ui-color-danger); --ui-alert-banner-fill: var(--ui-color-danger-subtle); }
    .ui-alert[data-appearance="banner"] .icon { color: var(--ui-alert-banner-tone); height: 1.45em; }
    .ui-alert[data-appearance="banner"] .icon svg { width: 20px; height: 20px; }
    .ui-alert[data-appearance="banner"] .content { flex: 1 1 240px; line-height: 1.45; text-wrap: pretty; }
    .ui-alert[data-appearance="banner"] .title { display: inline; margin: 0; margin-inline-end: var(--ui-space-2); }
    .ui-alert[data-appearance="banner"] .body { display: inline; color: inherit; }
    .ui-alert[data-appearance="banner"] .action { color: color-mix(in srgb, var(--ui-alert-banner-tone) 85%, var(--ui-color-text)); }
    /* The action link is a target of its own: never under 24px tall (WCAG 2.5.8). */
    .ui-alert[data-appearance="banner"] .action ::ng-deep a { display: inline-flex; align-items: center; min-block-size: 24px; }
    /* Phones: the action goes under the text and starts where the text starts, not under the icon at the edge (where
       the wrapping row put it), and the dismiss button stays on the first line. */
    @media (max-width: 40rem) {
      .ui-alert[data-appearance="banner"] { display: grid; grid-template-columns: auto minmax(0, 1fr); row-gap: var(--ui-space-2); }
      .ui-alert[data-appearance="banner"] .icon { grid-area: 1 / 1; }
      .ui-alert[data-appearance="banner"] .content { grid-area: 1 / 2; }
      .ui-alert[data-appearance="banner"] .action { grid-area: 2 / 2; justify-self: start; }
      .ui-alert[data-appearance="banner"] .x { grid-area: 1 / 3; }
    }
    .x {
      position: relative; flex: none;
      display: inline-flex; align-items: center; justify-content: center;
      width: var(--ui-size-sm); height: var(--ui-size-sm); padding: 0; margin: calc(var(--ui-space-1) * -1);
      border: none; background: transparent; border-radius: var(--ui-radius-xs);
      color: var(--ui-color-text-muted); font: inherit; font-size: calc(16px * var(--ui-font-scale)); line-height: 1; cursor: pointer;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard), color var(--ui-motion-fast) var(--ui-ease-standard),
                  transform var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .x:hover { background: var(--ui-color-surface-hover); color: var(--ui-color-text); }
    .x:active { transform: scale(var(--ui-scale-press)); }
    .x:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    /* Touch-only hit-slop: the visible box stays compact on desktop. */
    @media (pointer: coarse) { .x::before { content: ''; position: absolute; inset: calc((var(--ui-size-sm) - var(--ui-size-touch)) / 2); } }
  `,
})
export class UiAlert {
  protected readonly strings = injectUiStrings();
  private config = inject(UI_CONFIG);
  tone = input<UiAlertTone>('info');
  appearance = input<UiAlertAppearance>('outline');
  heading = input<string>();
  dismissible = input(false);
  radius = input<boolean>(this.config.radius);
  dismiss = output<void>();

}
