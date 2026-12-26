import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Image01Icon from '@hugeicons/core-free-icons/Image01Icon';
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon';
import { UiSpinner } from '@zouriel/ui/spinner';
import { injectUiStrings, uiFormatString } from '@zouriel/ui';

export interface UiImagePickerItem {
  id: string;
  /** The thumbnail. */
  src: string;
  /** `src` is a video (0.130.1): the tile shows its first frame, muted and still. */
  video?: boolean;
  /** Accessible name, tooltip and (with `captions`) the caption. */
  label: string;
  /** A short tag in the corner, such as "Moves". */
  badge?: string;
  disabled?: boolean;
  /** Why it's disabled (shown on the tile, and read out), or anything more to say on hover. */
  hint?: string;
  /** Still being made (0.146.0): a spinner stands where the picture will appear. It can't be picked; the others can. `src` may be empty. */
  pending?: boolean;
}

/**
 * `ui-image-picker` — a grid of image tiles to choose from: search results, stock art, uploads.
 *
 * Tap or Enter picks (`pick`). One tile can show as busy while its choice is being fetched. When
 * `hasMore` is on, scrolling near the end asks for the next page (`more`) — there is no "Load more"
 * button to reach for with a thumb. Thumbnails that fail to load show the label on a plain tile rather
 * than a broken-image glyph. Tiles sit on a faint checkerboard so white or transparent art is visible.
 *
 * With `dragType` set, tiles can be dragged: the item's `id` is the drag data under that type.
 */
@Component({
  selector: 'ui-image-picker',
  imports: [HugeiconsIconComponent, UiSpinner],
  template: `
    <div class="grid" role="list" [style.--ui-image-picker-min]="minThumb()">
      @for (item of items(); track item.id) {
        <div role="listitem" class="cell">
          <button type="button" class="tile" [class.busy]="busyId() === item.id" [class.selected]="selectedId() === item.id" [class.pending]="item.pending" [class.has-reason]="item.disabled && item.hint" [disabled]="item.disabled || item.pending || (busyId() !== null && busyId() !== item.id)"
            [attr.aria-label]="item.disabled && item.hint ? item.label + ', ' + item.hint : item.label" [attr.aria-busy]="busyId() === item.id || !!item.pending" [attr.aria-pressed]="selectedId() === null ? null : selectedId() === item.id" [attr.title]="item.hint || item.label"
            [attr.draggable]="dragType() && !item.disabled && !item.pending ? 'true' : null" (dragstart)="onDragStart($event, item)" (click)="pick.emit(item)">
            @if (item.pending) {
              <span class="wait"><ui-spinner size="sm" [label]="item.label" /></span>
            } @else if (!broken().has(item.id)) {
              @if (item.video) {
                <video [src]="item.src" [muted]="true" playsinline preload="metadata" aria-hidden="true" tabindex="-1" draggable="false" (error)="markBroken(item.id)"></video>
              } @else {
                <img [src]="item.src" alt="" loading="lazy" decoding="async" draggable="false" (error)="markBroken(item.id)" />
              }
            } @else {
              <span class="fallback"><hugeicons-icon [icon]="imageIcon" [size]="22" [strokeWidth]="1.6" aria-hidden="true" /><span>{{ item.label }}</span></span>
            }
            @if (item.badge) { <span class="badge">{{ item.badge }}</span> }
            @if (selectedId() === item.id) { <span class="selected-mark" aria-hidden="true"><hugeicons-icon [icon]="selectedIcon" [size]="14" [strokeWidth]="2" /></span> }
            @if (item.disabled && item.hint) { <span class="reason" aria-hidden="true">{{ item.hint }}</span> }
            @if (busyId() === item.id) { <span class="veil"><ui-spinner size="sm" [label]="format(strings.adding, { label: item.label })" /></span> }
          </button>
          @if (captions()) { <span class="caption" aria-hidden="true">{{ item.label }}</span> }
        </div>
      }
    </div>
    @if (loading()) {
      <div class="status"><ui-spinner size="sm" [label]="strings.loading" /></div>
    } @else if (!items().length && emptyText()) {
      <p class="status empty">{{ emptyText() }}</p>
    }
    <div #sentinel class="sentinel" aria-hidden="true"></div>
  `,
  styles: `
    :host { display: block; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--ui-image-picker-min, 96px), 1fr)); gap: var(--ui-space-2); }
    .cell { display: flex; flex-direction: column; gap: var(--ui-space-1); min-width: 0; }
    .tile { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: var(--ui-space-2); cursor: pointer; overflow: hidden; font: inherit;
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius);
      background-color: var(--ui-color-surface);
      background-image: linear-gradient(45deg, var(--ui-color-surface-subtle) 25%, transparent 25%, transparent 75%, var(--ui-color-surface-subtle) 75%),
        linear-gradient(45deg, var(--ui-color-surface-subtle) 25%, transparent 25%, transparent 75%, var(--ui-color-surface-subtle) 75%);
      background-size: 16px 16px; background-position: 0 0, 8px 8px;
      transition: border-color var(--ui-motion-base) var(--ui-ease-standard), transform var(--ui-motion-fast) var(--ui-ease-standard); }
    .tile:hover:not(:disabled) { border-color: var(--ui-color-primary); }
    .tile.selected { box-shadow: 0 0 0 2px var(--ui-color-primary); }
    .tile:active:not(:disabled) { transform: scale(var(--ui-scale-press)); }
    .tile:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .tile:disabled { cursor: not-allowed; opacity: .5; }
    .tile.busy { opacity: 1; border-color: var(--ui-color-primary); }
    .tile.pending { opacity: 1; cursor: default; background-image: none; background-color: var(--ui-color-surface-subtle); }
    .wait { display: grid; place-items: center; height: 100%; }
    /* A disabled tile with a reason says why on the tile itself (a title tooltip never shows on
       touch): the art dims, the reason sits on a strip along the bottom at full strength. */
    .tile.has-reason { opacity: 1; }
    .tile.has-reason img, .tile.has-reason video, .tile.has-reason .fallback { opacity: .45; }
    .reason { position: absolute; inset-inline: 0; bottom: 0; padding: 2px var(--ui-space-1);
      background: color-mix(in srgb, var(--ui-color-surface-raised) 88%, transparent); color: var(--ui-color-text);
      font-family: var(--ui-font-default); font-size: 11px; font-weight: 500; line-height: 16px; text-align: center;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
    .tile img, .tile video { width: 100%; height: 100%; object-fit: contain; display: block; pointer-events: none; }
    .fallback { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--ui-space-1); height: 100%;
      color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); line-height: 1.2; text-align: center; overflow: hidden; }
    .fallback span { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .badge { position: absolute; top: var(--ui-space-1); inset-inline-end: var(--ui-space-1); padding: 0 var(--ui-space-1); border-radius: var(--ui-radius-pill);
      background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor;
      font-family: var(--ui-font-default); font-size: 11px; font-weight: 600; line-height: 16px; }
    .veil { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      background: color-mix(in srgb, var(--ui-color-surface) 60%, transparent); }
    .caption { font-size: var(--ui-font-size-sm); line-height: 1.35; color: var(--ui-color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .selected-mark { position: absolute; top: var(--ui-space-1); inset-inline-start: var(--ui-space-1); display: grid; place-items: center; width: var(--ui-space-5); height: var(--ui-space-5); border-radius: var(--ui-radius-pill); background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor; }
    .status { display: flex; justify-content: center; padding: var(--ui-space-3); margin: 0; }
    .empty { color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); text-align: center; }
    .sentinel { height: 1px; }
  `,
})
export class UiImagePicker {
  protected readonly strings = injectUiStrings();
  protected readonly format = uiFormatString;
  private readonly destroyRef = inject(DestroyRef);

