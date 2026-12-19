import { Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { observeFit } from './fit';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import { injectUiStrings } from '@zouriel/ui';

let bannerSeq = 0;

/**
 * `ui-official-banner` — the thin dark strip at the very top of a government website: one line
 * that says whose site this is, a "How to verify" disclosure that opens a panel of advice
 * (`[banner-details]`), and utility links on wide screens (`[banner-links]`, small upper case from
 * the navigation tokens). Under 44rem it shows `shortText` instead of `text`; the links hide under 64rem, and
 * wider too whenever they would not fit on the line beside the text (0.128.10: they never wrap the strip onto two lines).
 * Colours are the `--ui-official-banner-*` tokens, the same in every theme unless a theme sets them.
 *
 *   <ui-official-banner text="Official website of the City Council." shortText="Official Council website.">
 *     <ul banner-links><li><a href="/track">Track</a></li></ul>
 *     <div banner-details><div><b>Official sites end in .gov</b><p>Look in the address bar.</p></div></div>
 *   </ui-official-banner>
 */
@Component({
  selector: 'ui-official-banner',
  imports: [HugeiconsIconComponent],
  template: `
    <section class="ui-official-banner" [attr.aria-label]="label() || null">
      <div class="row" #row>
        <p class="line" #line>
          <span class="long">{{ text() }}</span><span class="short">{{ shortText() || text() }}</span>
          <button type="button" class="verify" [attr.aria-expanded]="open()" [attr.aria-controls]="panelId" (click)="open.set(!open())">
            {{ verifyLabel() || strings.officialBannerVerify }}
            <hugeicons-icon class="chev" [icon]="chevron" [size]="15" [strokeWidth]="1.8" aria-hidden="true" />
          </button>
        </p>
        <div class="links" #links [class.no-fit]="!linksFit()"><ng-content select="[banner-links]" /></div>
      </div>
      <div class="panel" [id]="panelId" [hidden]="!open()">
        <div class="panel-inner"><ng-content select="[banner-details]" /></div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .ui-official-banner {
      background: var(--ui-official-banner-bg); color: var(--ui-official-banner-text);
      font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); line-height: 1.4;
      --ui-official-banner-pad: max(var(--ui-page-gutter), calc((100% - var(--ui-page-max-width)) / 2));
    }
    .row { position: relative; display: flex; align-items: center; gap: var(--ui-space-4); min-height: 38px; padding-inline: var(--ui-official-banner-pad); }
    .line { display: flex; align-items: center; gap: var(--ui-space-2); flex-wrap: wrap; margin: 0; }
    .long { display: none; }
    .verify {
      display: inline-flex; align-items: center; gap: 3px; min-height: 32px; padding: 0 2px;
      background: none; border: 0; border-radius: var(--ui-radius-xs); cursor: pointer;
      color: var(--ui-official-banner-link); font: inherit;
    }
    .verify:hover { text-decoration: underline; }
    .verify:focus-visible { outline: 2px solid var(--ui-official-banner-link); outline-offset: 2px; }
    .verify[aria-expanded="true"] .chev { transform: rotate(180deg); }
    .links { display: none; margin-inline-start: auto; }
    .links ::ng-deep ul { display: flex; gap: var(--ui-space-5); list-style: none; margin: 0; padding: 0; }
    .links ::ng-deep a {
      display: inline-flex; align-items: center; min-height: 32px;
      color: var(--ui-official-banner-strong); text-decoration: none;
      font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: var(--ui-nav-letter-spacing);
    }
    .links ::ng-deep a:hover { text-decoration: underline; }
    /* The open page stays light on the dark bar (ui-link's own current look is dark text, underlined). Like the
       other utility links it has no underline at rest: it is told apart by weight, and underlined on hover. */
    .links ::ng-deep a[aria-current="page"] { color: var(--ui-official-banner-strong); font-weight: 700; text-decoration: none; }
    .links ::ng-deep a[aria-current="page"]:hover { text-decoration: underline; }
    .links ::ng-deep a:focus-visible { outline: 2px solid var(--ui-official-banner-link); outline-offset: 2px; }
    .links:lang(dv) ::ng-deep a { text-transform: none; letter-spacing: 0; font-size: var(--ui-font-size-sm); }
    .panel { background: var(--ui-official-banner-panel-bg); border-block-start: 1px solid var(--ui-official-banner-rule); }
    .panel[hidden] { display: none; }
    .panel-inner { padding: var(--ui-space-4) var(--ui-official-banner-pad); }
    .panel-inner ::ng-deep > [banner-details] { display: grid; gap: var(--ui-space-4); }
    .panel-inner ::ng-deep b, .panel-inner ::ng-deep strong { color: var(--ui-official-banner-strong); font-weight: 600; display: block; }
    .panel-inner ::ng-deep p { margin: 2px 0 0; color: var(--ui-official-banner-text); }
    @media (min-width: 44rem) {
      .long { display: inline; }
      .short { display: none; }
      .panel-inner ::ng-deep > [banner-details] { grid-template-columns: 1fr 1fr; gap: var(--ui-space-8); }
    }
    @media (min-width: 64rem) {
      .links { display: block; white-space: nowrap; }
      .line { flex: none; flex-wrap: nowrap; white-space: nowrap; }
    }
    /* Links that do not fit beside the text are hidden (they are in the site's menu), but stay laid out so they can be
       measured again when the strip widens. */
    .links.no-fit {
      position: absolute; inset-block-start: 0; inset-inline-start: 0; inline-size: 1px; overflow: hidden;
      visibility: hidden; pointer-events: none;
    }
    .links.no-fit ::ng-deep ul { inline-size: max-content; }
    @media (prefers-reduced-motion: no-preference) { .chev { transition: transform var(--ui-motion-fast) var(--ui-ease-standard); } }
  `,
})
export class UiOfficialBanner {
  protected readonly strings = injectUiStrings();
  protected readonly chevron = ArrowDown01Icon;
  protected readonly panelId = `ui-official-banner-${++bannerSeq}`;
  /** The full line (44rem and wider). */
  text = input.required<string>();
  /** A shorter line for phones; the full line when not given. */
  shortText = input<string>();
  /** The disclosure button's text (default: the library's "How to verify"). */
  verifyLabel = input<string>();
  /** Accessible name of the strip's region. */
  label = input<string>();
  /** Whether the utility links fit on the line beside the text. */
  protected readonly linksFit = signal(true);
  private readonly row = viewChild.required<ElementRef<HTMLElement>>('row');
  private readonly line = viewChild.required<ElementRef<HTMLElement>>('line');
  private readonly links = viewChild.required<ElementRef<HTMLElement>>('links');

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const links = this.links().nativeElement;
      observeFit(() => [this.row().nativeElement, this.line().nativeElement], links, () => this.measure(), destroyRef);
    });
  }

  private measure(): void {
    const row = this.row().nativeElement;
    const style = getComputedStyle(row);
    const available = row.clientWidth - (parseFloat(style.paddingInlineStart) || 0) - (parseFloat(style.paddingInlineEnd) || 0);
    const linksWidth = Array.from(this.links().nativeElement.children).reduce((sum, child) => sum + child.scrollWidth, 0);
    const needed = this.line().nativeElement.getBoundingClientRect().width + (parseFloat(style.columnGap) || 0) + linksWidth;
    this.linksFit.set(needed <= available + 0.5);
  }

  /** Whether the verify panel is open. */
  readonly open = signal(false);
}
