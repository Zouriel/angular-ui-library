import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import HelpCircleIcon from '@hugeicons/core-free-icons/HelpCircleIcon';
import TextFontIcon from '@hugeicons/core-free-icons/TextFontIcon';
import VolumeHighIcon from '@hugeicons/core-free-icons/VolumeHighIcon';
import VolumeOffIcon from '@hugeicons/core-free-icons/VolumeOffIcon';
import { injectUiStrings, UiDirectionService, uiLogicalKey } from '@zouriel/ui';
import { UiScrollFade } from '@zouriel/ui/behaviors';
import { UiLanguageSwitch, type UiLanguage } from '@zouriel/ui/navigation';
import { UiAssistanceService } from './assistance.service';
import { UiReadAloudService } from './read-aloud.service';

export type UiAssistanceControl = 'textSize' | 'language' | 'readAloud' | 'help';

/**
 * `ui-assistance-bar` — accessibility and help toolbar (`role="toolbar"` with arrow-key navigation):
 * text size (cycles default/large/larger), language switch, read aloud (hidden when no voice exists
 * for the page language), and get help. Scrolls sideways under 600px with `uiScrollFade` while
 * keeping every control label visible.
 *
 * `position="bottom"`: a small bar pinned to the bottom of the screen (above the phone's home bar).
 * It reserves its height as page padding and scroll padding, so it never hides the end of the page
 * or the focused element (a field focused under it is scrolled into view), and under 600px the
 * buttons show icons only, their words kept as accessible names.
 *
 * `[assistance-notice]` (0.130.3) puts a notice (an alert strip) above the buttons, inside the pinned bar.
 * `revealAfterScroll` (0.130.3, pinned only): the bar stays off the bottom edge, hidden from everyone (not focusable,
 * not read), until the page has scrolled that many pixels, then slides up; scrolled back to the top it hides again.
 * For a page that opens on a full-screen picture. It sets `--ui-assistance-bar-reveals: 1` on the root, so a
 * full-screen hero does not leave room for it.
 */
