import { Component, computed, input, model } from '@angular/core';
import { injectUiStrings, uiFormatString } from '@zouriel/ui';
import { UiTooltip } from '@zouriel/ui/overlay';

let panelSeq = 0;

/**
 * `ui-panel-section` — a compact, collapsible titled group for inspector and settings panels. Unlike
 * an accordion it's built for controls: dense spacing, full-contrast content, and a slot for actions
 * in the header (`[panel-actions]`), such as an Add button. `tip` puts a small ? beside the title that explains the
 * section on hover, focus and tap, so the panel needs no paragraph (0.132.0).
 */
@Component({
  selector: 'ui-panel-section',
  imports: [UiTooltip],
  host: { class: 'ui-panel-section', '[class.open]': 'open()', '[class.sentence]': "titleCase() === 'sentence'" },
  template: `
    <div class="head">
      <button type="button" class="toggle" [attr.aria-expanded]="open()" [attr.aria-controls]="bodyId" (click)="collapsible() && open.set(!open())"
        [class.static]="!collapsible()">
        @if (collapsible()) {
          <svg class="chev" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        }
        <span class="title">{{ title() }}</span>
        @if (badge()) { <span class="badge">{{ badge() }}</span> }
      </button>
      @if (tip(); as text) {
        <button type="button" class="tip" [attr.aria-label]="about()" [uiTooltip]="text">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M6.2 6.3a1.8 1.8 0 1 1 2.7 1.6c-.6.3-.9.6-.9 1.3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="8" cy="11.2" r=".8" fill="currentColor"/></svg>
        </button>
      }
      <div class="actions"><ng-content select="[panel-actions]" /></div>
    </div>
    @if (open() || !collapsible()) {
      <div class="body" [id]="bodyId" role="group" [attr.aria-label]="title()"><ng-content /></div>
    }
  `,
  styles: `
    :host { display: block; border-bottom: 1px solid var(--ui-color-border); }
    /* The last section leaves the edge to its container, so a bordered panel doesn't get a doubled line. */
    :host(:last-child) { border-bottom: 0; }
    .head { display: flex; align-items: center; gap: var(--ui-space-2); min-height: var(--ui-size-lg); padding: 0 var(--ui-space-2) 0 0; }
    .toggle { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--ui-space-2); height: var(--ui-size-lg); padding: 0 var(--ui-space-3);
      border: 0; background: none; color: var(--ui-color-text); font: 600 12px/1 var(--ui-font-default); letter-spacing: .04em;
      text-transform: uppercase; cursor: pointer; text-align: start;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard); }
    :host(.sentence) .toggle { font-size: calc(13px * var(--ui-font-scale)); letter-spacing: 0; text-transform: none; }
    .tip { position: relative; flex: none; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: var(--ui-size-lg); padding: 0; border: 0;
      border-radius: var(--ui-radius-xs); background: none; color: var(--ui-color-text-muted); cursor: help; }
    .tip:hover { color: var(--ui-color-text); }
    .tip:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    @media (pointer: coarse) { .tip::before { content: ''; position: absolute; inset: min(0px, (var(--ui-size-lg) - var(--ui-size-touch)) / 2) calc((24px - var(--ui-size-touch)) / 2); } }
    .toggle:not(.static):hover { background: var(--ui-color-surface-hover); }
    .toggle.static { cursor: default; }
    .toggle:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    .chev { flex: none; color: var(--ui-color-text-muted); transition: transform var(--ui-motion-fast) var(--ui-ease-standard); }
    :host(.open) .chev { transform: rotate(90deg); }
    /* Room under the letters: the ellipsis needs the box to clip, and at the button's line height of 1 it cut g, y and p. */
    .title { line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .badge { flex: none; padding: 0 var(--ui-space-1); border-radius: var(--ui-radius-pill); background: var(--ui-color-surface-subtle);
      color: var(--ui-color-text-muted); font-size: 11px; line-height: 16px; letter-spacing: 0; text-transform: none; font-weight: 600;
      font-variant-numeric: tabular-nums; }
    .actions { display: flex; align-items: center; gap: var(--ui-space-1); }
    .body { display: grid; gap: var(--ui-space-2); padding: 2px var(--ui-space-3) var(--ui-space-3); line-height: 1.35; }
  `,
})
export class UiPanelSection {
  title = input.required<string>();
  open = model(true);
  collapsible = input(true);
  badge = input<string | number | null>(null);
  /** One short explanation, behind a ? in the header (0.132.0). */
  tip = input<string | null>(null);
  /** The title in capitals, or as it is written (0.132.0). */
  titleCase = input<'upper' | 'sentence'>('upper');
  private readonly strings = injectUiStrings();
  protected readonly about = computed(() => uiFormatString(this.strings.aboutTitle, { title: this.title() }));
  protected readonly bodyId = `ui-panel-section-${++panelSeq}`;
}
