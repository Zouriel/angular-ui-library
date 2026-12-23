import {
  Component, DestroyRef, Directive, ElementRef, afterNextRender, contentChildren, effect, inject, input, model, output, signal, untracked, viewChild,
} from '@angular/core';

/**
 * Where the reader is between the story's panels: 0 on the lead, 1 when the first step is centred in
 * the reading area, 1.5 halfway to the second. `anchors` are the scroll distances at which each panel
 * is reached, in order; `at` is the distance scrolled now.
 */
export function uiStoryPosition(anchors: readonly number[], at: number): number {
  const last = anchors.length - 1;
  if (last < 1 || at <= anchors[0]) return 0;
  for (let i = 1; i <= last; i++) {
    if (at < anchors[i]) return i - 1 + (at - anchors[i - 1]) / (anchors[i] - anchors[i - 1]);
  }
  return last;
}

/** One panel of words in a `ui-scroll-story`: `<section uiStoryStep>…</section>`. */
@Directive({
  selector: '[uiStoryStep]',
  host: { class: 'ui-story-step', '[attr.data-active]': "active() ? '' : null" },
})
export class UiStoryStep {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Whether this is the step being read. Set by the story. */
  readonly active = signal(false);
}

/**
 * `ui-scroll-story` (0.131.0): words that scroll past a visual that stays put, so one picture (a phone,
 * a product, a video) can change as the reader moves through what is said about it.
 *
 * - `[story-lead]` is the opening panel (a page's headline and its button); `[story-visual]` is what
 *   stays; every `uiStoryStep` after them is one panel of words.
 * - From 60rem the words and the visual share the width, the visual pinned at the end side
 *   (`visualSide="start"` swaps them). Below that the lead comes first, then the visual pins to the top
 *   and the steps pass in the space under it, which must be opaque: `--ui-scroll-story-bg` (the page
 *   background) covers the words that have gone by.
 * - `(progress)` reports the position between panels as it changes, for driving the visual: 0 on the
 *   lead, 1 on the first step, 1.5 halfway to the second. `step` (two-way) is that rounded; setting it
 *   scrolls there.
 * - Nothing moves by itself, so there is nothing to switch off for reduced motion; setting `step` jumps
 *   instead of gliding. Without JavaScript the words and the visual still read in order.
 *
 * Room for a fixed header is `--ui-scroll-story-top` (0px); the height of the pinned visual on a narrow
 * screen is `--ui-scroll-story-visual` (56% of the view). Inside a scrolling panel, rather than on the
 * page, give the panel's height as `--ui-scroll-story-view` (100svh). No ancestor up to the scroller may
 * clip its overflow, as with any `position: sticky`.
 *
 *   <ui-scroll-story (progress)="drive($event)">
 *     <div story-lead><h1>…</h1></div>
 *     <ui-device-frame story-visual>…</ui-device-frame>
 *     <section uiStoryStep>…</section>
 *     <section uiStoryStep>…</section>
 *   </ui-scroll-story>
 */
