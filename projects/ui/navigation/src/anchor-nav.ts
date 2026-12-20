import { DOCUMENT } from '@angular/common';
import { Component, NgZone, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { injectUiStrings } from '@zouriel/ui';

export interface UiAnchorItem {
  id: string;
  label: string;
}

/**
 * `ui-anchor-nav` — scrollspy navigation: highlights the section in view and scrolls to it on click.
 * The sections are looked up by id once, just after init; sections added later are not watched.
 * `appearance="tabs"`: a horizontal bar of section tabs under a page hero (scrolls sideways on
 * phones, centred from 900px); with `sticky` it stays under the site header while the page scrolls.
 */
@Component({
  selector: 'ui-anchor-nav',
  host: {
    '[attr.data-appearance]': 'appearance()',
    '[attr.data-sticky]': 'sticky() || null',
    '[style.top]': 'sticky() ? stickyTop() : null',
  },
  template: `
    <nav class="an" [attr.aria-label]="label() || strings.onThisPage">
      <ul>
        @for (item of items(); track item.id) {
          <li>
            <button type="button" class="link" [class.active]="item.id === active()"
              [attr.aria-current]="item.id === active() ? 'location' : null" (click)="scrollTo(item.id)">{{ item.label }}</button>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    :host { display: block; }
    ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 2px; border-inline-start: 1px solid var(--ui-color-border); }
    .link { display: block; width: 100%; text-align: start; padding: var(--ui-space-1) var(--ui-space-3);
      background: none; border: none; border-inline-start: 2px solid transparent; margin-inline-start: -1px; cursor: pointer;
      font: inherit; font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); line-height: 1.35; color: var(--ui-color-text-muted);
      transition: color var(--ui-motion-fast) var(--ui-ease-standard); }
    .link:hover { color: var(--ui-color-text); }
    @media (pointer: coarse) { .link { min-height: var(--ui-size-touch); } }
    .link.active { color: var(--ui-color-primary); border-inline-start-color: var(--ui-color-primary); }
    .link:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }

    :host([data-appearance="tabs"]) { background: var(--ui-color-bg); border-bottom: 1px solid var(--ui-color-border); }
    :host([data-sticky]) { position: sticky; z-index: var(--ui-z-docked); }
    :host([data-appearance="tabs"]) .an { max-width: var(--ui-page-max-width); margin-inline: auto; padding-inline: var(--ui-page-gutter); }
    :host([data-appearance="tabs"]) ul {
      flex-direction: row; gap: var(--ui-space-1); border-inline-start: 0;
      overflow-x: auto; scrollbar-width: none;
    }
    :host([data-appearance="tabs"]) ul::-webkit-scrollbar { display: none; }
    @media (min-width: 900px) { :host([data-appearance="tabs"]) ul { justify-content: center; gap: var(--ui-space-5); } }
    :host([data-appearance="tabs"]) .link {
      display: inline-flex; align-items: center; width: auto; min-height: 52px; padding: 0 var(--ui-space-2);
      margin: 0; border-inline-start: 0; border-bottom: 2px solid transparent; white-space: nowrap;
      font-weight: 500; color: var(--ui-color-text);
    }
    :host([data-appearance="tabs"]) .link:hover { border-bottom-color: var(--ui-color-border-strong); }
    :host([data-appearance="tabs"]) .link.active { color: var(--ui-color-text); border-bottom-color: var(--ui-color-text); }
    :host([data-appearance="tabs"]) .link:focus-visible { box-shadow: inset 0 0 0 2px var(--ui-color-border-focus); }
  `,
})
export class UiAnchorNav implements OnInit, OnDestroy {
  protected readonly strings = injectUiStrings();
  private doc = inject(DOCUMENT);
  private zone = inject(NgZone);
  items = input<UiAnchorItem[]>([]);
  /** `list` (default): a vertical rail beside the content. `tabs`: a horizontal tab bar under a hero. */
  appearance = input<'list' | 'tabs'>('list');
  /** Stay at `stickyTop` while the page scrolls (under the site header). */
  sticky = input(false);
  /** Where the sticky bar stops (a CSS length; the site header's height by default). */
  stickyTop = input('var(--ui-navbar-height)');
  /** Accessible name of the nav ("On this page" in the current language by default). */
  label = input('');
  /**
   * Height in px of a fixed header above the content: a section only counts as in view below it.
   * Read once at init. It does not change where a click scrolls to; give the sections a matching
   * `scroll-margin-top` for that.
   */
  offset = input(80);
  protected readonly active = signal<string>('');
  private observer?: IntersectionObserver;
  /** The sections now inside the band, kept from every callback so a section that leaves it is forgotten. */
  private readonly inView = new Set<string>();

  ngOnInit(): void {
    if (typeof IntersectionObserver === 'undefined') return; // server-side render
    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) this.inView.add(entry.target.id);
        else this.inView.delete(entry.target.id);
      }
      this.zone.run(() => this.pick());
    }, { rootMargin: `-${this.offset()}px 0px -65% 0px` });
    queueMicrotask(() => {
      for (const item of this.items()) {
        const el = this.doc.getElementById(item.id);
        if (el) this.observer!.observe(el);
      }
      this.zone.run(() => this.pick());
    });
  }

  /**
   * The lowest section in the band is the current one (the one just scrolled to). With none in the band: above the
   * first section (still on the page's hero) the first tab is current, as a reader starts there; between sections
   * the last current tab stays. Sections that were all in the band while the page was still loading (stacked with
   * no height) are dropped as they grow out of it, so a stale last tab never stays lit at the top.
   */
  private pick(): void {
    const ids = this.items().map((i) => i.id);
    const shown = ids.filter((id) => this.inView.has(id));
    if (shown.length) { this.active.set(shown[shown.length - 1]); return; }
    const first = ids.length ? this.doc.getElementById(ids[0]) : null;
    if (first && first.getBoundingClientRect().top >= this.offset()) this.active.set(ids[0]);
    else if (!ids.includes(this.active())) this.active.set('');
  }
  ngOnDestroy(): void { this.observer?.disconnect(); }

  protected scrollTo(id: string): void {
    this.doc.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.active.set(id);
  }
}
