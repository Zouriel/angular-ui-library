import {
  Component, DestroyRef, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, output, signal, untracked, viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, type SafeHtml, type SafeResourceUrl } from '@angular/platform-browser';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import FullScreenIcon from '@hugeicons/core-free-icons/FullScreenIcon';
import ArrowShrink02Icon from '@hugeicons/core-free-icons/ArrowShrink02Icon';
import RefreshIcon from '@hugeicons/core-free-icons/RefreshIcon';
import { injectUiStrings } from '@zouriel/ui';
import { UiSpinner } from '@zouriel/ui/spinner';

/** Where a viewer's page is: still arriving, on screen, or not there after `timeout`. */
export type UiHtvsState = 'loading' | 'ready' | 'failed';

/** The address if a page may be opened from it (a web address, an address on this site, or a blob), else null. */
export function uiHtvsAddress(src: string | null | undefined): string | null {
  const s = (src ?? '').trim();
  if (!s) return null;
  try {
    // A base with a scheme of its own: only a relative address keeps it.
    const { protocol } = new URL(s, 'https://htvs.invalid/');
    return protocol === 'https:' || protocol === 'http:' || protocol === 'blob:' ? s : null;
  } catch {
    return null;
  }
}

/**
 * `ui-htvs-viewer` — shows an HTVS (hypertext visual story): a finished, scroll-driven page such as an
 * invitation or an illustrated story, from its address (`src`) or its HTML (`html`).
 *
 * The page is sealed off. It runs its own scripts, but in a sandbox without an origin, so it can't read
 * this site's cookies, storage or sign-in, reach into the page around it or navigate it. `links` lets
 * what the reader taps open in a new tab; without it nothing opens.
 *
 * It fills the space its parent gives, so give the parent a height, and the page scrolls inside it as it
 * does on its own. For a phone preview put it in a `ui-device-frame`. `[interactive]="false"` makes it a
 * picture: nothing in it can be scrolled, tapped or reached with the keyboard.
 *
 * `tell(data)` hands the page a message, and `message` is what the page says back. Both cross the
 * sandbox, so treat what arrives as text from a stranger.
 */
@Component({
  selector: 'ui-htvs-viewer',
  imports: [NgTemplateOutlet, HugeiconsIconComponent, UiSpinner],
  host: {
    class: 'ui-htvs-viewer', '[class.covers]': 'covering()', '[class.still]': '!interactive()',
    '[attr.aria-busy]': "state() === 'loading' ? 'true' : null", '(document:fullscreenchange)': 'fullscreenChanged()',
  },
  template: `
    @if (shown(); as page) {
      <!-- One frame per kind of page: a sandbox can't be changed on a frame that is already there. -->
      @if (links()) {
        @if (page.html !== null) {
          <iframe #frame sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" [title]="title()" [attr.tabindex]="interactive() ? null : -1"
                  [attr.aria-hidden]="interactive() ? null : 'true'" [class.ready]="state() === 'ready'" [srcdoc]="page.html" (load)="arrived()"></iframe>
        } @else {
          <iframe #frame sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" [title]="title()" [attr.tabindex]="interactive() ? null : -1"
                  [attr.aria-hidden]="interactive() ? null : 'true'" [class.ready]="state() === 'ready'" [src]="page.src" (load)="arrived()"></iframe>
        }
      } @else {
        @if (page.html !== null) {
          <iframe #frame sandbox="allow-scripts" referrerpolicy="no-referrer" [title]="title()" [attr.tabindex]="interactive() ? null : -1"
                  [attr.aria-hidden]="interactive() ? null : 'true'" [class.ready]="state() === 'ready'" [srcdoc]="page.html" (load)="arrived()"></iframe>
        } @else {
          <iframe #frame sandbox="allow-scripts" referrerpolicy="no-referrer" [title]="title()" [attr.tabindex]="interactive() ? null : -1"
                  [attr.aria-hidden]="interactive() ? null : 'true'" [class.ready]="state() === 'ready'" [src]="page.src" (load)="arrived()"></iframe>
        }
      }
    }
    @if (state() === 'loading') {
      <div class="over"><ng-container [ngTemplateOutlet]="wait" /></div>
    } @else if (state() === 'failed') {
      <div class="over" role="alert">
        <p>{{ strings.htvsFailed }}</p>
        @if (uses()) {
          <button type="button" class="again" (click)="reload()"><hugeicons-icon [icon]="againIcon" [size]="16" [strokeWidth]="1.8" aria-hidden="true" />{{ strings.tryAgain }}</button>
        }
      </div>
    }
    <ng-template #wait><ng-content select="[htvs-loading]"><ui-spinner size="lg" /></ng-content></ng-template>
    @if (fullscreen()) {
      <button type="button" class="full" [attr.aria-label]="full() ? strings.exitFullscreen : strings.fullscreen" (click)="toggleFullscreen()">
        <hugeicons-icon [icon]="full() ? smallIcon : fullIcon" [size]="18" [strokeWidth]="1.8" aria-hidden="true" />
      </button>
    }
  `,
  styles: `
    :host { position: relative; display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; background: var(--ui-color-bg);
      color: var(--ui-color-text); font-family: var(--ui-font-default); }
    :host(.covers) { position: fixed; inset: 0; z-index: var(--ui-z-modal, 1000); height: 100dvh; }
    :host(:fullscreen) { width: 100vw; height: 100vh; }
    iframe { display: block; width: 100%; height: 100%; border: 0; opacity: 0; transition: opacity var(--ui-motion-base) var(--ui-ease-standard); }
    iframe.ready { opacity: 1; }
    :host(.still) iframe { pointer-events: none; }
    .over { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--ui-space-3);
      padding: var(--ui-space-4); text-align: center; }
    .over p { margin: 0; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); line-height: 1.45; }
    button { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: var(--ui-space-2); min-width: 44px; min-height: 44px;
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface-raised); color: var(--ui-color-text);
      font: inherit; font-size: var(--ui-font-size-sm); cursor: pointer; }
    button:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .again { padding: 0 var(--ui-space-4); }
    .full { position: absolute; z-index: 1; padding: 0; inset-inline-end: calc(var(--ui-space-3) + env(safe-area-inset-right, 0px)); bottom: calc(var(--ui-space-3) + env(safe-area-inset-bottom, 0px));
      box-shadow: var(--ui-shadow-2); }
    hugeicons-icon { color: inherit; }
    @media (prefers-reduced-motion: reduce) { iframe { transition: none; } }
  `,
})
export class UiHtvsViewer {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly strings = injectUiStrings();
  protected readonly fullIcon = FullScreenIcon;
  protected readonly smallIcon = ArrowShrink02Icon;
  protected readonly againIcon = RefreshIcon;