  items = input<UiImagePickerItem[]>([]);
  /** The tile being fetched; the others wait while it is. */
  busyId = input<string | null>(null);
  /** A page is being loaded. */
  loading = input(false);
  /** There's another page: reaching the end asks for it with `more`. */
  hasMore = input(false);
  minThumb = input('96px');
  captions = input(false);
  selectedId = input<string | null>(null);
  /** Shown when there are no items and nothing is loading. */
  emptyText = input('');
  /** A MIME-like type for drag data (the item's id); tiles aren't draggable without one. */
  dragType = input<string | null>(null);

  readonly pick = output<UiImagePickerItem>();
  readonly more = output<void>();

  protected readonly imageIcon = Image01Icon;
  protected readonly selectedIcon = Tick02Icon;
  protected readonly broken = signal(new Set<string>());
  private readonly sentinel = viewChild.required<ElementRef<HTMLElement>>('sentinel');
  private observer: IntersectionObserver | null = null;

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      this.observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting) && this.hasMore() && !this.loading() && this.items().length) this.more.emit();
      }, { rootMargin: '240px' });
      this.observer.observe(this.sentinel().nativeElement);
      this.destroyRef.onDestroy(() => this.observer?.disconnect());
    });
    // An observer only reports changes, so a page that loaded without pushing the end out of view would
    // never ask for the next one. Observing afresh reports where the end is now.
    effect(() => {
      this.items();
      if (this.loading() || !this.observer) return;
      requestAnimationFrame(() => {
        const el = this.sentinel().nativeElement;
        this.observer?.unobserve(el);
        this.observer?.observe(el);
      });
    });
  }

  protected markBroken(id: string): void {
    this.broken.update((s) => new Set(s).add(id));
  }

  protected onDragStart(e: DragEvent, item: UiImagePickerItem): void {
    const type = this.dragType();
    if (!type || item.disabled || item.pending || !e.dataTransfer) return;
    e.dataTransfer.setData(type, item.id);
    e.dataTransfer.effectAllowed = 'copy';
  }
}
