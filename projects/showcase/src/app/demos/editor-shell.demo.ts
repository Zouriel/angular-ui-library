import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Timer01Icon from '@hugeicons/core-free-icons/Timer01Icon';
import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon';
import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import Image01Icon from '@hugeicons/core-free-icons/Image01Icon';
import LayerSendBackwardIcon from '@hugeicons/core-free-icons/LayerSendBackwardIcon';
import Layers01Icon from '@hugeicons/core-free-icons/Layers01Icon';
import Location01Icon from '@hugeicons/core-free-icons/Location01Icon';
import MusicNote01Icon from '@hugeicons/core-free-icons/MusicNote01Icon';
import PaintBrush01Icon from '@hugeicons/core-free-icons/PaintBrush01Icon';
import PencilEdit01Icon from '@hugeicons/core-free-icons/PencilEdit01Icon';
import SparklesIcon from '@hugeicons/core-free-icons/SparklesIcon';
import ShapesIcon from '@hugeicons/core-free-icons/ShapesIcon';
import TextFontIcon from '@hugeicons/core-free-icons/TextFontIcon';
import { UiButton, UiIconButton, UiSegmented } from '@zouriel/ui/button';
import { UiPathEditor, UiTransformBox, pathD, starContour, uiRotatedBounds, type UiBox, type UiPathItem } from '@zouriel/ui/canvas';
import { UiNumberInput } from '@zouriel/ui/form';
import { UiFloatingPanel, UiPanelSection } from '@zouriel/ui/layout';
import { UiTooltip } from '@zouriel/ui/overlay';
import { UiScrubber } from '@zouriel/ui/sequencer';
import { UiFloatingToolbar, UiToolRail, UiToolbarItem, type UiTool, type UiToolbarRect } from '@zouriel/ui/toolbar';

type Thing = { id: string; name: string; box: UiBox; kind: 'photo' | 'text' | 'dot' | 'star' };