@Component({
  selector: 'ui-scroll-story',
  host: { '[attr.data-visual]': 'visualSide()' },
  template: `
    <div #lead class="lead"><ng-content select="[story-lead]" /></div>
    <div #visual class="visual"><ng-content select="[story-visual]" /></div>
    <div class="steps"><ng-content select="[uiStoryStep]" /></div>
  `,
  styles: `
    :host {
      display: block; position: relative;
      --story-top: var(--ui-scroll-story-top, 0px); --story-view: var(--ui-scroll-story-view, 100svh);
      --story-visual: var(--ui-scroll-story-visual, calc(var(--story-view) * .56));
    }
    .lead, .visual, .steps { min-width: 0; }
    .visual {
      position: sticky; top: var(--story-top); z-index: 1; box-sizing: border-box;
      height: var(--story-visual); padding-block: var(--ui-space-3);
      background: var(--ui-scroll-story-bg, var(--ui-color-bg));
    }
    .steps ::ng-deep > .ui-story-step {
      display: flex; flex-direction: column; justify-content: center; box-sizing: border-box; min-width: 0;
      min-height: calc(var(--story-view) - var(--story-top) - var(--story-visual)); padding-block: var(--ui-space-6);
    }
    /* A little scrolling between one step and the next, so the visual has room to change. */
    .steps ::ng-deep > .ui-story-step + .ui-story-step { margin-block-start: calc(var(--story-view) * .36); }

    @media (min-width: 60rem) {
      :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: var(--ui-space-12); }
      .lead, .steps { grid-column: 1; }
      .visual {
        grid-column: 2; grid-row: 1 / span 2; align-self: start; z-index: auto; background: none;
        height: calc(var(--story-view) - var(--story-top)); padding-block: var(--ui-space-6);
      }
      :host([data-visual="start"]) .lead, :host([data-visual="start"]) .steps { grid-column: 2; }
      :host([data-visual="start"]) .visual { grid-column: 1; }
      .lead { min-height: calc(var(--story-view) - var(--story-top)); display: flex; flex-direction: column; justify-content: center; }
      .steps ::ng-deep > .ui-story-step { min-height: calc(var(--story-view) - var(--story-top)); }
      .steps ::ng-deep > .ui-story-step + .ui-story-step { margin-block-start: 0; }
    }
  `,
})
export class UiScrollStory {
  /** Which side the pinned visual is on when the two share the width. */
  readonly visualSide = input<'start' | 'end'>('end');
  /** The panel being read: 0 is the lead, 1 the first step. Setting it scrolls there. */
  readonly step = model(0);
  /** The position between panels, whenever it changes. */
  readonly progress = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly visual = viewChild.required<ElementRef<HTMLElement>>('visual');
  private readonly steps = contentChildren(UiStoryStep);
  /** The panel the story scrolls in, or null on the page. */
  private scroller: HTMLElement | null = null;
  private last = -1;
  private frame = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    // A step set from outside: bring its panel to the reading line.
    effect(() => {
      const i = this.step();
      if (this.last >= 0 && i !== Math.round(this.last)) untracked(() => this.goTo(i));
    });
    afterNextRender(() => {
      this.scroller = this.host.parentElement;
      while (this.scroller && !/auto|scroll/.test(getComputedStyle(this.scroller).overflowY)) this.scroller = this.scroller.parentElement;
      if (this.scroller === document.body || this.scroller === document.documentElement) this.scroller = null;
      const later = () => { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.measure(); }); };
      // Captured on the document, so a story inside a scrolling panel is followed as well as one on the
      // page; and only while it is on screen.
      const listen = (on: boolean) => {
        document.removeEventListener('scroll', later, true);
        if (on) document.addEventListener('scroll', later, { capture: true, passive: true });
      };
      const seen = typeof IntersectionObserver === 'undefined' ? null
        : new IntersectionObserver(([e]) => { listen(e.isIntersecting); later(); });
      if (seen) seen.observe(this.host); else listen(true);
      const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
      sized?.observe(this.host);
      this.measure();
      destroyRef.onDestroy(() => {
        listen(false); seen?.disconnect(); sized?.disconnect(); cancelAnimationFrame(this.frame);
      });
    });
  }

  /** How far each panel is from being reached: negative once it has been passed. The lead is reached
   *  when the story's top is at the pin line, a step when it is centred in the reading area. */
  private distances(): number[] {
    const v = this.visual().nativeElement.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(this.visual().nativeElement).top) || 0;
    const wide = getComputedStyle(this.host).display === 'grid';
    const from = wide ? top : top + v.height;
    const view = this.scroller?.getBoundingClientRect() ?? { top: 0, height: innerHeight };
    const line = view.top + (from + view.height) / 2;
    const out = [this.host.getBoundingClientRect().top - view.top - top];
    for (const s of this.steps()) {
      const r = s.element.nativeElement.getBoundingClientRect();
      // Never closer than a pixel to the panel before, so the position always moves forward.
      out.push(Math.max(r.top + r.height / 2 - line, out[out.length - 1] + 1));
    }
    return out;
  }

  private measure(): void {
    const at = uiStoryPosition(this.distances(), 0);
    if (at === this.last) return;
    this.last = at;
    const step = Math.round(at);
    this.steps().forEach((s, i) => s.active.set(i + 1 === step));
    this.step.set(step);
    this.progress.emit(at);
  }

  private goTo(i: number): void {
    const by = this.distances()[i];
    if (by === undefined) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (this.scroller ?? document.scrollingElement)?.scrollBy({ top: by, behavior: still ? 'instant' : 'smooth' });
  }
}
