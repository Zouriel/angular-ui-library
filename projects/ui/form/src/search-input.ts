import { Component, ElementRef, forwardRef, inject, input, output, signal, computed, viewChild, effect, untracked } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Search01Icon from '@hugeicons/core-free-icons/Search01Icon';
import FileSearchIcon from '@hugeicons/core-free-icons/FileSearchIcon';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import { UI_CONFIG, type UiSize, injectUiStrings, uiFormatString } from '@zouriel/ui';

/**
 * One suggestion under a `ui-search-input`. `hint: true` marks a different kind of row the app
 * worked out from what was typed, e.g. "This looks like a reference number: track it", drawn
 * first with its own icon.
 */
export interface UiSearchSuggestion {
  /** Stable id (also the option's DOM id suffix). */
  id: string;
  label: string;
  /** A second, muted line. */
  description?: string;
  /** Where the row leads, if it is a link. The app still gets `suggestionSelect`. */
  href?: string;
  hint?: boolean;
}

let searchSeq = 0;

/**
 * `ui-search-input` — search field with icon and clear button (CVA).
 *
 * Suggestions (0.118.0): give `suggestions` and the field becomes an ARIA combobox with a listbox
 * under it: Arrow keys move through the rows, Enter picks the active one (`suggestionSelect`),
 * Escape closes the list, and the number of rows is announced. Enter with no active row emits
 * `search` with the text, as does the optional submit button (`submit`, labelled by
 * `submitLabel` or the library's "Search"). Rows that arrive after a search open the list by
 * themselves (0.132.0), so a server search needs no search-as-you-type.
 */
