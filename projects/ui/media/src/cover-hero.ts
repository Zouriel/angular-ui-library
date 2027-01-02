import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { UiContextMenu, type UiMenuItem } from '@zouriel/ui/overlay';
import { UiReposition, type UiRepositionPosition } from '@zouriel/ui/reposition';

/**
 * `ui-cover-hero` — a full-width cover picture with on-media chrome and a bottom fade into the page.
 *
 * Project top controls into `[hero-top-start]` and `[hero-top-end]`, title and metadata into the
 * default slot, and primary controls into `[hero-actions]`. A non-empty [coverMenu] makes the bare
 * cover an accessible menu trigger on click/tap, right-click, touch long-press and the keyboard.
 */
@Component({
  selector: 'ui-cover-hero',
  imports: [UiContextMenu, UiReposition],
  host: {
    '[attr.data-on-media]': "hasImage() ? '' : null",
    '[class.no-image]': '!hasImage()',
    '[class.editable]': 'editable()',
    '[class.repositioning]': 'repositionable() && hasImage()',
    '[class.fade-bottom]': 'fadeBottom() && hasImage()',
    '[class.scrim-top]': 'scrimTop() && hasImage()',
    '[class.scrim-start]': 'scrimStart() && hasImage()',
    '[style.--ui-cover-min-height]': "minHeight() === null ? null : minHeight() + 'px'",
  },
  template: `
    @if (editable()) {
      <button
        type="button"
        class="cover"
        aria-haspopup="menu"
        [attr.aria-label]="coverActionLabel() || null"
        [uiContextMenu]="coverMenu()"
        [openOnClick]="true"
        (contextSelect)="coverMenuSelect.emit($event)"
      >
        @if (hasImage()) {
          <ui-reposition [src]="src()!" [position]="position()" [active]="repositionable()" [alt]="''"
                         (save)="positionSave.emit($event)" (cancel)="repositionCancel.emit()" (loadError)="broken.set(true)" />
        }
      </button>
    } @else {
      <div class="cover" aria-hidden="true">
        @if (hasImage()) {
          <ui-reposition [src]="src()!" [position]="position()" [active]="repositionable()" [alt]="''"
                         (save)="positionSave.emit($event)" (cancel)="repositionCancel.emit()" (loadError)="broken.set(true)" />
        }
      </div>
    }

    <div class="shade" aria-hidden="true"></div>

    <div class="top">
      <div class="top-slot"><ng-content select="[hero-top-start]" /></div>
      <div class="top-slot"><ng-content select="[hero-top-end]" /></div>
    </div>
    <div class="bottom">
      <div class="body"><ng-content /></div>
      <div class="actions"><ng-content select="[hero-actions]" /></div>
    </div>
  `,
  styles: `
    :host {
      position: relative; isolation: isolate; overflow: hidden;
      display: grid; grid-template-rows: auto 1fr;
      min-height: var(--ui-cover-min-height, 272px);
      background: var(--ui-color-bg); color: var(--ui-media-on-scrim);
      font-family: var(--ui-font-default);
    }
    @media (min-width: 900px) { :host { min-height: var(--ui-cover-min-height, 320px); } }

    /* A missing or failed picture falls back to the page background and ordinary ink. */
    :host(.no-image) {
      color: var(--ui-color-text);
    }
    .cover { position: absolute; inset: 0; z-index: 0; display: block; width: 100%; height: 100%;
      padding: 0; margin: 0; border: 0; overflow: hidden; background: var(--ui-color-bg); }
    button.cover { cursor: pointer; font: inherit; color: inherit;
      user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    button.cover:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
    .cover ui-reposition { display: block; width: 100%; height: 100%; }

    /* White copy has to read on a white picture too: an even shade over the cover, and a deeper one behind the
       controls and the copy. Together they bring white down to 4.5:1 against the ink, whatever the picture. */
    .shade { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
    :host(.scrim-start) .shade, :host(.scrim-top) .shade { background: color-mix(in srgb, var(--ui-media-scrim) 36%, transparent); }
    .top::before, .bottom::before { content: none; position: absolute; z-index: -1; inset: 0; pointer-events: none;
      --deep: color-mix(in srgb, var(--ui-media-scrim) 36%, transparent); }
    :host(.scrim-top) .top:has(.top-slot:not(:empty))::before { content: ''; bottom: calc(-1 * var(--ui-space-12));
      background: linear-gradient(to bottom, var(--deep) calc(100% - var(--ui-space-12)), transparent); }
    :host(.scrim-start) .bottom::before { content: ''; top: calc(-1 * var(--ui-space-12));
      background: linear-gradient(to top, var(--deep) calc(100% - var(--ui-space-12)), transparent); }
    /* The fade into the page lies over the deeper shade and under the copy. */
    :host(.fade-bottom) .bottom::after {
      content: ''; position: absolute; z-index: -1; inset: auto 0 0; height: calc(var(--ui-space-12) + var(--ui-space-4)); pointer-events: none;
      background: linear-gradient(to top,
        var(--ui-color-bg) 0%,
        color-mix(in srgb, var(--ui-color-bg) 82%, transparent) 24%,
        color-mix(in srgb, var(--ui-color-bg) 38%, transparent) 52%,
        color-mix(in srgb, var(--ui-color-bg) 10%, transparent) 76%,
        transparent 100%);
    }

    /* With no buttons under it the copy comes lower: the fade stays below it. */
    :host(.fade-bottom) .bottom:has(> .actions:empty)::after { height: var(--ui-space-6); }

    .top { position: relative; z-index: 2; display: flex; align-items: flex-start; justify-content: space-between;
      gap: var(--ui-space-3); padding: var(--ui-space-3) var(--ui-space-4); pointer-events: none; }
    .top-slot { display: flex; align-items: center; gap: var(--ui-space-2); pointer-events: none; }
    .top-slot ::ng-deep > * { pointer-events: auto; }
    .top-slot:last-child { margin-inline-start: auto; }
    .bottom { position: relative; z-index: 2; align-self: end; display: flex; flex-direction: column;
      gap: var(--ui-space-2); padding: var(--ui-space-4) var(--ui-space-4) var(--ui-space-6); pointer-events: none; }
    .body { display: flex; flex-direction: column; align-items: flex-start; gap: var(--ui-space-1); max-width: 85%; }
    @media (min-width: 600px) { .body { max-width: 69%; } }
    .body:empty, .actions:empty { display: none; }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-2); pointer-events: none; }
    .actions ::ng-deep > * { pointer-events: auto; }
    :host:not(.editable) .body { pointer-events: auto; }
    /* While repositioning, the hero chrome gets out of the way so a drag works anywhere and the whole photo shows. */
    .top, .bottom, .shade { transition: opacity var(--ui-motion-base) ease; }
    :host(.repositioning) :is(.top, .bottom, .shade) { opacity: 0; visibility: hidden; pointer-events: none; transition: opacity var(--ui-motion-base) ease, visibility 0s linear var(--ui-motion-base); }
    :host(.repositioning) :is(.top, .bottom) ::ng-deep * { pointer-events: none !important; }
    @media (prefers-reduced-motion: reduce) { .top, .bottom, .shade { transition: none !important; } }
    :host(.editable) .body ::ng-deep :is(a, button, input, textarea, select, [role="button"], [tabindex], ui-button, ui-icon-button, ui-editable-text) {
      pointer-events: auto;
    }
  `,
})
export class UiCoverHero {
  /** Cover picture URL. Null, empty, or a failed load renders the page background. */
  readonly src = input<string | null | undefined>(null);
  /** Minimum height in px. Null uses 272px, or 320px at viewport widths of 900px and above. */
  readonly minHeight = input<number | null>(null);
  /** Fade the lower edge into the page background. */
  readonly fadeBottom = input(true);
  /** Darken the cover behind the top controls, enough for them to read on a white picture. */
  readonly scrimTop = input(true);
  /** Darken the cover behind the title and metadata, enough for them to read on a white picture. */
  readonly scrimStart = input(true);
  /** Change/remove actions. A non-empty list makes the cover interactive. */
  readonly coverMenu = input<readonly UiMenuItem[]>([]);
  /** Accessible name for an interactive cover, e.g. `Change cover image`. */
  readonly coverActionLabel = input('Change cover image');
  /** The selected cover action. */
  readonly coverMenuSelect = output<UiMenuItem>();
  /** Saved focal point for the cover image (CSS object-position percentages). */
  readonly position = input<UiRepositionPosition>({ x: 50, y: 50 });
  /** Put the cover into its in-place reposition mode. */
  readonly repositionable = input(false);
  readonly positionSave = output<UiRepositionPosition>();
  readonly repositionCancel = output<void>();

  protected readonly broken = signal(false);
  protected readonly hasImage = computed(() => !!this.src() && !this.broken());
  protected readonly editable = computed(() => this.coverMenu().length > 0);

  constructor() {
    effect(() => {
      this.src();
      untracked(() => this.broken.set(false));
    });
  }
}
