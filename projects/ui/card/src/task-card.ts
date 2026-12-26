import { Component, input } from '@angular/core';
import { HugeiconsIconComponent, type IconSvgObject } from '@hugeicons/angular';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import { UiIconTile, type UiIconTileTone } from './icon-tile';

let taskSeq = 0;

/**
 * `ui-task-card` — one task as a link: an icon tile, the title and an arrow that points the reading
 * way (mirrored in RTL). The whole card is the link (one tab stop, the title is its name).
 * - `layout="row"` (default): a single row with an optional description and a chevron, for the ruled
 *   list of `ui-task-grid variant="ruled"`.
 * - `layout="tile"`: a small card, icon at the top, title at the bottom, a round arrow in the corner;
 *   lifts on hover (not under reduced motion). For `ui-task-grid variant="cards"`.
 * - `layout="card"`: a row on its own card (icon on its tone's soft fill, title, round arrow at the end), lifting like a tile.
 *   For `ui-task-grid variant="card-rows"`, e.g. a task panel laid over the bottom of a hero.
 *
 *   <ui-task-grid variant="cards">
 *     <ui-task-card layout="tile" href="/pay" [icon]="payIcon" title="Pay a bill" />
 *   </ui-task-grid>
 */
@Component({
  selector: 'ui-task-card',
  imports: [HugeiconsIconComponent, UiIconTile],
  host: { '[attr.data-layout]': 'layout()', role: 'listitem' },
  template: `
    <a class="card" [attr.href]="href()" [attr.target]="target()" [attr.aria-current]="current() ? 'page' : null"
       [attr.aria-labelledby]="id + '-t'" [attr.aria-describedby]="description() && layout() === 'row' ? id + '-d' : null">
      <ui-icon-tile class="tile-icon" [icon]="icon()" [tone]="tone()" [size]="layout() === 'tile' ? 'lg' : 'md'"
        [appearance]="layout() === 'card' ? 'soft' : 'outline'" />
      <span class="text">
        <span class="title" [id]="id + '-t'">{{ title() }}</span>
        @if (description() && layout() === 'row') { <span class="desc" [id]="id + '-d'">{{ description() }}</span> }
      </span>
      <span class="go" aria-hidden="true">
        <hugeicons-icon class="arrow" [icon]="layout() === 'row' ? rowArrow : tileArrow" [size]="16" [strokeWidth]="1.8" />
      </span>
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card { display: flex; align-items: center; gap: var(--ui-space-3); box-sizing: border-box; height: 100%;
      color: var(--ui-color-text); text-decoration: none; font-family: var(--ui-font-default); }
    .card:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .title { font-weight: 600; line-height: 1.3; }
    .desc { font-size: var(--ui-font-size-sm); line-height: 1.35; color: var(--ui-color-text-muted); }
    .go { display: inline-grid; place-items: center; flex: none; color: var(--ui-color-text-disabled); }
    .arrow { display: block; }
    .arrow:dir(rtl), :host-context([dir="rtl"]) .arrow { transform: scaleX(-1); }

    /* Row: one line in a ruled list. */
    :host([data-layout="row"]) .card { min-height: 62px; padding: var(--ui-space-3) var(--ui-space-4); }
    :host([data-layout="row"]) .card:hover { background: var(--ui-color-surface-hover); }
    :host([data-layout="row"]) .card:hover .title { text-decoration: underline; text-underline-offset: 3px; }

    /* Tile: a small card. */
    :host([data-layout="tile"]) .card {
      position: relative; flex-direction: column; align-items: flex-start; gap: var(--ui-space-3);
      min-height: 108px; padding: var(--ui-space-4);
      background: var(--ui-color-surface); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg);
      box-shadow: var(--ui-shadow-2);
    }
    :host([data-layout="tile"]) .text { margin-top: auto; }
    :host([data-layout="tile"]) .title { font-size: var(--ui-font-size-sm); padding-inline-end: var(--ui-space-6); }
    :host([data-layout="tile"]) .go { position: absolute; inset-block-start: var(--ui-space-4); inset-inline-end: var(--ui-space-4);
      inline-size: 28px; block-size: 28px; border-radius: var(--ui-radius-pill); background: var(--ui-color-surface-subtle); color: var(--ui-color-text-muted); }
    :host([data-layout="tile"]) .card:hover { border-color: var(--ui-color-primary); box-shadow: var(--ui-shadow-3); }
    :host([data-layout="tile"]) .card:hover .go { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor; }
    @media (min-width: 1100px) {
      :host([data-layout="tile"]) .card { min-height: 136px; padding: var(--ui-space-5); }
      :host([data-layout="tile"]) .title { font-size: var(--ui-font-size-md); padding-inline-end: 0; }
    }
    /* Card: a row on its own card. */
    :host([data-layout="card"]) .card {
      gap: var(--ui-space-3); padding: var(--ui-space-3) var(--ui-space-4);
      background: var(--ui-color-surface); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg);
      box-shadow: var(--ui-shadow-2);
    }
    :host([data-layout="card"]) .go { inline-size: 28px; block-size: 28px; border-radius: var(--ui-radius-pill);
      background: var(--ui-color-surface-subtle); color: var(--ui-color-text-muted); }
    :host([data-layout="card"]) .card:hover { border-color: var(--ui-color-primary); box-shadow: var(--ui-shadow-3); }
    :host([data-layout="card"]) .card:hover .go { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor; }
    @media (min-width: 1100px) {
      :host([data-layout="card"]) .card { padding: var(--ui-space-4) var(--ui-space-5); }
      :host([data-layout="card"]) .title { font-size: var(--ui-font-size-md); }
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([data-layout="card"]) .card { transition: border-color var(--ui-motion-fast) var(--ui-ease-standard), box-shadow var(--ui-motion-fast) var(--ui-ease-standard), transform var(--ui-motion-fast) var(--ui-ease-standard); }
      :host([data-layout="card"]) .card:hover { transform: translateY(-2px); }
      :host([data-layout="tile"]) .card { transition: border-color var(--ui-motion-fast) var(--ui-ease-standard), box-shadow var(--ui-motion-fast) var(--ui-ease-standard), transform var(--ui-motion-fast) var(--ui-ease-standard); }
      :host([data-layout="tile"]) .card:hover { transform: translateY(-2px); }
    }
  `,
})
export class UiTaskCard {
  readonly title = input.required<string>();
  readonly href = input.required<string>();
  readonly icon = input.required<IconSvgObject>();
  readonly description = input<string | null | undefined>(null);
  readonly tone = input<UiIconTileTone>('primary');
  readonly layout = input<'row' | 'tile' | 'card'>('row');
  readonly target = input<string | null>(null);
  readonly current = input(false);
  protected readonly id = `ui-task-card-${++taskSeq}`;
  protected readonly rowArrow = ArrowRight01Icon;
  protected readonly tileArrow = ArrowRight02Icon;
}