  /** The page's address: http(s), this site's own, or a blob. Anything else shows the failed state. */
  src = input<string | null>(null);
  /** The page's whole HTML, instead of an address. */
  html = input<string | null>(null);
  /** What the page is, for screen readers ("Aisha and Yoosuf's invitation"). */
  title = input.required<string>();
  /** Let what the reader taps in the page open in a new tab. */
  links = input(false, { transform: booleanAttribute });
  /** False makes it a picture of the page: no scrolling, tapping or keyboard. */
  interactive = input(true, { transform: booleanAttribute });
  /** Show the full screen button. */
  fullscreen = input(false, { transform: booleanAttribute });
  /** How long a page may take before it counts as failed, in ms; 0 waits for ever. */
  timeout = input(20_000);

  /** The page is on screen. */
  loaded = output<void>();
  /** The page didn't arrive within `timeout`, or its address isn't one a page can be opened from. */
  failed = output<void>();
  /** Something the page said with `parent.postMessage`. From the page: don't trust it. */
  message = output<unknown>();

  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  private readonly tries = signal(0);
  private readonly where = signal<UiHtvsState>('loading');
  private readonly native = signal(false);
  /** Where there is no Fullscreen API (iPhones), the viewer covers the window instead. */
  protected readonly covering = signal(false);
  protected readonly full = computed(() => this.native() || this.covering());
  /** Whether there is a page to try at all. */
  protected readonly uses = computed(() => this.html() !== null || uiHtvsAddress(this.src()) !== null);

  /** The page as the frame gets it. */
  protected readonly shown = computed<{ html: SafeHtml | null; src: SafeResourceUrl | null } | null>(() => {
    this.tries(); // reload() asks for the same page again
    const html = this.html();
    // Trusted only because of the sandbox: this page never runs with this site's origin.
    if (html !== null) return { html: this.sanitizer.bypassSecurityTrustHtml(html), src: null };
    const address = uiHtvsAddress(this.src());
    return address === null ? null : { html: null, src: this.sanitizer.bypassSecurityTrustResourceUrl(address) };
  });

  /** Where the page is now. */
  readonly state = this.where.asReadonly();

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const page = this.shown();
      const asked = this.src();
      const wait = this.timeout();
      this.links();
      untracked(() => {
        clearTimeout(this.timer);
        this.where.set('loading');
        if (!page) { if (asked) this.fail(); return; }
        if (wait > 0) this.timer = setTimeout(() => this.fail(), wait);
      });
    });
    const heard = (e: MessageEvent) => {
      const w = this.frame()?.nativeElement.contentWindow;
      if (w && e.source === w) this.message.emit(e.data);
    };
    afterNextRender(() => window.addEventListener('message', heard));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      if (typeof window !== 'undefined') window.removeEventListener('message', heard);
    });
  }

  /** Load the page again from the start. */
  reload(): void {
    this.tries.update((n) => n + 1);
  }

  /** Hand the page a message (`window.addEventListener('message', …)` in the page hears it). */
  tell(data: unknown): void {
    // The page has no origin of its own to name; it goes to this frame's window only.
    this.frame()?.nativeElement.contentWindow?.postMessage(data, '*');
  }

  /** Fill the screen, or go back. */
  async toggleFullscreen(): Promise<void> {
    const el = this.host.nativeElement;
    if (this.covering()) return this.covering.set(false);
    if (document.fullscreenElement === el) return document.exitFullscreen();
    try {
      if (!el.requestFullscreen) throw new Error('none');
      await el.requestFullscreen();
    } catch {
      this.covering.set(true);
    }
  }

  protected arrived(): void {
    const el = this.frame()?.nativeElement;
    // A frame put on the page before its address is set reports its empty self first.
    if (!el || !(el.hasAttribute('src') || el.hasAttribute('srcdoc')) || this.where() === 'ready') return;
    clearTimeout(this.timer);
    this.where.set('ready');
    this.loaded.emit();
  }

  protected fullscreenChanged(): void {
    this.native.set(document.fullscreenElement === this.host.nativeElement);
  }

  private fail(): void {
    this.where.set('failed');
    this.failed.emit();
  }
}