@Component({
  selector: 'ui-assistance-bar',
  host: {
    '[attr.data-position]': 'position()',
    '[class.concealed]': 'concealed()',
    '[attr.aria-hidden]': "concealed() ? 'true' : null",
  },
  imports: [HugeiconsIconComponent, UiScrollFade, UiLanguageSwitch],
  template: `
    <div class="notice"><ng-content select="[assistance-notice]" /></div>
    <div
      #toolbar
      class="bar"
      role="toolbar"
      [attr.aria-label]="labelText()"
      uiScrollFade
      (keydown)="onKey($event)">
      @for (ctrl of controls(); track ctrl) {
        @switch (ctrl) {
          @case ('textSize') {
            <button
              type="button"
              class="ctrl"
              data-ctrl="textSize"
              [attr.aria-pressed]="assistance.textSize() !== 'default'"
              (click)="assistance.cycleTextSize()">
              <hugeicons-icon aria-hidden="true" [icon]="textIcon" [size]="16" [strokeWidth]="1.8" />
              <span class="ctrl-label">{{ strings.textSize }}: {{ textSizeLabel() }}</span>
            </button>
          }
          @case ('language') {
            @if (languages().length) {
              <div class="lang-wrap" data-ctrl="language">
                <ui-language-switch
                  [languages]="languages()"
                  appearance="link"
                  (valueChange)="onLanguageChange($event)" />
              </div>
            }
          }
          @case ('readAloud') {
            @if (canSpeakPage()) {
              <button
                type="button"
                class="ctrl"
                data-ctrl="readAloud"
                [attr.aria-pressed]="readAloud.speaking()"
                (click)="toggleReadAloud()">
                <hugeicons-icon aria-hidden="true" [icon]="readAloud.speaking() ? stopIcon : speakIcon" [size]="16" [strokeWidth]="1.8" />
                <span class="ctrl-label">{{ readAloud.speaking() ? strings.stopReading : strings.readPageAloud }}</span>
              </button>
            }
          }
          @case ('help') {
            <button
              type="button"
              class="ctrl"
              data-ctrl="help"
              (click)="help.emit()">
              <hugeicons-icon aria-hidden="true" [icon]="helpIcon" [size]="16" [strokeWidth]="1.8" />
              <span class="ctrl-label">{{ strings.getHelp }}</span>
            </button>
          }
        }
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      background: var(--ui-color-surface-subtle);
      color: var(--ui-color-text);
      border-bottom: 1px solid var(--ui-color-border);
      font-family: var(--ui-font-default);
    }
    .bar {
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
      min-height: var(--ui-assistance-bar-height, 44px);
      padding-inline: var(--ui-space-4);
      overflow-x: auto;
      scrollbar-width: none;
      box-sizing: border-box;
    }
    .bar::-webkit-scrollbar { display: none; }

    .ctrl {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: var(--ui-space-2);
      height: var(--ui-size-sm);
      padding: 0 var(--ui-space-3);
      background: transparent;
      border: 1px solid transparent;
      border-radius: var(--ui-button-radius, var(--ui-radius));
      color: var(--ui-color-text-secondary);
      font: inherit;
      font-size: var(--ui-font-size-sm);
      font-weight: var(--ui-font-weight-control);
      white-space: nowrap;
      cursor: pointer;
      transition: background var(--ui-motion-fast) var(--ui-ease-standard), color var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .ctrl:hover {
      background: var(--ui-color-surface-hover);
      color: var(--ui-color-text);
    }
    .ctrl[aria-pressed='true'] {
      background: var(--ui-color-selected);
      color: var(--ui-color-text);
    }
    .ctrl:focus-visible {
      outline: none;
      box-shadow: var(--ui-focus-ring);
    }
    .lang-wrap {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
    }

    @media (pointer: coarse) {
      .ctrl { min-height: var(--ui-size-touch); }
    }
    @media (prefers-reduced-motion: reduce) {
      .ctrl { transition: none; }
    }

    :host([data-position="bottom"]) {
      position: fixed;
      inset-inline: 0;
      bottom: 0;
      z-index: var(--ui-z-docked);
      border-bottom: 0;
      border-top: 1px solid var(--ui-color-border);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      box-shadow: var(--ui-shadow-1);
    }
    :host([data-position="bottom"]) .bar {
      min-height: 40px;
      justify-content: center;
      gap: var(--ui-space-1);
      padding-inline: max(var(--ui-space-2), env(safe-area-inset-left, 0px)) max(var(--ui-space-2), env(safe-area-inset-right, 0px));
    }
    @media (max-width: 599px) {
      :host([data-position="bottom"]) .bar { justify-content: space-around; }
      :host([data-position="bottom"]) .ctrl-label {
        position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap;
      }
      :host([data-position="bottom"]) .ctrl { padding: 0 var(--ui-space-3); min-width: var(--ui-size-touch); justify-content: center; }
    }
    .notice:empty { display: none; }
    /* Out of sight below the bottom edge until the page scrolls (revealAfterScroll). */
    :host([data-position="bottom"]) { transition: transform var(--ui-motion-base) var(--ui-ease-standard), visibility 0s; }
    :host([data-position="bottom"].concealed) {
      transform: translateY(100%); visibility: hidden;
      transition: transform var(--ui-motion-base) var(--ui-ease-standard), visibility 0s var(--ui-motion-base);
    }
    @media (prefers-reduced-motion: reduce) { :host([data-position="bottom"]), :host([data-position="bottom"].concealed) { transition: none; } }
    @media print { :host([data-position="bottom"]) { display: none; } }
  `,
})
export class UiAssistanceBar {
  protected readonly strings = injectUiStrings();
  protected readonly assistance = inject(UiAssistanceService);
  protected readonly readAloud = inject(UiReadAloudService);
  private readonly direction = inject(UiDirectionService);
  private readonly doc = inject(DOCUMENT);

  controls = input<UiAssistanceControl[]>(['textSize', 'language', 'readAloud', 'help']);
  languages = input<UiLanguage[]>([]);
  readTarget = input<HTMLElement | string>('main');
  label = input<string | undefined>(undefined);
  /** `top` (default): a strip in the page flow. `bottom`: pinned to the bottom of the screen. */
  position = input<'top' | 'bottom'>('top');
  /** Pinned only: hide the bar until the page has scrolled this many pixels; null (default) always shows it. */
  revealAfterScroll = input<number | null>(null);
  private readonly scrolledPast = signal(false);
  /** The pinned bar's measured height, or null when it is not pinned. */
  private readonly height = signal<string | null>(null);
  protected readonly concealed = computed(() => this.position() === 'bottom' && this.revealAfterScroll() !== null && !this.scrolledPast());

  help = output<void>();
  languageChange = output<string>();

  protected readonly textIcon = TextFontIcon;
  protected readonly speakIcon = VolumeHighIcon;
  protected readonly stopIcon = VolumeOffIcon;
  protected readonly helpIcon = HelpCircleIcon;