/**
 * `ui-task-grid` — a list of `ui-task-card`s. `ruled` (default): one bordered box with hairlines
 * between the rows; `columns` 2 from 768px or 3 from 1100px. `cards`: separate tiles, 2 / 3 / 6 columns at
 * 0 / 600 / 1100px, every tile the height of its row. `card-rows`: separate row cards
 * (`layout="card"`), 1 / 2 / 3 columns at 0 / 600 / 1100px.
 */
@Component({
  selector: 'ui-task-grid',
  host: { role: 'list', '[attr.data-variant]': 'variant()', '[attr.data-columns]': 'columns()', '[attr.aria-label]': 'label() || null' },
  template: `<ng-content />`,
  styles: `
    :host { display: grid; margin: 0; padding: 0; }
    :host([data-variant="ruled"]) {
      grid-template-columns: 1fr; background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); overflow: hidden;
    }
    :host([data-variant="ruled"]) ::ng-deep > ui-task-card + ui-task-card { border-block-start: 1px solid var(--ui-color-border); }
    @media (min-width: 768px) {
      :host([data-variant="ruled"][data-columns="2"]) { grid-template-columns: repeat(2, 1fr); }
      :host([data-variant="ruled"][data-columns="2"]) ::ng-deep > ui-task-card { border-block-start: 1px solid var(--ui-color-border); border-inline-start: 1px solid var(--ui-color-border); margin-block-start: -1px; margin-inline-start: -1px; }
    }
    @media (min-width: 1100px) {
      :host([data-variant="ruled"][data-columns="3"]) { grid-template-columns: repeat(3, 1fr); }
      :host([data-variant="ruled"][data-columns="3"]) ::ng-deep > ui-task-card { border-block-start: 1px solid var(--ui-color-border); border-inline-start: 1px solid var(--ui-color-border); margin-block-start: -1px; margin-inline-start: -1px; }
    }
    :host([data-variant="cards"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ui-space-3); }
    @media (min-width: 600px) { :host([data-variant="cards"]) { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (min-width: 1100px) { :host([data-variant="cards"]) { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--ui-space-4); } }
    :host([data-variant="card-rows"]) { grid-template-columns: minmax(0, 1fr); gap: var(--ui-space-2); }
    @media (min-width: 600px) { :host([data-variant="card-rows"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ui-space-3); } }
    @media (min-width: 1100px) { :host([data-variant="card-rows"]) { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  `,
})
export class UiTaskGrid {
  readonly variant = input<'ruled' | 'cards' | 'card-rows'>('ruled');
  /** Ruled only: 1 column, 2 from 768px, or 3 from 1100px. */
  readonly columns = input<1 | 2 | 3>(1);
  /** Accessible name for the list. */
  readonly label = input<string>();
}