@Component({
  selector: 'ui-search-input',
  imports: [HugeiconsIconComponent, CdkOverlayOrigin, CdkConnectedOverlay],
  template: `
    <div class="wrap" cdkOverlayOrigin #origin="cdkOverlayOrigin" #wrap [class.no-radius]="!radius()" [class.has-submit]="submit()" [attr.data-size]="size()">
      <span class="icon" aria-hidden="true">
        <hugeicons-icon [icon]="searchIcon" [size]="16" [strokeWidth]="1.8" />
      </span>
      <input
        #inp
        class="ui-search"
        type="search"
        [attr.role]="hasList() ? 'combobox' : 'searchbox'"
        [attr.aria-label]="label() || null"
        [attr.aria-autocomplete]="hasList() ? 'list' : null"
        [attr.aria-expanded]="hasList() ? open() : null"
        [attr.aria-controls]="hasList() ? listId : null"
        [attr.aria-activedescendant]="open() && active() >= 0 ? optionId(active()) : null"
        [attr.placeholder]="placeholderText()"
        [value]="value()"
        [disabled]="disabled()"
        (input)="handleInput($event)"
        (keydown)="onKey($event)"
        (focus)="focused.set(true)"
        (blur)="onBlur($event)" />
      @if (value()) {
        <button type="button" class="clear" [attr.aria-label]="strings.clearSearch" [disabled]="disabled()" (click)="clear(inp)"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      }
      @if (submit()) {
        <button type="button" class="submit" [disabled]="disabled()" (mousedown)="$event.preventDefault()" (blur)="onBlur($event)" (click)="emitSearch()">{{ submitLabel() || strings.searchSubmit }}</button>
      }
    </div>
    @if (hasList()) {
      <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open()"
        [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayWidth]="listWidth()" [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8">
      <ul class="list" role="listbox" [id]="listId" [attr.aria-label]="label() || null">
        @for (s of suggestions(); track s.id; let i = $index) {
          <li role="option" class="option" [id]="optionId(i)" [class.hint]="s.hint" [class.active]="i === active()"
              [attr.aria-selected]="i === active()" (mousedown)="$event.preventDefault()" (click)="pick(i)">
            <span class="opt-icon" aria-hidden="true"><hugeicons-icon [icon]="s.hint ? hintIcon : rowIcon" [size]="16" [strokeWidth]="1.8" /></span>
            <span class="opt-text"><span class="opt-label">{{ s.label }}</span>
              @if (s.description) { <span class="opt-desc">{{ s.description }}</span> }</span>
          </li>
        }
      </ul>
      </ng-template>
      <span class="sr-only" aria-live="polite">{{ open() ? countText() : '' }}</span>
    }
  `,
  styles: `
    :host { display: block; position: relative; }
    .wrap { display: flex; align-items: center; gap: var(--ui-space-2); box-sizing: border-box; height: var(--ui-field-size); padding: 0 var(--ui-space-1) 0 var(--ui-space-3);
      border: var(--ui-control-border-width) solid var(--ui-control-border); border-radius: var(--ui-search-radius); background: var(--ui-color-surface);
      transition: border-color var(--ui-motion-base) var(--ui-ease-standard), box-shadow var(--ui-motion-base) var(--ui-ease-standard); }
    .wrap:focus-within { border-color: var(--ui-color-primary); box-shadow: var(--ui-focus-ring); }
    .wrap:has(.ui-search:disabled) { opacity: .5; cursor: not-allowed; }
    .wrap.no-radius { border-radius: 0; }
    .icon { display: inline-flex; flex: none; color: var(--ui-color-text-muted); }
    .ui-search { flex: 1; min-width: 0; height: 100%; padding: 0; border: none; background: transparent;
      color: var(--ui-color-text); font-family: var(--ui-font-default); font-size: var(--ui-font-size-md); outline: none; }
    .ui-search::-webkit-search-cancel-button { display: none; }
    .ui-search::placeholder { color: var(--ui-color-text-muted); }
    .ui-search:disabled { cursor: not-allowed; }
    .wrap[data-size="sm"] { height: var(--ui-size-sm); padding-inline-start: var(--ui-space-2); }
    .wrap[data-size="sm"] .ui-search { font-size: var(--ui-font-size-sm); }
    .wrap[data-size="lg"] { height: var(--ui-size-lg); }
    .wrap[data-size="lg"] .ui-search { font-size: var(--ui-font-size-lg); }
    .clear { display: grid; place-items: center; flex: none; width: 20px; height: 20px; padding: 0; border: none; border-radius: var(--ui-radius-pill);
      background: transparent; color: var(--ui-color-text-muted); cursor: pointer; font: inherit;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard), color var(--ui-motion-fast) var(--ui-ease-standard); }
    .clear:hover:not(:disabled) { color: var(--ui-color-text); background: var(--ui-color-surface-hover); }
    .clear:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }

    /* Submit button inside the field, at the inline end. */
    .wrap.has-submit { padding-inline-end: var(--ui-space-1); }
    .submit { flex: none; height: calc(100% - 2 * var(--ui-space-1)); padding: 0 var(--ui-space-4); border: 0; border-radius: var(--ui-button-radius);
      background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); --ui-color-icon: currentColor; font: inherit; font-weight: 600; cursor: pointer; }
    .submit:hover:not(:disabled) { background: var(--ui-color-primary-hover); }
    .submit:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }

    /* Suggestions: a listbox under the field. */
    /* In the CDK overlay, so a hero's overflow or a panel over it never clips or covers the list. */
    .list { box-sizing: border-box; width: 100%; margin: var(--ui-space-1) 0; padding: var(--ui-space-1); list-style: none; max-height: 320px; overflow-y: auto;
      background: var(--ui-color-surface-raised); color: var(--ui-color-text); border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius); box-shadow: var(--ui-shadow-3); font-family: var(--ui-font-default); }
    .option { display: flex; align-items: flex-start; gap: var(--ui-space-3); padding: var(--ui-space-2) var(--ui-space-3);
      border-radius: var(--ui-radius-sm); cursor: pointer; min-height: var(--ui-size-touch); box-sizing: border-box; }
    .option.active, .option:hover { background: var(--ui-color-selected); }
    .opt-icon { display: inline-flex; flex: none; margin-block-start: 3px; color: var(--ui-color-text-muted); }
    .option.hint .opt-icon { color: var(--ui-color-primary); }
    .opt-text { display: flex; flex-direction: column; min-width: 0; }
    .opt-label { font-weight: 600; }
    .opt-desc { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiSearchInput), multi: true }],
})
export class UiSearchInput implements ControlValueAccessor {
  protected readonly strings = injectUiStrings();
  protected readonly searchIcon = Search01Icon;
  protected readonly hintIcon = FileSearchIcon;
  protected readonly rowIcon = ArrowRight01Icon;
  protected readonly listId = `ui-search-list-${++searchSeq}`;
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
  ];
  private readonly wrapEl = viewChild<ElementRef<HTMLElement>>('wrap');
  /** The list is as wide as the field. */
  protected readonly listWidth = computed(() => (this.open() ? this.wrapEl()?.nativeElement.offsetWidth || 320 : 320));

  private config = inject(UI_CONFIG);
  /** Default: the built-in `searchPlaceholder` (Search…), which follows the app's language. */
  placeholder = input<string | undefined>(undefined);
  protected readonly placeholderText = computed(() => this.placeholder() ?? this.strings.searchPlaceholder);
  /** Accessible name for the text field, when no ui-form-field label names it (e.g. a toolbar search). */
  label = input<string>();
  size = input<UiSize>('md');
  radius = input<boolean>(this.config.radius);
  /** Suggestions to list under the field; the app filters them as `value` changes. */
  suggestions = input<readonly UiSearchSuggestion[]>([]);
  /** Show a submit button inside the field. */
  submit = input(false);
  /** The submit button's text (default: the library's "Search"). */
  submitLabel = input<string>();
  /** A suggestion was picked (click, or Enter on the active row). */
  readonly suggestionSelect = output<UiSearchSuggestion>();
  /** The text was submitted (Enter with no active row, or the submit button). */
  readonly search = output<string>();

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly focused = signal(false);
  protected readonly dismissed = signal(false);
  protected readonly active = signal(-1);
  protected readonly hasList = computed(() => this.suggestions().length > 0);
  protected readonly open = computed(() => this.hasList() && this.focused() && !this.dismissed() && this.value().length > 0);
  protected readonly countText = computed(() => uiFormatString(this.strings.searchSuggestionCount, { count: this.suggestions().length }));
  /** A search was submitted and its answers may still come. */
  private awaiting = false;

  constructor() {
    effect(() => {
      const n = this.suggestions().length;
      untracked(() => n && this.answered());
    });
  }

  /** Rows arrived: after a search they open, with the field focused so its keys work. */
  private answered(): void {
    if (!this.awaiting) return;
    this.awaiting = false;
    const wrap = this.wrapEl()?.nativeElement;
    if (!this.focused() && wrap?.contains(wrap.ownerDocument.activeElement)) this.nativeField()?.nativeElement.focus();
    this.active.set(-1);
    this.dismissed.set(false);
  }

  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  /** The model goes into the native control at once when they differ (0.46.1): the [value] binding alone
   *  skipped a '' written straight after typing (it matched the last value it had written). */
  writeValue(v: string): void {
    this.value.set(v ?? '');
    const el = this.nativeField()?.nativeElement;
    if (el && el.value !== this.value()) el.value = this.value();
  }
  private readonly nativeField = viewChild<ElementRef<HTMLInputElement>>('inp');
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected optionId(i: number): string { return `${this.listId}-${this.suggestions()[i]?.id ?? i}`; }

  protected handleInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.value.set(v);
    this.dismissed.set(false);
    this.active.set(-1);
    this.onChange(v);
  }
  protected onBlur(e: FocusEvent): void {
    this.focused.set(false);
    // From the field to its own button is still searching; anywhere else, late answers stay shut.
    if (!this.wrapEl()?.nativeElement.contains(e.relatedTarget as Node | null)) this.awaiting = false;
    this.active.set(-1);
    this.onTouched();
  }
  protected onKey(e: KeyboardEvent): void {
    const n = this.suggestions().length;
    if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.dismissed.set(false);
      this.active.set((this.active() + 1) % n);
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.dismissed.set(false);
      this.active.set(this.active() <= 0 ? n - 1 : this.active() - 1);
    } else if (e.key === 'Escape' && (this.open() || this.awaiting)) {
      e.preventDefault();
      this.awaiting = false;
      this.dismissed.set(true);
      this.active.set(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (this.open() && this.active() >= 0) this.pick(this.active());
      else this.emitSearch();
    }
  }
  protected pick(i: number): void {
    const s = this.suggestions()[i];
    if (!s) return;
    this.awaiting = false;
    this.dismissed.set(true);
    this.active.set(-1);
    this.suggestionSelect.emit(s);
  }
  protected emitSearch(): void {
    this.dismissed.set(true);
    this.awaiting = true;
    this.search.emit(this.value());
  }
  /** Clears and puts focus back in the field (the clear button itself disappears). */
  protected clear(field: HTMLInputElement): void {
    this.value.set('');
    field.value = '';
    this.onChange('');
    field.focus();
  }
}