  private readonly toolbarRef = viewChild.required<ElementRef<HTMLElement>>('toolbar');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // The effect's cleanup runs on a position change and when the bar is destroyed.
    effect((onCleanup) => {
      if (this.position() !== 'bottom') return;
      onCleanup(this.reserveSpace());
    });
    // Other floating controls (the chat launcher) sit above the pinned bar, not over it; while the bar waits for
    // scrolling it takes no room, so they sit at the bottom of the screen.
    effect(() => {
      const height = this.height();
      const root = this.doc.documentElement;
      if (height === null) root.style.removeProperty('--ui-assistance-bar-height');
      else root.style.setProperty('--ui-assistance-bar-height', this.concealed() ? '0px' : height);
    });
    effect((onCleanup) => {
      const threshold = this.revealAfterScroll();
      const view = this.doc.defaultView;
      if (this.position() !== 'bottom' || threshold === null || !view) return;
      const root = this.doc.documentElement;
      root.style.setProperty('--ui-assistance-bar-reveals', '1');
      const check = () => this.scrolledPast.set(view.scrollY > threshold);
      check();
      view.addEventListener('scroll', check, { passive: true });
      onCleanup(() => {
        view.removeEventListener('scroll', check);
        root.style.removeProperty('--ui-assistance-bar-reveals');
      });
    });
  }

  /**
   * While pinned: the page keeps the bar's height free at its end (body padding) and when scrolling to
   * an element (scroll padding), and a focused element that ends up under the bar is scrolled clear.
   */
  private reserveSpace(): () => void {
    const view = this.doc.defaultView;
    const root = this.doc.documentElement;
    const body = this.doc.body;
    const hostEl = this.host.nativeElement;
    const before = { padding: body.style.paddingBottom, scroll: root.style.scrollPaddingBottom };
    const apply = () => {
      const height = `${Math.ceil(hostEl.getBoundingClientRect().height)}px`;
      body.style.paddingBottom = height;
      root.style.scrollPaddingBottom = height;
      this.height.set(height);
    };
    apply();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    resize?.observe(hostEl);
    // A press focuses what was pressed (or a `main tabindex="-1"` around it): what the person points at is in view,
    // and scrolling between the press and the release moved the page, so the click landed elsewhere and a
    // checkbox's first press was lost. Only focus that does not come from a press is scrolled clear.
    let pressing = false;
    const onPress = () => (pressing = true);
    const onRelease = () => (pressing = false);
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (pressing || !target || !view || hostEl.contains(target) || typeof target.getBoundingClientRect !== 'function') return;
      const barTop = hostEl.getBoundingClientRect().top;
      const { top, bottom } = target.getBoundingClientRect();
      if (bottom <= barTop) return;
      // An element taller than the room above the bar can never be shown whole: it is only scrolled when its
      // top is hidden.
      if (bottom - top + 16 <= barTop) view.scrollBy({ top: bottom - barTop + 8 });
      else if (top > barTop - 8) view.scrollBy({ top: top - barTop + 8 });
    };
    this.doc.addEventListener('pointerdown', onPress, true);
    this.doc.addEventListener('pointerup', onRelease, true);
    this.doc.addEventListener('pointercancel', onRelease, true);
    this.doc.addEventListener('focusin', onFocus);
    return () => {
      resize?.disconnect();
      this.doc.removeEventListener('pointerdown', onPress, true);
      this.doc.removeEventListener('pointerup', onRelease, true);
      this.doc.removeEventListener('pointercancel', onRelease, true);
      this.doc.removeEventListener('focusin', onFocus);
      body.style.paddingBottom = before.padding;
      root.style.scrollPaddingBottom = before.scroll;
      this.height.set(null);
    };
  }

  protected readonly labelText = computed(() => this.label() ?? this.strings.assistance);

  protected readonly textSizeLabel = computed(() => {
    const size = this.assistance.textSize();
    if (size === 'large') return this.strings.textSizeLarge;
    if (size === 'larger') return this.strings.textSizeLarger;
    return this.strings.textSizeDefault;
  });

  protected readonly canSpeakPage = computed(() => {
    this.direction.dir();
    const lang = this.doc.documentElement?.getAttribute('lang') || 'en';
    return this.readAloud.canSpeak(lang);
  });

  protected toggleReadAloud(): void {
    if (this.readAloud.speaking()) this.readAloud.stop();
    else this.readAloud.speak(this.readTarget());
  }

  protected onLanguageChange(code: string): void {
    this.languageChange.emit(code);
  }

  protected onKey(e: KeyboardEvent): void {
    const key = uiLogicalKey(e);
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;
    const bar = this.toolbarRef().nativeElement;
    const items = Array.from(bar.querySelectorAll<HTMLElement>('button:not(:disabled), [href]'));
    if (!items.length) return;
    const idx = items.indexOf(this.doc.activeElement as HTMLElement);
    if (idx === -1) return;
    e.preventDefault();
    if (key === 'Home') items[0].focus();
    else if (key === 'End') items[items.length - 1].focus();
    else if (key === 'ArrowRight') items[(idx + 1) % items.length].focus();
    else items[(idx - 1 + items.length) % items.length].focus();
  }
}