const FRAME = { w: 300, h: 460 };
/** A picture for the strip: the stage at a moment, as an app would draw it. */
const film = (shift: number) =>
  'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 90'><rect width='60' height='90' fill='hsl(${28 + shift * 9} 42% 82%)'/>` +
    `<circle cx='30' cy='${70 - shift * 5}' r='15' fill='hsl(${12 + shift * 9} 55% 62%)'/><path d='M0 74 Q20 ${60 + shift} 60 72 V90 H0Z' fill='hsl(${200 + shift * 6} 25% 45%)'/></svg>`);

/**
 * The editor pieces together: a stage that zooms, with the transform box or the path editor on it, the toolbar by
 * the selection, the tool rail, the properties panel and the strip of moments.
 */
@Component({
  selector: 'demo-editor-shell',
  imports: [
    DecimalPipe, FormsModule, HugeiconsIconComponent, UiButton, UiFloatingPanel, UiFloatingToolbar, UiIconButton, UiNumberInput, UiPanelSection, UiPathEditor,
    UiScrubber, UiSegmented, UiToolRail, UiToolbarItem, UiTooltip, UiTransformBox,
  ],
  template: `
    <div class="bar">
      <ui-segmented size="sm" label="Zoom" [options]="zooms" [value]="zoomKey()" (valueChange)="zoomKey.set($any($event))" />
      <ui-segmented size="sm" label="Object" [options]="names" [value]="selected()" (valueChange)="select($any($event))" />
      <span class="grow"></span>
      @if (!panelOpen()) { <ui-button size="sm" variant="outline" (click)="panelOpen.set(true)">Properties</ui-button> }
    </div>
    <div #host class="editor" [class.narrow]="narrow()">
      <div class="world" [style.width.px]="size.w" [style.height.px]="size.h" [style.transform]="'translate(' + pan().x + 'px, ' + pan().y + 'px) scale(' + zoom() + ')'">
        <div class="frame" [style.width.px]="size.w" [style.height.px]="size.h">
          @for (t of things(); track t.id) {
            <div class="thing" [class]="t.kind" [style.left.px]="t.box.x" [style.top.px]="t.box.y" [style.width.px]="t.box.w" [style.height.px]="t.box.h"
              [style.transform]="'rotate(' + t.box.rotate + 'deg)'" (pointerdown)="select(t.id)">
              @if (t.kind === 'text') { Aisha & Omar }
              @if (t.kind === 'photo') { <img src="demo/sunset.jpg" alt="" draggable="false" /> }
              @if (t.kind === 'star') { <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="starD()" /></svg> }
            </div>
          }
        </div>
        @if (shaping()) {
          <ui-path-editor label="Star outline" [box]="current().box" [scale]="1" [pointerScale]="zoom()" [width]="100" [height]="100" mode="points"
            [items]="star()" selectedId="star" (itemsPreview)="live.set($event)" (itemsChange)="star.set($event); live.set(null)" />
        } @else {
          <ui-transform-box [box]="current().box" [scale]="1" [pointerScale]="zoom()" [showSize]="true" [label]="current().name" [minSize]="2"
            (transformStart)="busy.set(true)" (transform)="change($event)" (transformEnd)="change($event); busy.set(false)" (activate)="shape()" />
        }
      </div>

      <ui-tool-rail label="Tools" [tools]="tools" [more]="moreTools" [value]="tool()" [orientation]="narrow() ? 'horizontal' : 'vertical'" (toolSelect)="pick($event)" />

      <ui-floating-toolbar [label]="current().name" [anchor]="anchor()" [avoid]="frame()" [bounds]="area()" [gapAbove]="touch ? 70 : 40" [quiet]="busy()">
        <ui-icon-button *uiToolbarItem="'Duplicate'" label="Duplicate" uiTooltip="Duplicate"><hugeicons-icon [icon]="icons.copy" [size]="17" [strokeWidth]="1.7" /></ui-icon-button>
        <ui-icon-button *uiToolbarItem="'Send back'" label="Send back" uiTooltip="Send back"><hugeicons-icon [icon]="icons.back" [size]="17" [strokeWidth]="1.7" /></ui-icon-button>
        <ui-icon-button *uiToolbarItem="'Animate'; group: true" label="Animate"><hugeicons-icon [icon]="icons.animate" [size]="17" [strokeWidth]="1.7" /></ui-icon-button>
        @if (current().kind === 'star') {
          <ui-icon-button *uiToolbarItem="'Edit points'" [label]="shaping() ? 'Done' : 'Edit points'" [current]="shaping()" (click)="shape()"><hugeicons-icon [icon]="icons.pen" [size]="17" [strokeWidth]="1.7" /></ui-icon-button>
        }
        <ui-icon-button *uiToolbarItem="'Delete'; group: true" label="Delete"><hugeicons-icon [icon]="icons.remove" [size]="17" [strokeWidth]="1.7" /></ui-icon-button>
      </ui-floating-toolbar>

      @if (panelOpen()) {
        <ui-floating-panel [placement]="narrow() ? 'bottom' : 'right'" [heading]="current().name" closable collapsible resizable flush [stretch]="!narrow()" [margin]="12"
          [insets]="narrow() ? { bottom: 140 } : { bottom: 64 }" [(size)]="panelSize" [(collapsed)]="folded" [minSize]="narrow() ? 120 : 220" [maxSize]="380" (closed)="panelOpen.set(false)">
          <ui-panel-section title="Position" titleCase="sentence" tip="Measured from the top left of the design.">
            <div class="two">
              <ui-number-input label="X" size="sm" [steppers]="false" [ngModel]="current().box.x" (ngModelChange)="set('x', $event)" />
              <ui-number-input label="Y" size="sm" [steppers]="false" [ngModel]="current().box.y" (ngModelChange)="set('y', $event)" />
            </div>
          </ui-panel-section>
          <ui-panel-section title="Size" titleCase="sentence">
            <div class="two">
              <ui-number-input label="W" size="sm" ariaLabel="Width" [steppers]="false" [min]="2" [ngModel]="current().box.w" (ngModelChange)="set('w', $event)" />
              <ui-number-input label="H" size="sm" ariaLabel="Height" [steppers]="false" [min]="2" [ngModel]="current().box.h" (ngModelChange)="set('h', $event)" />
            </div>
          </ui-panel-section>
        </ui-floating-panel>
      }

      <ui-scrubber class="strip" fit [length]="2400" [thumbnails]="film" [lanes]="lanes" [(value)]="at" label="Moment" [valueText]="(at() | number: '1.0-0') + ' of 2400'" />
    </div>
  `,
  styles: `
    :host { display: block; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-2); margin-bottom: var(--ui-space-3); }
    .grow { flex: 1; }
    .editor { position: relative; height: 640px; overflow: hidden; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface-subtle);
      touch-action: none; user-select: none; }
    .world { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .frame { position: absolute; left: 0; top: 0; overflow: hidden; background: var(--ui-color-surface); box-shadow: var(--ui-shadow-1); }
    .thing { position: absolute; cursor: pointer; }
    .thing img, .thing svg { display: block; width: 100%; height: 100%; object-fit: cover; overflow: visible; }
    .thing.text { display: grid; place-items: center; font: 500 24px/1 var(--ui-font-display); color: var(--ui-color-text); white-space: nowrap; }
    .thing.dot { border-radius: 50%; background: var(--ui-color-danger); }
    .thing.star path { fill: var(--ui-color-secondary); }
    ui-tool-rail { position: absolute; left: 12px; top: 12px; bottom: 64px; z-index: 2; }
    .narrow ui-tool-rail { top: auto; left: 8px; right: 8px; bottom: 60px; }
    .strip { position: absolute; left: 12px; right: 12px; bottom: 12px; height: 40px; z-index: 2; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ui-space-2); }
    .two > * { min-width: 0; }
  `,
})
export class EditorShellDemo {
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  protected readonly icons = { copy: Copy01Icon, back: LayerSendBackwardIcon, animate: SparklesIcon, pen: PencilEdit01Icon, remove: Delete02Icon };
  protected readonly size = FRAME;
  protected readonly touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  protected readonly zooms = [{ value: 'fit', label: 'Fit' }, { value: '0.5', label: '50%' }, { value: '1', label: '100%' }, { value: '3', label: '300%' }, { value: '8', label: '800%' }];
  protected readonly zoomKey = signal('fit');
  private readonly room = signal({ w: 900, h: 640 });
  protected readonly narrow = computed(() => this.room().w < 640);

  protected readonly things = signal<Thing[]>([
    { id: 'photo', name: 'Photo', kind: 'photo', box: { x: 30, y: 40, w: 240, h: 150, rotate: 0 } },
    { id: 'names', name: 'Names', kind: 'text', box: { x: 50, y: 220, w: 200, h: 44, rotate: 0 } },
    { id: 'star', name: 'Star', kind: 'star', box: { x: 40, y: 310, w: 90, h: 90, rotate: 18 } },
    { id: 'dot', name: 'Dot', kind: 'dot', box: { x: 210, y: 350, w: 6, h: 6, rotate: 0 } },
  ]);
  protected readonly names = this.things().map((t) => ({ value: t.id, label: t.name }));
  protected readonly selected = signal('names');
  protected readonly current = computed(() => this.things().find((t) => t.id === this.selected())!);
  protected readonly busy = signal(false);
  protected readonly shaping = signal(false);
  protected readonly star = signal<UiPathItem[]>([{ id: 'star', contours: [starContour(0, 0, 100, 100, 5, 0.45)] }]);
  /** While a point is dragged. */
  protected readonly live = signal<UiPathItem[] | null>(null);
  protected readonly starD = computed(() => pathD((this.live() ?? this.star())[0].contours));

  protected readonly zoom = computed(() => (this.zoomKey() === 'fit' ? Math.min(1, (this.room().h - (this.narrow() ? 190 : 120)) / FRAME.h) : +this.zoomKey()));
  /** Fitted, the design is in the middle; zoomed, the selected object is, where it was when it was chosen. */
  private readonly focus = signal({ x: 150, y: 242 });
  protected readonly pan = computed(() => {
    const r = this.room();
    const z = this.zoom();
    const at = z > 1 ? this.focus() : { x: FRAME.w / 2, y: FRAME.h / 2 };
    return { x: Math.round(r.w / 2 - at.x * z), y: Math.round((r.h - (this.narrow() ? 130 : 52)) / 2 - at.y * z) };
  });
  protected readonly anchor = computed<UiToolbarRect>(() => {
    const b = uiRotatedBounds(this.current().box);
    const p = this.pan();
    const z = this.zoom();
    return { x: p.x + b.x * z, y: p.y + b.y * z, w: b.w * z, h: b.h * z };
  });
  protected readonly frame = computed<UiToolbarRect>(() => ({ ...this.pan(), w: FRAME.w * this.zoom(), h: FRAME.h * this.zoom() }));
  protected readonly area = computed<UiToolbarRect>(() => {
    const r = this.room();
    if (this.narrow()) return { x: 0, y: 0, w: r.w, h: r.h - 126 };
    const right = this.panelOpen() ? (this.folded() ? 280 : (this.panelSize() ?? 280)) + 16 : 0;
    return { x: 86, y: 0, w: r.w - 86 - right, h: r.h - 56 };
  });

  protected readonly tools: UiTool[] = [
    { id: 'text', label: 'Text', icon: TextFontIcon, shortcut: 'T' },
    { id: 'shape', label: 'Shape', icon: ShapesIcon, shortcut: 'R' },
    { id: 'photo', label: 'Photo', icon: Image01Icon },
    { id: 'draw', label: 'Draw', icon: PencilEdit01Icon, shortcut: 'P' },
    { id: 'count', label: 'Countdown', icon: Timer01Icon },
    { id: 'music', label: 'Music', icon: MusicNote01Icon, group: true },
    { id: 'layers', label: 'Layers', icon: Layers01Icon },
  ];
  protected readonly moreTools: UiTool[] = [
    { id: 'map', label: 'Location', icon: Location01Icon },
    { id: 'style', label: 'Colours', icon: PaintBrush01Icon },
  ];
  protected readonly tool = signal<string | null>('text');

  protected readonly panelOpen = signal(true);
  protected readonly folded = signal(false);
  protected readonly panelSize = signal<number | null>(240);
  protected readonly film: (string | null)[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(film).concat([]).map((f, i) => (i === 7 ? null : f));
  protected readonly lanes = [{ start: 0, end: 1500 }, { start: 500, end: 2100, selected: true }];
  protected readonly at = signal(600);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(([e]) => {
        if (!e.contentRect.width) return;
        const was = this.narrow();
        this.room.set({ w: e.contentRect.width, h: e.contentRect.height });
        if (this.narrow() && !was) this.panelOpen.set(false);
      });
      observer.observe(this.host().nativeElement);
      destroy.onDestroy(() => observer.disconnect());
    });
  }

  protected select(id: string): void {
    this.selected.set(id);
    this.shaping.set(false);
    const b = this.current().box;
    this.focus.set({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  }

  protected shape(): void {
    this.shaping.set(this.current().kind === 'star' && !this.shaping());
  }

  protected pick(t: UiTool): void {
    this.tool.set(this.tool() === t.id ? null : t.id);
  }

  protected change(box: UiBox): void {
    this.things.update((all) => all.map((t) => (t.id === this.selected() ? { ...t, box } : t)));
  }

  protected set(key: 'x' | 'y' | 'w' | 'h', v: number | null): void {
    if (v !== null) this.change({ ...this.current().box, [key]: v });
  }
}
