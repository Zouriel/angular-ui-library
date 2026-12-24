import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  UiCanvasViewport, UiImageEditor, UiPathEditor, UiTransformBox, UiSnapGuides, archContour, ellipseContour, insideContour, pathD, polygonContour, rectContour, starContour,
  uiSnap, uiRotatedBounds, type UiBox, type UiBrushKind, type UiGuide, type UiInkStroke, type UiMinimapItem, type UiPathContour, type UiPathEditorMode, type UiPathItem,
  type UiImageCrop, type UiImageEditorMode, type UiViewportView,
} from '@zouriel/ui/canvas';
import { UiScrubber, UiSequencer, type UiSequencerRow } from '@zouriel/ui/sequencer';
import { UiTokenInput, UiNumberInput, UiNumberLabel, UiSlider, UiSwitch, type UiTokenRun } from '@zouriel/ui/form';
import { HugeiconsIconComponent } from '@hugeicons/angular';
// One file per icon: importing from the package root makes the bundler read all ~4,000 icons,
// which ran the production build out of memory on the server.
import ArrowExpand01Icon from '@hugeicons/core-free-icons/ArrowExpand01Icon';
import DropletIcon from '@hugeicons/core-free-icons/DropletIcon';
import RotateClockwiseIcon from '@hugeicons/core-free-icons/RotateClockwiseIcon';
import PlusSignIcon from '@hugeicons/core-free-icons/PlusSignIcon';
import MinusSignIcon from '@hugeicons/core-free-icons/MinusSignIcon';
import { UiMeter } from '@zouriel/ui/progress';
import { UiDeviceFrame } from '@zouriel/ui/media';
import { UiResizeHandle } from '@zouriel/ui/layout';
import { UiButton, UiIconButton, UiSegmented } from '@zouriel/ui/button';
import { EditorShellDemo } from '../demos/editor-shell.demo';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';

@Component({
  selector: 'page-design-tools',
  imports: [
    DecimalPipe, FormsModule, UiTransformBox, UiSnapGuides, UiPathEditor, UiImageEditor, UiCanvasViewport, UiSlider, UiSwitch, UiSequencer, UiScrubber, UiTokenInput, UiNumberInput, UiNumberLabel,
    UiMeter, UiDeviceFrame, UiResizeHandle, UiButton, UiIconButton, UiSegmented, HugeiconsIconComponent, EditorShellDemo, DocPage, DocSection, DocDemo,
  ],
  template: `
    <doc-page eyebrow="Flagship" title="Design tools"
      lead="The pieces of a visual editor, as used by the invites.blog designer: handles for placing things on a stage, a vector editor for drawing and reshaping outlines, a timeline for when things move, text with inline variables, and the meters and frames around them.">

      <doc-section name="Editor" selector="@zouriel/ui/toolbar" [api]="toolbarApi" [outputs]="toolbarOutputs" [shapes]="toolbarShapes"
        summary="The pieces of a canvas editor together (0.132.0). ui-floating-toolbar holds the selected object's few actions: it stands beside the frame (avoid), level with the object, or above or below the object when there is no room, stays inside its bounds, and steps out of the way while quiet; what does not fit goes under More with its label. ui-tool-rail is the row or column of tools, icon and name, on its own small surface; the tools it has no room for go under More. The properties panel is ui-floating-panel at a side with a heading; the strip is ui-scrubber with fit and thumbnails. Zoom in: the handles, the points and the lines keep their size. Double-click the star to edit its points in place.">
        <doc-demo code="<ui-tool-rail label=&quot;Tools&quot; [tools]=&quot;tools&quot; [more]=&quot;more&quot; [value]=&quot;tool()&quot; (toolSelect)=&quot;pick($event)&quot; />

<ui-floating-toolbar label=&quot;Photo&quot; [anchor]=&quot;anchor()&quot; [avoid]=&quot;frame()&quot; [bounds]=&quot;free()&quot; [gapAbove]=&quot;40&quot; [quiet]=&quot;dragging()&quot;>
  <ui-icon-button *uiToolbarItem=&quot;'Duplicate'&quot; label=&quot;Duplicate&quot;>…</ui-icon-button>
  <ui-icon-button *uiToolbarItem=&quot;'Delete'; group: true&quot; label=&quot;Delete&quot;>…</ui-icon-button>
</ui-floating-toolbar>

<ui-floating-panel placement=&quot;right&quot; heading=&quot;Photo&quot; closable collapsible resizable stretch [(size)]=&quot;width&quot; (closed)=&quot;open.set(false)&quot;>…</ui-floating-panel>">
          <demo-editor-shell />
        </doc-demo>
      </doc-section>

      <doc-section name="Transform box" selector="ui-transform-box" [api]="transformApi" [outputs]="transformOutputs" [shapes]="transformShapes"
        summary="Move, resize and rotate handles for an element on a positioned stage. It never mutates the box — it reports live changes and a final one. Shift keeps proportions and snaps rotation to 15°; Alt resizes from the centre. From the keyboard, arrows nudge (Shift for 10), Alt+arrow resizes (width with left/right, height with up/down), and [ / ] rotate by 1° (15° with Shift). Two fingers pinch to scale about the point between them. Each handle's cursor points the way it drags on screen, so it turns with the box; the knob shows a rotate cursor; and during a drag the cursor it started with stays on the whole page until release. Pair with uiSnap() and ui-snap-guides for alignment guides.">
        <doc-demo code="<div class=&quot;stage&quot;>
  <ui-transform-box [box]=&quot;box()&quot; [scale]=&quot;1&quot; showSize
    (transform)=&quot;live($event)&quot; (transformEnd)=&quot;commit($event)&quot; />
  <ui-snap-guides [guides]=&quot;guides()&quot; />
</div>">
          <!-- A 640 × 320 stage, scaled down to fit narrow screens (the handles keep their size). -->
          @let k = stageScale();
          <div class="stage" #stage [style.height.px]="320 * k">
            @for (o of others; track $index) {
              <div class="thing" [style.left.px]="o.x * k" [style.top.px]="o.y * k" [style.width.px]="o.w * k" [style.height.px]="o.h * k"></div>
            }
            <div class="thing mine" [style.left.px]="box().x * k" [style.top.px]="box().y * k" [style.width.px]="box().w * k" [style.height.px]="box().h * k"
              [style.transform]="'rotate(' + box().rotate + 'deg)'">Drag me</div>
            <ui-transform-box [box]="box()" [scale]="k" [showSize]="true" label="Card"
              (transform)="onTransform($event)" (transformEnd)="onTransformEnd($event)" />
            <ui-snap-guides [guides]="guides()" [scale]="k" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Path editor" selector="ui-path-editor" [api]="pathApi" [outputs]="pathOutputs" [shapes]="pathShapes"
        summary="A vector surface for outlines, as in a shape tool. Objects selects, moves, scales and rotates; Points edits points and curve handles (tap an edge to add one, double-tap to switch corner/curve); Pen places points (drag for a curve, tap the first point to close); Draw paints with pressure-sensitive brushes, and holding still at the end of a stroke snaps it to a line, circle, rectangle or triangle. In Draw, Shift-click strokes straight from where the last stroke ended to the click, with the current brush (the eraser too), and the next Shift-click carries the line on; a faint line shows where it will go while Shift is held, and [straightLine] does the same without Shift for phones. While a finger draws, a round magnifier beside it shows what's under the fingertip at twice the zoom, with the brush in the middle ([loupe]). Pinch or Ctrl/⌘ + wheel zooms; a plain wheel scrolls the page. Keyboard: ] and [ step the selection through the items, Escape clears points then the item, arrows nudge (Shift for 10), Delete removes selected points, Ctrl/⌘+A selects every point, and in Pen mode Enter or Escape finishes and Backspace takes back the last point. It never changes items itself: each finished edit comes back once through (itemsChange), so the host owns undo.">
        <doc-demo code="<ui-path-editor #editor [items]=&quot;items()&quot; [width]=&quot;400&quot; [height]=&quot;260&quot; [mode]=&quot;mode()&quot; [brush]=&quot;brush()&quot;
  [(selectedId)]=&quot;selectedId&quot; (itemsChange)=&quot;commit($event)&quot; (stroke)=&quot;addStroke($event)&quot; />
<ui-button (click)=&quot;editor.fit()&quot;>Fit</ui-button>">
          <div class="pe-bar">
            <ui-segmented size="sm" label="Mode" [options]="peModes" [value]="peMode()" (valueChange)="peMode.set($any($event))" />
            @if (peMode() === 'draw') {
              <ui-segmented size="sm" label="Brush" [options]="brushes" [value]="brushKind()" (valueChange)="brushKind.set($any($event))" />
              <ui-switch size="sm" [ngModel]="peStraight()" (ngModelChange)="peStraight.set($event)">Straight lines</ui-switch>
            }
            <span class="grow"></span>
            <!-- Groups wrap as a whole on narrow screens, so the shapes stay together on their own row. -->
            <div class="pe-group">
              <ui-button size="sm" variant="outline" (click)="addShape('rect')">Rectangle</ui-button>
              <ui-button size="sm" variant="outline" (click)="addShape('ellipse')">Ellipse</ui-button>
              <ui-button size="sm" variant="outline" (click)="addShape('star')">Star</ui-button>
            </div>
            <div class="pe-group">
              <ui-button size="sm" variant="outline" [disabled]="!pathHistory().length" (click)="undoPath()">Undo</ui-button>
              <ui-button size="sm" variant="outline" (click)="pathEditor.fit()">Fit</ui-button>
            </div>
          </div>
          <div class="pe-stage">
            <ui-path-editor #pathEditor label="Shape editor demo" [items]="pathItems()" [width]="400" [height]="260" [mode]="peMode()"
              [brush]="{ kind: brushKind(), size: brushKind() === 'marker' ? 12 : 5 }" [straightLine]="peStraight()" [(selectedId)]="peSelected"
              (itemsChange)="commitPath($event)" (stroke)="onStroke($event)" />
          </div>
          <p class="note">{{ peHints[peMode()] }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Image editor" selector="ui-image-editor" [api]="imageApi" [outputs]="imageOutputs" [shapes]="imageShapes"
        summary="Crop a picture and erase parts of it, the picture counterpart of the path editor. Crop shows a frame with eight handles (drag inside to move it; outside is dimmed, thirds show while dragging, and it keeps to aspect when one is set). Erase paints transparency with a round brush, hard or soft; Restore paints the original back. Shift-click paints a straight line from where the last stroke ended (or the last click) to the click, as one undo step, and the next Shift-click carries it on; a faint line shows where it will go while Shift is held, and [straightLine] does the same without Shift for phones. While a finger erases or restores, a round magnifier beside it shows what's under the fingertip at twice the zoom, with the brush in the middle ([loupe]). Erased parts show over a checkerboard. Pinch or Ctrl/⌘ + wheel zooms about the pointer, two fingers or Space + drag pan, and once a pen has been used fingers only navigate. Every stroke and crop change is one undo step (Ctrl/⌘+Z, Shift+Ctrl/⌘+Z); [ and ] change the brush size. toBlob() gives the crop with erased pixels transparent, at up to 4096 px on the long side.">
        <doc-demo code="<ui-image-editor #editor [src]=&quot;photoUrl&quot; [(mode)]=&quot;mode&quot; [(brushSize)]=&quot;size&quot; [(brushSoftness)]=&quot;softness&quot;
  [aspect]=&quot;aspect()&quot; [(crop)]=&quot;crop&quot; (changed)=&quot;saved.set(false)&quot; />
<ui-button [disabled]=&quot;!editor.canUndo()&quot; (click)=&quot;editor.undo()&quot;>Undo</ui-button>
<ui-button (click)=&quot;save(await editor.toBlob())&quot;>Export</ui-button>">
          <div class="pe-bar">
            <ui-segmented size="sm" label="Mode" [options]="ieModes" [value]="ieMode()" (valueChange)="ieMode.set($any($event))" />
            @if (ieMode() === 'crop') {
              <ui-segmented size="sm" label="Aspect" [options]="ieAspects" [value]="ieAspectKey()" (valueChange)="ieAspectKey.set($any($event))" />
            } @else {
              <ui-switch size="sm" [ngModel]="ieStraight()" (ngModelChange)="ieStraight.set($event)">Straight lines</ui-switch>
            }
            <span class="grow"></span>
            <div class="pe-group">
              <ui-button size="sm" variant="outline" [disabled]="!imageEditor.canUndo()" (click)="imageEditor.undo()">Undo</ui-button>
              <ui-button size="sm" variant="outline" [disabled]="!imageEditor.canRedo()" (click)="imageEditor.redo()">Redo</ui-button>
              <ui-button size="sm" variant="outline" [disabled]="!imageEditor.dirty()" (click)="imageEditor.reset()">Reset</ui-button>
            </div>
            <div class="pe-group">
              <ui-button size="sm" variant="outline" (click)="imageEditor.fit()">Fit</ui-button>
              <ui-button size="sm" [disabled]="!imageEditor.loaded()" (click)="exportImage(imageEditor)">Export</ui-button>
            </div>
          </div>
          @if (ieMode() !== 'crop') {
            <div class="ie-sliders">
              <label class="ie-slider"><span>Size</span>
                <ui-slider label="Brush size" [min]="4" [max]="300" [ngModel]="ieSize()" (ngModelChange)="ieSize.set($event)" /></label>
              <label class="ie-slider"><span>Softness</span>
                <ui-slider label="Brush softness" [min]="0" [max]="100" [ngModel]="ieSoftPct()" (ngModelChange)="ieSoft.set($event / 100)" /></label>
            </div>
          }
          <div class="pe-stage">
            <ui-image-editor #imageEditor label="Picture editor demo" src="demo/sunset.jpg" [(mode)]="ieMode" [(brushSize)]="ieSize"
              [(brushSoftness)]="ieSoft" [aspect]="ieAspect()" [(crop)]="ieCrop" [straightLine]="ieStraight()" />
          </div>
          <p class="note">{{ ieHints[ieMode()] }}@if (ieCrop(); as c) { · Crop {{ c.width }} × {{ c.height }} at {{ c.x }}, {{ c.y }}}</p>
          @if (ieResult(); as r) {
            <figure class="ie-result">
              <img [src]="r.url" alt="The exported picture" />
              <figcaption>Exported: {{ r.width }} × {{ r.height }} PNG, {{ r.kb }} KB</figcaption>
            </figure>
          }
        </doc-demo>
      </doc-section>

      <doc-section name="Path & ink helpers" selector="@zouriel/ui/canvas" [api]="pathHelpersApi" [shapes]="inkShapes"
        summary="The pure functions under the editor, for building shapes in code, turning them into SVG and reading hand-drawn strokes. An outline is a UiPathContour { points, closed }, where each point may carry in/out curve handles; a UiPathItem is a list of them plus an optional fill and boolean op (cut, intersect, exclude).">
        <doc-demo lang="ts" code="const star = starContour(0, 0, 100, 100, 5, 0.45);
const d = pathD([star]);                 // SVG path data for <path [attr.d]>
const box = pathBounds([star]);          // { x, y, w, h } or null
const shape = recognizeShape(samples);   // a line, ellipse or polygon, or null for a scribble">
          <div class="shapes">
            @for (s of sampleShapes; track s.name) {
              <figure><svg viewBox="-4 -4 108 108" aria-hidden="true"><path [attr.d]="s.d" /></svg><figcaption>{{ s.name }}</figcaption></figure>
            }
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Canvas viewport" selector="ui-canvas-viewport" [api]="viewportApi" [outputs]="viewportOutputs" [shapes]="viewportShapes"
        summary="A pannable, zoomable diagram surface. Place nodes inside in world coordinates (0, 0 at the top-left of contentWidth × contentHeight). Drag empty space or scroll to pan; Ctrl/⌘ + wheel, two-finger pinch, +/- or the corner buttons zoom; 0 or Fit frames everything. Children that handle their own pointer gestures should stop propagation of pointerdown or carry data-viewport-no-pan.">
        <doc-demo code="<ui-canvas-viewport [contentWidth]=&quot;800&quot; [contentHeight]=&quot;500&quot; [minimap]=&quot;true&quot; [minimapItems]=&quot;nodes&quot; [(view)]=&quot;view&quot;>
  @for (n of nodes; track n.label) {
    <div class=&quot;node&quot; [style.left.px]=&quot;n.x&quot; [style.top.px]=&quot;n.y&quot; [style.width.px]=&quot;n.w&quot; [style.height.px]=&quot;n.h&quot;>{{ '{{' }} n.label {{ '}}' }}</div>
  }
</ui-canvas-viewport>">
          <ui-canvas-viewport class="vp-stage" label="Workflow canvas demo" [contentWidth]="800" [contentHeight]="500"
            [minimap]="true" [minimapItems]="vpMinimap()" [(view)]="vpView" (backgroundClick)="vpSelected.set(null)">
            @for (n of vpNodes; track n.id) {
              <button type="button" class="vp-node" data-viewport-no-pan
                [class.active]="vpSelected() === n.id"
                [style.left.px]="n.x" [style.top.px]="n.y" [style.width.px]="n.w" [style.height.px]="n.h"
                (click)="vpSelected.set(n.id)">
                {{ n.label }}
              </button>
            }
          </ui-canvas-viewport>
          <p class="note">Zoom {{ (vpView().zoom * 100) | number: '1.0-0' }}% · Selected: {{ vpSelected() ?? 'none (click a node or background)' }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Sequencer" selector="ui-sequencer" [api]="sequencerApi" [outputs]="sequencerOutputs" [shapes]="sequencerShapes"
        summary="A timeline: a bar per layer for when it's active, diamonds for its keyframes, markers along a ruler and a playhead. Bars, edges and diamonds snap to markers, the playhead and other bars (hold Alt to place freely). Rows reorder by their grip. Keyboard: a focused bar moves with left/right (Shift for a larger step) and trims with [ and ]; a focused diamond retimes with left/right, Delete removes it, and the context-menu key opens its menu. It reports every change and mutates nothing.">
        <doc-demo code="<ui-sequencer [rows]=&quot;shownRows()&quot; [length]=&quot;1000&quot; [markers]=&quot;markers&quot; [thumbnails]=&quot;pictures&quot; (rowToggle)=&quot;fold($event)&quot;
  [compact]=&quot;narrow()&quot; [labelWidth]=&quot;narrow() ? 132 : 240&quot;
  [(playhead)]=&quot;playhead&quot; (rangeChange)=&quot;onRange($event)&quot; (keyframeChange)=&quot;onKey($event)&quot; />">
          <div class="seq">
            <ui-sequencer [rows]="shownRows()" [length]="1000" [markers]="markers" [(playhead)]="playhead" [thumbnails]="seqFilm" (rowToggle)="onToggleRow($event)"
              [compact]="narrow()" [labelWidth]="narrow() ? 132 : 240"
              (rangeChange)="onRange($event)" (keyframeChange)="onKeyframe($event)" (rowReorder)="onReorder($event)"
              (muteToggle)="toggle($event, 'muted')" (lockToggle)="toggle($event, 'locked')" />
          </div>
          <p class="note">Playhead: {{ playhead() | number: '1.0-0' }}</p>
        </doc-demo>
        <doc-demo code="<ui-sequencer [rows]=&quot;rows()&quot; [length]=&quot;1000&quot; [showLabels]=&quot;false&quot; [end]=&quot;700&quot; [(zoom)]=&quot;zoom&quot; ... />">
          <p class="note">Bars only, like a phone video editor: tap a bar for its name, hold it to drag it along or up and down, pinch (or Ctrl + wheel) to zoom. Past <code>end</code> is shaded; with <code>endDraggable</code> the End has a grip — drag it (to the edge to keep going) or use the arrow keys.</p>
          <div class="seq">
            <ui-sequencer [rows]="shownRows()" (rowToggle)="onToggleRow($event)" [length]="demoLength()" [showLabels]="false" [end]="demoEnd()" [endDraggable]="true" (endChange)="onEnd($event)" [rowHeight]="26" [(playhead)]="playhead"
              (rangeChange)="onRange($event)" (keyframeChange)="onKeyframe($event)" (rowReorder)="onReorder($event)"
              (muteToggle)="toggle($event, 'muted')" (lockToggle)="toggle($event, 'locked')" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Scrubber" selector="ui-scrubber" [api]="scrubberApi" [outputs]="scrubberOutputs" [shapes]="scrubberShapes"
        summary="The phone answer to a timeline ruler: the strip slides under a playhead fixed at its centre, so the finger drags content rather than a tiny handle. Flicks glide, two fingers pinch to zoom, and a mouse drags or uses the wheel. It is a keyboard slider too: left/right (Shift for bigger steps), PageUp/PageDown and Home/End. Built on touch events, so a sideways drag works on a phone.">
        <doc-demo code="<ui-scrubber [length]=&quot;3376&quot; [markers]=&quot;markers&quot; [ticks]=&quot;ticks&quot; [(value)]=&quot;at&quot; [(zoom)]=&quot;zoom&quot; />">
          <div class="scrub-demo">
            <ui-scrubber [length]="3376" [markers]="scrubMarkers" [ticks]="scrubTicks" [(value)]="scrubAt" [(zoom)]="scrubZoom" label="Scroll position" />
            <span class="mono">{{ scrubAt() | number: '1.0-0' }} · zoom {{ scrubZoom() | number: '1.2-2' }}</span>
            <ui-scrubber [length]="3376" [lanes]="scrubLanes" [end]="2600" [(value)]="scrubAt" [(zoom)]="scrubZoom" label="Layers, flattened — hold to open"
              (longPress)="scrubPresses.set(scrubPresses() + 1)" />
            <span class="mono">long presses: {{ scrubPresses() }}</span>
            <ui-scrubber fit [length]="3376" [markers]="scrubMarkers" [end]="2600" [(value)]="scrubAt" label="The whole length at once" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Token input" selector="ui-token-input" [api]="tokenApi" [outputs]="tokenOutputs"
        summary="Rich text where variables are atomic chips. The caret skips a chip and one Backspace removes it. Ctrl/⌘+B and I mark text; paste is always plain. insertToken() drops a chip at the caret.">
        <doc-demo code="<ui-token-input #t [(ngModel)]=&quot;runs&quot; [tokenLabel]=&quot;labelFor&quot; />
<ui-button (click)=&quot;t.insertToken('event.date')&quot;>Insert date</ui-button>">
          <ui-token-input #tokens [(ngModel)]="runs" [tokenLabel]="labelFor" placeholder="Type, then insert a variable" />
          <div class="row">
            <ui-button size="sm" variant="outline" (mousedown)="$event.preventDefault()" (click)="tokens.insertToken('guest.name')">+ Guest name</ui-button>
            <ui-button size="sm" variant="outline" (mousedown)="$event.preventDefault()" (click)="tokens.insertToken('event.date')">+ Date</ui-button>
          </div>
          <pre class="json">{{ runsJson() }}</pre>
        </doc-demo>
      </doc-section>

      <doc-section name="Scrubbable number" selector="ui-number-input" [api]="numberApi"
        summary="ui-number-input with a label you drag left and right to change the value — Shift for 10× steps, Alt for 0.1× — plus a unit suffix and rounding. Project an element marked uiNumberLabel to show an icon in place of the text label.">
        <doc-demo code="<ui-number-input label=&quot;X&quot; suffix=&quot;px&quot; [(ngModel)]=&quot;x&quot; size=&quot;sm&quot; [steppers]=&quot;false&quot; />">
          <div class="row">
            <ui-number-input label="X" suffix="px" size="sm" [steppers]="false" [(ngModel)]="nx" />
            <ui-number-input label="Y" suffix="px" size="sm" [steppers]="false" [(ngModel)]="ny" />
            <ui-number-input label="W" suffix="px" size="sm" [steppers]="false" [min]="0" [(ngModel)]="nw" ariaLabel="Width" />
          </div>
        </doc-demo>
        <doc-demo code="<ui-number-input label=&quot;Rotation&quot; suffix=&quot;°&quot; size=&quot;sm&quot; [steppers]=&quot;false&quot; [(ngModel)]=&quot;r&quot; ariaLabel=&quot;Rotation&quot;>
  <hugeicons-icon uiNumberLabel [icon]=&quot;RotateClockwiseIcon&quot; [size]=&quot;14&quot; />
</ui-number-input>">
          <p class="note">An icon instead of a text label: put any element marked <code>uiNumberLabel</code> inside. It scrubs like the label does; keep <code>ariaLabel</code> set for screen readers.</p>
          <div class="row">
            <ui-number-input label="Rotation" suffix="°" size="sm" [steppers]="false" [min]="-180" [max]="180" [(ngModel)]="nr" ariaLabel="Rotation">
              <hugeicons-icon uiNumberLabel [icon]="icons.rotate" [size]="14" [strokeWidth]="1.8" />
            </ui-number-input>
            <ui-number-input label="Scale" size="sm" [steppers]="false" [min]="0" [max]="10" [step]="0.01" [precision]="2" [(ngModel)]="ns" ariaLabel="Scale">
              <hugeicons-icon uiNumberLabel [icon]="icons.scale" [size]="14" [strokeWidth]="1.8" />
            </ui-number-input>
            <ui-number-input label="Opacity" size="sm" [steppers]="false" [min]="0" [max]="1" [step]="0.01" [precision]="2" [(ngModel)]="na" ariaLabel="Opacity">
              <hugeicons-icon uiNumberLabel [icon]="icons.opacity" [size]="14" [strokeWidth]="1.8" />
            </ui-number-input>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Meter" selector="ui-meter" [api]="meterApi"
        summary="A value against a budget. Turns warning and danger past its thresholds, and says so in text as well as colour.">
        <doc-demo code="<ui-meter label=&quot;Size&quot; [value]=&quot;212&quot; [max]=&quot;800&quot; [warnAt]=&quot;300&quot; valueText=&quot;212 KB of 800 KB&quot; />">
          <div class="stack">
            <ui-meter label="Size" [value]="212" [max]="800" [warnAt]="300" valueText="212 KB of 800 KB" />
            <ui-meter label="Size" [value]="420" [max]="800" [warnAt]="300" valueText="420 KB of 800 KB" />
            <ui-meter label="Size" [value]="820" [max]="800" [warnAt]="300" valueText="820 KB of 800 KB" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Device frame" selector="ui-device-frame" [api]="deviceApi"
        summary="From @zouriel/ui/media. A phone whose screen is exactly width × height CSS pixels, scaled down (never up past maxScale) to fit its container, so give the host a height. Content lays out at true phone size and is only scaled visually. zoom multiplies that fitted scale (1 fits, 2 is twice; kept within 0.25–8, and not capped by maxScale): zoomed past the space, the host scrolls both ways and every edge of the phone can be reached; smaller, the phone stays centred. fitScale is the scale at zoom 1 and scale the one drawn, so the zoom can be shown with 100% meaning fits. To zoom around the cursor (Ctrl+wheel here), read pointAt(x, y) before the zoom changes and call scrollPointTo(point, x, y) after it renders; scrollElement is the element that scrolls.">
        <doc-demo lang="ts + html" code="<ui-device-frame #f [width]=&quot;390&quot; [height]=&quot;844&quot; [zoom]=&quot;zoom()&quot; (wheel)=&quot;wheel($event, f)&quot;> … </ui-device-frame>

wheel(e: WheelEvent, f: UiDeviceFrame) {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const p = f.pointAt(e.clientX, e.clientY);
  this.zoom.set(Math.min(8, Math.max(0.25, this.zoom() * Math.exp(-e.deltaY / 300))));
  afterNextRender(() => f.scrollPointTo(p, e.clientX, e.clientY), { injector: this.injector });
}">
          <div class="zoom-bar">
            <ui-icon-button size="sm" variant="outline" label="Zoom out" [disabled]="zoom() <= 0.25" (click)="stepZoom(-1)"><hugeicons-icon [icon]="MinusSignIcon" [size]="14" [strokeWidth]="1.8" /></ui-icon-button>
            <span class="zoom-pct" aria-live="polite">{{ zoom() * 100 | number: '1.0-0' }}%</span>
            <ui-icon-button size="sm" variant="outline" label="Zoom in" [disabled]="zoom() >= 8" (click)="stepZoom(1)"><hugeicons-icon [icon]="PlusSignIcon" [size]="14" [strokeWidth]="1.8" /></ui-icon-button>
            <ui-button size="sm" variant="ghost" [disabled]="zoom() === 1" (click)="zoom.set(1)">Fit</ui-button>
          </div>
          <div class="device-box">
            <ui-device-frame #df [width]="390" [height]="844" [zoom]="zoom()" (wheel)="wheelZoom($event, df)">
              <div class="phone-page"><strong>390 × 844</strong><span>Laid out at phone size</span></div>
            </ui-device-frame>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Resize handle" selector="ui-resize-handle" [api]="resizeApi" [outputs]="resizeOutputs"
        summary="From @zouriel/ui/layout. A draggable panel edge (role=separator) bound to a pixel size, with snap points. Put it on the panel's inner edge and set edge to where it sits: a bottom panel's handle is on its top, so dragging up grows it. Works with mouse, pen and touch. Releasing within snapDistance of a snap settles on it, and double-click cycles the snaps. From the keyboard, the arrow pointing away from the panel grows it by 16px (Shift: 64px), the opposite arrow shrinks it, and Home and End go to min and max. On coarse pointers the grab area grows.">
        <doc-demo code="<ui-resize-handle edge=&quot;top&quot; [(size)]=&quot;height&quot; [min]=&quot;40&quot; [max]=&quot;320&quot; [snaps]=&quot;[40, 160, 320]&quot; />">
          <div class="panel-demo">
            <div class="content">Main area</div>
            <div class="bottom" [style.height.px]="panel()">
              <ui-resize-handle edge="top" [(size)]="panel" [min]="40" [max]="320" [snaps]="[40, 160, 320]" label="Resize panel" />
              <span>{{ panel() }}px</span>
            </div>
          </div>
        </doc-demo>
      </doc-section>
    </doc-page>
  `,
  styles: `
    .pe-bar { display: flex; align-items: center; gap: var(--ui-space-2); flex-wrap: wrap; margin-bottom: var(--ui-space-2); }
    .pe-bar .grow { flex: 1; }
    .pe-group { display: flex; gap: var(--ui-space-2); }
    .pe-stage { height: 340px; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); overflow: hidden; background: var(--ui-color-surface-subtle); }
    .vp-stage { height: 280px; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); }
    .vp-node { position: absolute; display: grid; place-items: center; border: 1px solid var(--ui-color-border-strong); border-radius: var(--ui-radius); background: var(--ui-color-surface-raised, var(--ui-color-surface)); color: var(--ui-color-text); font: inherit; font-weight: 500; cursor: pointer; box-shadow: var(--ui-shadow-1); }
    .vp-node.active { border-color: var(--ui-color-primary); box-shadow: var(--ui-focus-ring); }
    .pe-stage ui-path-editor, .pe-stage ui-image-editor { display: block; width: 100%; height: 100%; }
    .ie-sliders { display: flex; flex-wrap: wrap; gap: var(--ui-space-2) var(--ui-space-6); margin-bottom: var(--ui-space-2); }
    .ie-slider { display: flex; align-items: center; gap: var(--ui-space-2); flex: 1 1 220px; min-width: 0; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-secondary); }
    .ie-slider ui-slider { flex: 1; min-width: 0; }
    .ie-result { margin: var(--ui-space-3) 0 0; display: grid; justify-items: start; gap: var(--ui-space-1); }
    .ie-result img { display: block; max-width: min(100%, 360px); max-height: 240px; border-radius: var(--ui-radius-sm); border: 1px solid var(--ui-color-border);
      background-color: var(--ui-color-surface);
      background-image: conic-gradient(color-mix(in srgb, var(--ui-color-text) 14%, var(--ui-color-surface)) 25%, transparent 0 50%,
        color-mix(in srgb, var(--ui-color-text) 14%, var(--ui-color-surface)) 0 75%, transparent 0);
      background-size: 16px 16px; }
    .ie-result figcaption { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .shapes { display: flex; flex-wrap: wrap; gap: var(--ui-space-4); }
    .shapes figure { margin: 0; display: grid; justify-items: center; gap: var(--ui-space-1); }
    .shapes svg { width: 72px; height: 72px; overflow: visible; }
    .shapes path { fill: color-mix(in srgb, var(--ui-color-primary) 18%, transparent); stroke: var(--ui-color-primary); stroke-width: 2; vector-effect: non-scaling-stroke; }
    .shapes figcaption { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .scrub-demo { display: grid; gap: 8px; max-width: 420px; }
    .scrub-demo .mono { font: var(--ui-font-size-sm) var(--ui-font-mono); color: var(--ui-color-text-muted); }
    .stage { position: relative; border-radius: var(--ui-radius); background: var(--ui-color-surface-subtle);
      background-image: radial-gradient(var(--ui-color-border) 1px, transparent 1px); background-size: 20px 20px; overflow: hidden; }
    .thing { position: absolute; border-radius: var(--ui-radius-sm); background: var(--ui-color-surface-raised); border: 1px dashed var(--ui-color-border-strong); }
    .thing.mine { display: grid; place-items: center; background: var(--ui-gradient-frost); border: 0; font-weight: 600; color: var(--ui-color-text); }
    .seq { height: 220px; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); overflow: hidden; }
    .note { margin: 8px 0 0; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }
    .row { display: flex; gap: var(--ui-space-2); flex-wrap: wrap; margin-top: var(--ui-space-2); }
    .row ui-number-input { flex: 1 1 96px; max-width: 140px; min-width: 0; }
    .stack { display: grid; gap: var(--ui-space-3); max-width: 420px; }
    .json { margin: var(--ui-space-2) 0 0; padding: var(--ui-space-2); background: var(--ui-color-surface-subtle); border-radius: var(--ui-radius-sm); font: 11px/1.4 var(--ui-font-mono); white-space: pre-wrap; }
    .device-box { height: 420px; }
    .zoom-bar { display: flex; align-items: center; gap: var(--ui-space-2); margin-bottom: var(--ui-space-2); }
    .zoom-pct { min-width: 48px; text-align: center; font-variant-numeric: tabular-nums; font-size: var(--ui-font-size-sm); color: var(--ui-color-text); }
    .phone-page { height: 100%; display: grid; place-content: center; gap: 6px; text-align: center; background: var(--ui-gradient-hero); color: var(--ui-color-text); font-size: 20px; }
    .panel-demo { height: 360px; display: flex; flex-direction: column; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); overflow: hidden; }
    .content { flex: 1; display: grid; place-items: center; color: var(--ui-color-text-muted); }
    .bottom { position: relative; display: grid; place-items: center; background: var(--ui-color-surface-subtle); border-top: 1px solid var(--ui-color-border); }
    .bottom ui-resize-handle { position: absolute; top: -4px; left: 0; right: 0; }
  `,
})
export class DesignToolsPage {
  private readonly injector = inject(Injector);
  protected readonly PlusSignIcon = PlusSignIcon;
  protected readonly MinusSignIcon = MinusSignIcon;
  /** Device frame demo: 1 = fits. */
  protected readonly zoom = signal(1);
  private static readonly ZOOMS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
  protected stepZoom(dir: 1 | -1): void {
    const z = this.zoom();
    const steps = DesignToolsPage.ZOOMS;
    const next = dir > 0 ? steps.find((s) => s > z + 1e-6) : [...steps].reverse().find((s) => s < z - 1e-6);
    if (next !== undefined) this.zoom.set(next);
  }
  protected wheelZoom(e: WheelEvent, f: UiDeviceFrame): void {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const p = f.pointAt(e.clientX, e.clientY);
    this.zoom.set(Math.min(8, Math.max(0.25, this.zoom() * Math.exp(-e.deltaY / 300))));
    afterNextRender(() => f.scrollPointTo(p, e.clientX, e.clientY), { injector: this.injector });
  }
  /** Phones: the sequencer demo switches to its compact label column so the timeline keeps room. */
  protected readonly narrow = signal(false);
  constructor() {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 600px)');
    this.narrow.set(mq.matches);
    const onChange = (e: MediaQueryListEvent) => this.narrow.set(e.matches);
    mq.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', onChange));
  }

  // Transform box
  protected readonly others = [{ x: 40, y: 40, w: 120, h: 90 }, { x: 420, y: 180, w: 160, h: 100 }];
  protected readonly box = signal<UiBox>({ x: 220, y: 90, w: 160, h: 110, rotate: 0 });
  protected readonly guides = signal<readonly UiGuide[]>([]);
  /** Layout px per stage unit: 1 when the 640px stage fits, less on a phone. */
  protected readonly stageScale = signal(1);
  private readonly stageEl = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly fitStage = afterNextRender(() => {
    const el = this.stageEl()?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => this.stageScale.set(Math.min(1, e.contentRect.width / 640)));
    ro.observe(el);
    this.destroyRef.onDestroy(() => ro.disconnect());
  });
  private readonly destroyRef = inject(DestroyRef);
  private dragOrigin: UiBox | null = null;

  protected onTransform(next: UiBox): void {
    // Snap only plain moves; a resize or rotation keeps the pointer in charge.
    const prev = this.box();
    if (next.w === prev.w && next.h === prev.h && next.rotate === prev.rotate) {
      const snap = uiSnap(uiRotatedBounds(next), this.others, 6, { vertical: [320], horizontal: [160] });
      this.guides.set(snap.guides);
      this.box.set({ ...next, x: next.x + snap.dx, y: next.y + snap.dy });
      return;
    }
    this.guides.set([]);
    this.box.set(next);
  }

  protected onTransformEnd(next: UiBox): void {
    this.guides.set([]);
    const prev = this.box();
    if (next.w === prev.w && next.h === prev.h && next.rotate === prev.rotate && this.dragOrigin === null) {
      const snap = uiSnap(uiRotatedBounds(next), this.others, 6, { vertical: [320], horizontal: [160] });
      this.box.set({ ...next, x: next.x + snap.dx, y: next.y + snap.dy });
      return;
    }
    this.box.set(next);
  }

  // Sequencer
  protected readonly playhead = signal(180);
  protected readonly markers = [0, 250, 500, 750].map((at, i) => ({ at, label: `Screen ${i + 1}` }));
  protected readonly rows = signal<UiSequencerRow[]>([
    { id: 'bg', label: 'Floral corner', kind: 'svg', start: 0, end: 1000, keyframes: [{ id: 'a', at: 0 }, { id: 'b', at: 1 }] },
    { id: 'paper', label: 'Paper', kind: 'rect', start: 0, end: 1000, quiet: true },
    { id: 'hero', label: 'Opening', kind: 'group', start: 60, end: 640, expandable: true, expanded: true },
    { id: 'names', label: 'Names', kind: 'text', start: 60, end: 420, depth: 1 },
    { id: 'date', label: 'Date line', kind: 'text', start: 120, end: 400, keyframes: [{ id: 'c', at: 0 }, { id: 'd', at: 0.15 }, { id: 'e', at: 0.85 }, { id: 'f', at: 1 }] },
    { id: 'photos', label: 'Photo strip', kind: 'slot', start: 380, end: 700, depth: 0 },
    { id: 'rsvp', label: 'RSVP button', kind: 'rsvp', start: 720, end: 1000, keyframes: [{ id: 'g', at: 0 }, { id: 'h', at: 0.2 }] },
  ]);

  protected onRange(e: { rowId: string; start: number; end: number }): void {
    this.rows.update((rows) => rows.map((r) => (r.id === e.rowId ? { ...r, start: e.start, end: e.end } : r)));
  }
  protected onKeyframe(e: { rowId: string; keyframeId: string; at: number }): void {
    this.rows.update((rows) => rows.map((r) => r.id !== e.rowId ? r
      : { ...r, keyframes: (r.keyframes ?? []).map((k) => (k.id === e.keyframeId ? { ...k, at: e.at } : k)) }));
  }
  protected readonly seqFilm = ['demo/sunset.jpg', 'demo/sunset.jpg', 'demo/sunset.jpg', 'demo/sunset.jpg', 'demo/sunset.jpg', 'demo/sunset.jpg', null, 'demo/sunset.jpg'];
  /** The rows given to the timeline: a folded group keeps its own back. */
  protected readonly shownRows = computed(() => {
    const folded = new Set(this.rows().filter((r) => r.expandable && !r.expanded).map((r) => r.id));
    return this.rows().filter((r) => !(r.id === 'names' && folded.has('hero')));
  });
  protected onToggleRow(id: string): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, expanded: !r.expanded } : r)));
  }
  /** toIndex counts the rows shown, so it is turned into a place in the whole list first. */
  protected onReorder(e: { rowId: string; toIndex: number }): void {
    const shown = this.shownRows().filter((r) => r.id !== e.rowId);
    const before = shown[e.toIndex]?.id;
    this.rows.update((rows) => {
      const row = rows.find((r) => r.id === e.rowId)!;
      const list = rows.filter((r) => r.id !== e.rowId);
      list.splice(before ? list.findIndex((r) => r.id === before) : list.length, 0, row);
      return list;
    });
  }
  protected toggle(id: string, key: 'muted' | 'locked'): void {
    this.rows.update((rows) => rows.map((r) => (r.id === id ? { ...r, [key]: !r[key] } : r)));
  }

  // Token input
  protected runs: UiTokenRun[] = [{ text: 'Join us on ' }, { token: 'event.date' }, { text: ', ' }, { token: 'guest.name', bold: true }];
  private readonly tokenInput = viewChild(UiTokenInput);
  protected readonly labelFor = (t: string) => ({ 'event.date': 'Date', 'guest.name': 'Guest name' } as Record<string, string>)[t] ?? t;
  protected runsJson = () => JSON.stringify(this.runs);

  // Image editor
  protected readonly ieModes = [{ value: 'crop', label: 'Crop' }, { value: 'erase', label: 'Erase' }, { value: 'restore', label: 'Restore' }];
  protected readonly ieAspects = [{ value: 'free', label: 'Free' }, { value: '1', label: '1:1' }, { value: '0.8', label: '4:5' }, { value: '1.7778', label: '16:9' }];
  protected readonly ieHints: Record<UiImageEditorMode, string> = {
    crop: 'Drag the handles or the frame. Pick an aspect to keep its shape.',
    erase: 'Drag to erase; Shift-click to erase in a straight line from the last point. Two fingers (or Space + drag) move the view; [ and ] change the brush size.',
    restore: 'Drag over erased parts to bring the picture back; Shift-click restores in a straight line.',
  };
  protected readonly ieMode = signal<UiImageEditorMode>('erase');
  protected readonly ieStraight = signal(false);
  protected readonly ieSize = signal(60);
  protected readonly ieSoft = signal(0.3);
  protected readonly ieSoftPct = computed(() => Math.round(this.ieSoft() * 100));
  protected readonly ieAspectKey = signal('free');
  protected readonly ieAspect = computed(() => (this.ieAspectKey() === 'free' ? null : Number(this.ieAspectKey())));
  protected readonly ieCrop = signal<UiImageCrop | null>(null);
  protected readonly ieResult = signal<{ url: string; width: number; height: number; kb: number } | null>(null);
  protected async exportImage(editor: UiImageEditor): Promise<void> {
    const blob = await editor.toBlob();
    const old = this.ieResult();
    if (old) URL.revokeObjectURL(old.url);
    const c = this.ieCrop();
    this.ieResult.set({ url: URL.createObjectURL(blob), width: c?.width ?? 0, height: c?.height ?? 0, kb: Math.round(blob.size / 1024) });
  }

  // Path editor
  protected readonly peModes = [
    { value: 'objects', label: 'Objects' }, { value: 'points', label: 'Points' }, { value: 'pen', label: 'Pen' }, { value: 'draw', label: 'Draw' },
  ];
  protected readonly brushes = [
    { value: 'pen', label: 'Pen' }, { value: 'pencil', label: 'Pencil' }, { value: 'marker', label: 'Marker' },
    { value: 'calligraphy', label: 'Calligraphy' }, { value: 'eraser', label: 'Eraser' },
  ];
  protected readonly peHints: Record<UiPathEditorMode, string> = {
    objects: 'Tap a shape to select it, drag to move, corner knobs scale, the top knob rotates. Shift keeps proportions; arrows nudge; ] and [ step through shapes.',
    points: 'Drag points and handles; tap an edge to add a point; double-tap a point to switch corner/curve; Shift-click or drag a box to select several.',
    pen: 'Tap to place corners, drag to pull out a curve, tap the first point to close the shape (Enter finishes an open line).',
    draw: 'Paint with the brush (pens use pressure). Hold still at the end of a stroke to snap it to a shape; Shift-click (or turn on Straight lines) to draw straight from the last point. The eraser removes shapes it touches.',
  };
  protected readonly peMode = signal<UiPathEditorMode>('objects');
  protected readonly peStraight = signal(false);
  protected readonly brushKind = signal<UiBrushKind>('pen');
  protected readonly peSelected = signal<string | null>(null);
  private shapeSeq = 0;
  protected readonly pathItems = signal<UiPathItem[]>([
    { id: 'arch', name: 'Arch', contours: [archContour(40, 40, 120, 180)] },
    { id: 'star', name: 'Star', contours: [starContour(230, 60, 130, 130)] },
  ]);
  protected readonly pathHistory = signal<UiPathItem[][]>([]);

  protected commitPath(items: UiPathItem[]): void {
    this.pathHistory.update((h) => [...h.slice(-49), this.pathItems()]);
    this.pathItems.set(items);
  }
  protected undoPath(): void {
    const h = this.pathHistory();
    if (!h.length) return;
    this.pathItems.set(h[h.length - 1]);
    this.pathHistory.set(h.slice(0, -1));
  }
  protected addShape(kind: 'rect' | 'ellipse' | 'star'): void {
    const n = ++this.shapeSeq;
    const at = 30 + ((n * 37) % 200);
    const contour = kind === 'rect' ? rectContour(at, 70, 110, 80, 12) : kind === 'ellipse' ? ellipseContour(at + 55, 120, 55, 40) : starContour(at, 60, 110, 110);
    const id = `${kind}-${n}`;
    this.commitPath([...this.pathItems(), { id, name: kind, contours: [contour] }]);
    this.peSelected.set(id);
  }
  /** Draw mode reports strokes; the host decides what they become. Here: a snapped shape becomes that
   *  shape, a free stroke becomes its painted area, and the eraser removes shapes it passes over. */
  protected onStroke(s: UiInkStroke): void {
    if (s.brush.kind === 'eraser') {
      const hit = (item: UiPathItem) => s.samples.some((p) => item.contours.some((c) => c.closed && insideContour(c, p)));
      const kept = this.pathItems().filter((item) => !hit(item));
      if (kept.length !== this.pathItems().length) this.commitPath(kept);
      return;
    }
    const id = `ink-${++this.shapeSeq}`;
    let contours: UiPathContour[];
    if (s.shape?.kind === 'ellipse') contours = [ellipseContour(s.shape.cx, s.shape.cy, s.shape.rx, s.shape.ry)];
    else if (s.shape?.kind === 'polygon') contours = [{ closed: true, points: s.shape.points.map((p) => ({ x: p.x, y: p.y })) }];
    else contours = s.pieces.map((piece) => ({ closed: true, points: piece.map((p) => ({ x: p.x, y: p.y })) }));
    this.commitPath([...this.pathItems(), { id, name: 'Drawing', contours }]);
  }
  protected readonly sampleShapes = [
    { name: 'rectContour', d: pathD([rectContour(0, 10, 100, 80, 14)]) },
    { name: 'ellipseContour', d: pathD([ellipseContour(50, 50, 50, 36)]) },
    { name: 'polygonContour', d: pathD([polygonContour(0, 0, 100, 100, 6)]) },
    { name: 'starContour', d: pathD([starContour(0, 0, 100, 100, 5, 0.45)]) },
    { name: 'archContour', d: pathD([archContour(15, 0, 70, 100)]) },
  ];
  protected readonly toolbarApi: ApiRow[] = [
    { name: 'ui-floating-toolbar: label', type: 'string', default: 'required', desc: 'Names the toolbar for screen readers.' },
    { name: 'anchor', type: 'UiToolbarRect | null', default: 'null', desc: 'What it sits by, in the container\'s px (uiRotatedBounds for a turned box); null hides it.' },
    { name: 'avoid', type: 'UiToolbarRect | null', default: 'null', desc: 'The frame around the design. With room beside it, the bar stands there, level with the anchor, on the side the anchor is nearer to.' },
    { name: 'orientation', type: '\'auto\' | \'horizontal\' | \'vertical\'', default: 'auto', desc: 'Auto: a column beside avoid when it fits, else a row.' },
    { name: 'bounds', type: 'UiToolbarRect | null', default: 'null', desc: 'The area it stays inside; null is the container.' },
    { name: 'placement', type: '\'top\' | \'bottom\'', default: 'top', desc: 'The side of the anchor it tries first.' },
    { name: 'gap / gapAbove / margin', type: 'number', default: '12 / gap / 8', desc: 'Px to the anchor, above it (room for a rotate knob), and to the bounds.' },
    { name: 'quiet', type: 'boolean', default: 'false', desc: 'Out of sight and out of the pointer\'s way during a gesture; back 120 ms after it ends.' },
    { name: 'moveTo(rect)', type: 'method', default: '—', desc: 'Follow a drag at the screen\'s frame rate without change detection; the next anchor takes over again.' },
    { name: 'side()', type: 'Signal<UiToolbarSide>', default: 'top', desc: 'Where it ended up: top, bottom, left, right or over.' },
    { name: '*uiToolbarItem="label; group; keepOpen"', type: 'structural directive', default: '—', desc: 'One control. Its label shows beside it under More; group puts a divider before it; keepOpen keeps More open when it is pressed.' },
    { name: 'ui-tool-rail: tools / more', type: 'UiTool[]', default: 'required / []', desc: 'The tools, and the ones that always live under More.' },
    { name: 'value', type: 'string | null', default: 'null', desc: 'The tool in use. The rail reports a press and never changes it.' },
    { name: 'orientation / floating', type: '\'vertical\' | \'horizontal\' / boolean', default: 'vertical / true', desc: 'Which way it runs; whether it has a raised surface of its own.' },
    { name: 'moreLabel', type: 'string', default: 'strings.more', desc: 'The More button\'s name, on both.' },
  ];
  protected readonly toolbarOutputs: ApiRow[] = [
    { name: 'toolSelect', type: 'UiTool', desc: 'ui-tool-rail: a tool was pressed, in the rail or under More.' },
  ];
  protected readonly toolbarShapes = `interface UiToolbarRect { x: number; y: number; w: number; h: number; }
interface UiTool {
  id: string; label: string; icon: IconSvgObject;
  disabled?: boolean; group?: boolean; shortcut?: string;
  toggle?: boolean;  // false: it only acts, with no pressed state
  anchor?: string;   // a guided tour anchor
}
uiPlaceToolbar(anchor, size, bounds, options?) // where a bar goes, as { x, y, side }`;
  protected readonly pathApi: ApiRow[] = [
    { name: 'box', type: 'UiBox | null', default: 'null', desc: 'In place (0.132.0): the surface lies over this box of your own stage (position, size and turn, in stage units), transparent and without chrome, and the stage does the panning and zooming. Null: the editor in its own window.' },
    { name: 'scale / pointerScale', type: 'number / number | null', default: '1 / null', desc: 'In place: layout px and screen px per stage unit, as on ui-transform-box. Points, handles and lines keep their size on screen.' },
    { name: 'paint', type: 'boolean', default: 'true', desc: 'In place: draw the items\' fills; false leaves only the outline and its points over your own drawing.' },
    { name: 'items', type: 'UiPathItem[]', default: 'required', desc: '{ id, contours, fill?, op?, name? }. Never mutated.' },
    { name: 'width / height', type: 'number', default: '100 / 100', desc: 'The artboard, in editor units; the view fits it on first layout and on fit().' },
    { name: 'mode', type: "'objects' | 'points' | 'pen' | 'draw'", default: "'objects'", desc: 'What a press does.' },
    { name: 'selectedId', type: 'string | null', default: 'null', desc: 'Two-way (`[(selectedId)]`). The selected item.' },
    { name: 'selectedPoint / selectedPoints', type: 'UiPointRef | null / UiPointRef[]', default: 'null / []', desc: 'Two-way (`[(selectedPoint)]`, `[(selectedPoints)]`). The point being worked on, and every selected point.' },
    { name: 'brush', type: 'UiBrush', default: "{ kind: 'pen', size: 4 }", desc: 'pen, marker, pencil, brush, calligraphy or eraser, and its width.' },
    { name: 'fill', type: 'string | null', default: 'null', desc: 'Paint for ink as it goes down and for items the pen makes.' },
    { name: 'fingerDraws', type: "boolean | 'auto'", default: "'auto'", desc: 'After a pen is seen, fingers pan instead of drawing (palm rejection).' },
    { name: 'snapToShape / freeHandles / lockAspect', type: 'boolean', default: 'true / false / false', desc: 'Hold-to-snap strokes; handles move independently (Alt for touch); keep proportions when scaling.' },
    { name: 'loupe', type: 'boolean', default: 'true', desc: 'Draw mode: while a finger paints, a round magnifier beside it shows what is under the fingertip at twice the zoom, with the brush outline in the middle. It sits up and to the left of the finger and flips side near an edge. Never for a mouse or pen.' },
    { name: 'straightLine', type: 'boolean', default: 'false', desc: 'Draw mode: every press after the first strokes straight from where the last stroke ended, as Shift-click does (a "straight line" button for phones). Shift + drag goes straight to where the drag starts, then on freehand in the same stroke.' },
    { name: 'clearLineStart()', type: 'method', default: '', desc: 'Forget where the last stroke ended (it is also forgotten on another brush or mode, and on any items change that is not a stroke being kept, such as an undo).' },
    { name: 'showArtboard / label', type: 'boolean / string', default: "true / 'Shape editor'", desc: 'Draw the artboard; accessible name.' },
    { name: 'fit() / zoomBy(f) / selectAllPoints()', type: 'method', default: '', desc: 'Frame the artboard and everything drawn; zoom by a factor about the centre; select every point of the selected item.' },
    { name: 'finishPen(closed) / undoPenPoint() / cancelPen()', type: 'method', default: '', desc: 'Pen-mode controls for a toolbar.' },
    { name: 'penCount', type: 'Signal<number>', default: '', desc: 'Points placed so far by the pen, to enable those toolbar buttons.' },
  ];
  protected readonly imageApi: ApiRow[] = [
    { name: 'src', type: 'string', default: 'required', desc: 'The picture: a URL (loaded with CORS, so the server must allow it) or a data: / blob: URL.' },
    { name: 'mode', type: "'crop' | 'erase' | 'restore'", default: "'erase'", desc: 'Two-way. What a drag does.' },
    { name: 'brushSize', type: 'number', default: '40', desc: 'Two-way. The brush diameter in image pixels; [ and ] step it.' },
    { name: 'brushSoftness', type: 'number', default: '0.3', desc: 'Two-way. 0 is a hard edge, 1 fades out from the centre.' },
    { name: 'aspect', type: 'number | null', default: 'null', desc: 'Width / height the crop keeps (1, 4 / 5, 16 / 9). Setting it reshapes the crop around its centre, as an undo step.' },
    { name: 'crop', type: 'UiImageCrop | null', default: 'null', desc: 'Two-way. The crop in image pixels; null until loaded, then the whole picture unless the host set one.' },
    { name: 'label', type: 'string', default: "'Picture editor'", desc: 'Accessible name.' },
    { name: 'fingerDraws', type: "boolean | 'auto'", default: "'auto'", desc: "Whether a finger paints. 'auto': until a pen is used, then fingers only pan and zoom." },
    { name: 'loupe', type: 'boolean', default: 'true', desc: 'While a finger erases or restores, a round magnifier beside it shows what is under the fingertip at twice the zoom, with the brush outline in the middle. It sits up and to the left of the finger and flips side near an edge. Never for a mouse or pen.' },
    { name: 'straightLine', type: 'boolean', default: 'false', desc: 'Every press after the first paints straight from where the last stroke ended, as Shift-click does (a "straight line" button for phones). Undo, redo, reset and another mode forget the point.' },
    { name: 'naturalWidth / naturalHeight', type: 'Signal<number>', default: '0', desc: 'Read-only. The working copy\'s size (the picture\'s, unless scaled down to 4096 px).' },
    { name: 'loaded / canUndo / canRedo / dirty', type: 'Signal<boolean>', default: 'false', desc: 'Read-only. dirty: anything erased or cropped compared with the original.' },
    { name: 'undo() / redo() / reset()', type: 'method', default: '—', desc: 'reset() goes back to the original picture, uncropped, as one undo step.' },
    { name: 'zoomBy(f) / fit() / resetCrop()', type: 'method', default: '—', desc: 'fit() frames the whole picture in crop mode and the crop otherwise.' },
    { name: 'toBlob(type?, quality?)', type: 'Promise<Blob>', default: "'image/png'", desc: 'The crop with erased pixels transparent, at the working resolution.' },
  ];
  protected readonly imageOutputs: ApiRow[] = [
    { name: 'changed', type: 'void', desc: 'After each committed stroke or crop change, and after undo, redo and reset.' },
    { name: 'loadError', type: 'unknown', desc: 'The picture could not be loaded or read (a URL served without CORS).' },
  ];
  protected readonly imageShapes = `interface UiImageCrop { x: number; y: number; width: number; height: number; } // image pixels
type UiImageEditorMode = 'crop' | 'erase' | 'restore';
// Undo keeps per-stroke diffs: the 64 x 64 mask tiles a stroke touched, before and after, run-length
// encoded; up to 100 steps within 64 MB.
// Custom decoding (and tests) can replace the <img> + <canvas> through UI_IMAGE_EDITOR_BACKEND.`;
  protected readonly pathOutputs: ApiRow[] = [
    { name: 'itemsChange', type: 'UiPathItem[]', desc: 'A finished edit: the whole list, for the host to keep (and undo).' },
    { name: 'itemsPreview', type: 'UiPathItem[] | null', desc: 'In place: the items as a gesture has them now, for your own drawing to follow; null when it ends (0.132.0).' },
    { name: 'emptyTap', type: '{ clientX, clientY, pointerType }', desc: 'In place: a tap outside every item and point, usually the way out (0.132.0).' },
    { name: 'stroke', type: 'UiInkStroke', desc: 'A finished draw-mode stroke: samples, brush, painted pieces, and the snapped shape if any.' },
    { name: 'pointTap', type: 'UiPointRef', desc: 'A point was tapped (not dragged), e.g. to pick ends to join.' },
    { name: 'penDetected', type: 'void', desc: 'A pen touched the surface for the first time.' },
  ];
  protected readonly pathHelpersApi: ApiRow[] = [
    { name: 'rectContour / polygonContour / starContour / archContour', type: '(x, y, w, h, …) => UiPathContour', default: '', desc: 'Ready-made outlines in a box (rect takes a corner radius, polygon a side count, star spikes and inner ratio).' },
    { name: 'ellipseContour(cx, cy, rx, ry)', type: 'UiPathContour', default: '', desc: 'An ellipse from its centre and radii.' },
    { name: 'itemOp(item)', type: 'UiPathOp', default: '', desc: "How an item combines with those below: 'add', 'cut', 'intersect' or 'exclude' (reads the older cut flag too)." },
    { name: 'pathD(contours) / segmentPathD(contour, i)', type: 'string', default: '', desc: 'SVG path data for a whole item, or one segment.' },
    { name: 'pathBounds / flattenContour / contourArea / insideContour', type: 'measure', default: '', desc: 'Bounding box (null when empty), a polyline approximation, signed area, point-in-outline.' },
    { name: 'translateContours / scaleContours / rotateContours / mapContours', type: 'transform', default: '', desc: 'Return moved copies; inputs are never mutated.' },
    { name: 'insertPoint / deletePoint / deletePoints / movePoint / movePoints / moveHandle / pullHandles', type: 'edit points', default: '', desc: 'What the editor does on each gesture, available to toolbars and keyboard shortcuts. The plural forms take a list of UiPointRef (movePoints also dx, dy).' },
    { name: 'toggleSmooth / toggleClosed / breakAt / joinEnds / reverseContour / orientContours', type: 'edit outlines', default: '', desc: 'Corner/curve, open/close, cut and join, direction for fill rules.' },
    { name: 'nearestOnPath / pointOnSegment / segmentCount / allPoints', type: 'query', default: '', desc: 'Hit-testing and walking an outline.' },
    { name: 'recognizeShape(samples)', type: 'UiInkShape | null', default: '', desc: 'Reads a stroke as a line, ellipse or polygon (rectangle, triangle…), or null.' },
    { name: 'inkArea / inkD / inkRadii / inkRadiusAt / inkPiece / pieceD / convexHull', type: 'ink', default: '', desc: 'Turn pressure samples into a painted outline, piece by piece.' },
    { name: 'shapeSamples / thinSamples', type: 'ink', default: '', desc: 'A recognised shape back into samples; merge samples closer than a spacing.' },
    { name: 'brushSteadiness / brushUsesPressure / simulatedPressure', type: 'brush', default: '', desc: 'How each brush smooths and responds; pressure from speed for a mouse or finger.' },
  ];
  protected readonly icons = { rotate: RotateClockwiseIcon, scale: ArrowExpand01Icon, opacity: DropletIcon };

  // Number
  protected nx = 40;
  protected ny = 24;
  protected nw = 160;
  protected ns = 1;
  protected nr = 0;
  protected na = 1;

  // Resize
  protected readonly panel = signal(160);

  protected readonly transformApi: ApiRow[] = [
    { name: 'box', type: 'UiBox', default: 'required', desc: 'x, y, w, h and rotate (degrees) in stage units.' },
    { name: 'scale', type: 'number', default: '1', desc: 'Layout pixels per stage unit.' },
    { name: 'pointerScale', type: 'number | null', default: 'null', desc: 'Screen pixels per unit when the stage is itself CSS-scaled; pointer movement is divided by it. Falls back to scale. The line, handles, knob and their hit areas keep their size on screen at any value (0.132.0).' },
    { name: 'resizable / rotatable', type: 'boolean', default: 'true', desc: 'Show resize handles / the rotation knob.' },
    { name: 'lockAspect', type: 'boolean', default: 'false', desc: 'Always keep proportions (Shift does it per drag).' },
    { name: 'minSize', type: 'number', default: '4', desc: 'Smallest width and height, in units.' },
    { name: 'cornersOnly', type: 'boolean', default: 'false', desc: 'Only the four corner handles.' },
    { name: 'showSize', type: 'boolean', default: 'false', desc: 'Show a W × H readout while resizing.' },
    { name: 'disabled', type: 'boolean', default: 'false', desc: 'Hide the handles and ignore pointer, pinch and keys.' },
    { name: 'label', type: 'string', default: "''", desc: "Accessible name; 'Selected element' when empty." },
    { name: 'startPinch(a, b)', type: 'method', default: '', desc: 'Start a pinch from two pointers that landed off the box.' },
    { name: '--ui-transform-line / --ui-transform-width', type: 'CSS colour / length', default: 'a soft primary / 1px', desc: 'The outline, set on the element or a parent (0.132.0).' },
    { name: 'ui-snap-guides: guides / scale', type: 'UiGuide[] / number', default: '[] / 1', desc: 'Draws the guides uiSnap returns over the stage.' },
    { name: 'uiSnap(moving, targets, threshold, extra?)', type: 'function', default: '', desc: 'Edges-and-centres snapping; returns { dx, dy, guides }.' },
    { name: 'uiRotatedBounds(box)', type: 'function', default: '', desc: 'The axis-aligned bounds of a rotated box, to snap with.' },
    { name: 'uiResizeCursor(sx, sy, rotate)', type: 'function', default: '', desc: 'The resize cursor for a handle on a turned box (the nearest of ns / nesw / ew / nwse), for hosts with their own handles.' },
    { name: 'UI_ROTATE_CURSOR', type: 'string', default: '', desc: 'The rotate cursor (an SVG curved arrow, grab where custom cursors do not load).' },
  ];
  protected readonly transformOutputs: ApiRow[] = [
    { name: 'transformStart', type: "'move' | 'resize' | 'rotate'", desc: 'A drag or pinch began.' },
    { name: 'transform', type: 'UiBox', desc: 'Every pointer move.' },
    { name: 'transformEnd', type: 'UiBox', desc: 'Once on release, or after a key nudge, resize or rotate.' },
    { name: 'activate', type: 'void', desc: 'Double-click, e.g. start editing text.' },
    { name: 'tap', type: 'UiTransformTap', desc: 'The body was pressed and released without moving, so the host can pass the click to what is beneath.' },
  ];
  protected readonly demoEnd = signal(700);
  protected readonly demoLength = signal(1000);
  protected onEnd(e: { end: number; final: boolean }): void {
    this.demoEnd.set(Math.round(e.end));
    if (e.end > this.demoLength() - 40) this.demoLength.update((l) => l + 200);
    if (e.final) this.demoLength.set(Math.max(1000, Math.round(e.end) + 200));
  }
  protected readonly sequencerApi: ApiRow[] = [
    { name: 'rows', type: 'UiSequencerRow[]', default: '[]', desc: 'id, label, start, end, keyframes (at 0…1 within the bar), depth, muted, locked, kind, fixed (no trim edges), quiet (a thin line, for what is there the whole time), expandable and expanded (an arrow that reports rowToggle; the host adds or leaves out the rows inside).' },
    { name: 'thumbnails', type: '(string | null)[]', default: '[]', desc: 'Pictures under the ruler as one film, evenly spaced over the length, shaded past the end; null is a quiet placeholder (0.132.0).' },
    { name: 'length', type: 'number', default: '100', desc: 'Timeline length in units.' },
    { name: 'markers', type: 'UiSequencerMarker[]', default: '[]', desc: 'Ruler markers; also snap targets.' },
    { name: 'showLabels', type: 'boolean', default: 'true', desc: 'Off: bars only. Tap a bar for its name (with hide/lock), hold to lift it and drag both ways, pinch to zoom.' },
    { name: 'compact', type: 'boolean', default: 'false', desc: 'Narrow screens: the label column shows only the grip, name and visibility toggle.' },
    { name: 'end', type: 'number | null', default: 'null', desc: 'Where the content ends; the rest of the timeline is shaded.' },
    { name: 'endDraggable / endLabel', type: 'boolean / string', default: "false / 'Drag to change where it ends'", desc: 'Give the End a grip; drags and arrow keys report (endChange), not clamped to length so the host can grow it.' },
    { name: 'title / emptyText', type: 'string', default: "'Layers' / 'Nothing here yet'", desc: 'Label column heading and the empty message.' },
    { name: 'labelWidth / rowHeight', type: 'number', default: '200 / 30', desc: 'Label column width and row height in px. Rows are never shorter than 25px, so each bar (the lane less its 1px divider) is a 24px-tall target; keyframe diamonds sit in a 24x24 target.' },
    { name: 'snapPixels', type: 'number', default: '6', desc: 'Snap distance in screen px.' },
    { name: 'keyStep', type: 'number', default: '0.01', desc: 'Keyboard step as a fraction of length.' },
    { name: 'reorderable', type: 'boolean', default: 'true', desc: 'Rows can be reordered by their grip.' },
    { name: 'playhead', type: 'number', default: '0', desc: 'Two-way (`[(playhead)]`). Playhead position in units.' },
    { name: 'selectedRowId / selectedKeyframeId', type: 'string | null', default: 'null', desc: 'Two-way (`[(selectedRowId)]`, `[(selectedKeyframeId)]`). The selected bar and diamond. A row chosen from outside is scrolled into view (0.132.0).' },
    { name: 'zoom', type: 'number', default: '1', desc: 'Two-way (`[(zoom)]`). 1 fits the width; larger zooms in and scrolls. Pinch or Ctrl + wheel changes it.' },
    { name: 'maxZoom', type: 'number', default: '16', desc: 'Largest zoom.' },
  ];
  protected readonly sequencerOutputs: ApiRow[] = [
    { name: 'rangeChange', type: 'UiSequencerRangeChange', desc: 'Bar moved or trimmed; final is true once, on release.' },
    { name: 'keyframeChange', type: 'UiSequencerKeyframeChange', desc: 'Diamond retimed; final is true once, on release.' },
    { name: 'keyframeDelete', type: '{ rowId, keyframeId }', desc: 'Delete pressed on a focused diamond.' },
    { name: 'keyframeMenu', type: 'UiSequencerKeyframeRef', desc: 'Right-click or the context-menu key on a diamond.' },
    { name: 'rowReorder', type: '{ rowId, toIndex }', desc: 'A row was dropped at a new index, counted in the rows given.' },
    { name: 'rowToggle', type: 'string', desc: 'The arrow of an expandable row was pressed (0.132.0).' },
    { name: 'muteToggle / lockToggle', type: 'string', desc: 'Eye or lock button for a row id.' },
    { name: 'scrub', type: 'number', desc: 'A click on an empty part of a lane or the ruler, after the playhead moved there.' },
    { name: 'endChange', type: '{ end, final }', desc: 'The End was dragged or moved with the keys.' },
  ];
  protected readonly scrubAt = signal(600);
  protected readonly scrubZoom = signal(0.25);
  protected readonly scrubMarkers = [{ at: 0, label: 'Screen 1' }, { at: 844, label: 'Screen 2' }, { at: 1688, label: 'Screen 3' }, { at: 2532, label: 'Screen 4' }];
  protected readonly scrubTicks = [{ at: 400 }, { at: 900 }, { at: 1800, active: true }];
  protected readonly scrubLanes = [{ start: 0, end: 900 }, { start: 300, end: 1500, selected: true }, { start: 1200, end: 2100 }, { start: 1700, end: 2600 }];
  protected readonly scrubPresses = signal(0);
  protected readonly scrubberApi: ApiRow[] = [
    { name: 'fit', type: 'boolean', default: 'false', desc: 'The whole length fits the width and the playhead moves over it: a press jumps there, a drag follows the pointer; zoom does not apply (0.132.0).' },
    { name: 'thumbnails', type: '(string | null)[]', default: '[]', desc: 'Pictures along the strip as one film, evenly spaced over the length, behind the lanes; null is a quiet placeholder (0.132.0).' },
    { name: 'length', type: 'number', default: '100', desc: 'Length in units.' },
    { name: 'value', type: 'number', default: '0', desc: 'Two-way (`[(value)]`). Position under the playhead.' },
    { name: 'zoom', type: 'number', default: '0.25', desc: 'Two-way (`[(zoom)]`). Pixels per unit; a pinch changes it.' },
    { name: 'minZoom / maxZoom', type: 'number', default: '0.02 / 4', desc: 'Pinch limits.' },
    { name: 'markers', type: 'UiScrubberMarker[]', default: '[]', desc: 'Labelled segments along the strip.' },
    { name: 'ticks', type: 'UiScrubberTick[]', default: '[]', desc: 'Points of interest, e.g. keyframes.' },
    { name: 'lanes', type: 'UiScrubberLane[]', default: '[]', desc: 'Layers as thin stacked lines — a flattened timeline.' },
    { name: 'end', type: 'number | null', default: 'null', desc: 'Where the content ends; shaded after.' },
    { name: 'label / valueText', type: 'string', default: "'Position' / ''", desc: 'Slider name and spoken value.' },
  ];
  protected readonly scrubberOutputs: ApiRow[] = [
    { name: 'settle', type: 'number', desc: 'Once, when a drag, glide, wheel or key change comes to rest.' },
    { name: 'longPress', type: 'void', desc: 'Held still; the value is put back. E.g. open the full timeline.' },
  ];
  protected readonly tokenApi: ApiRow[] = [
    { name: 'ngModel', type: 'UiTokenRun[]', default: '[]', desc: '{ text } or { token }, each optionally bold / italic.' },
    { name: 'tokenLabel', type: '(token) => string', default: 'identity', desc: 'What a chip shows.' },
    { name: 'placeholder / label', type: 'string', default: "''", desc: 'Empty-state text; accessible name.' },
    { name: 'multiline', type: 'boolean', default: 'true', desc: 'Enter inserts a line break; off keeps one line.' },
    { name: 'minHeight', type: 'string | null', default: 'null', desc: 'CSS min-height for the field.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig', desc: 'Rounded corners.' },
    { name: 'insertToken(token)', type: 'method', default: '', desc: 'Insert a chip at the caret (or the end).' },
    { name: 'focus()', type: 'method', default: '', desc: 'Focus the field with the caret at the end.' },
  ];
  protected readonly tokenOutputs: ApiRow[] = [
    { name: 'tokenClick', type: 'string', desc: 'A chip was clicked; its token value.' },
    { name: 'focusChange', type: 'boolean', desc: 'The field gained or lost focus.' },
  ];
  protected readonly numberApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", desc: 'Drag-to-scrub prefix.' },
    { name: 'ariaLabel', type: 'string', default: "''", desc: 'Accessible name when the label is too terse or an icon.' },
    { name: 'suffix', type: 'string', default: "''", desc: 'Unit after the number.' },
    { name: 'precision', type: 'number | null', default: 'null', desc: 'Decimal places kept.' },
    { name: 'steppers', type: 'boolean', default: 'true', desc: 'Show the up/down stepper buttons.' },
    { name: 'min / max / step', type: 'number', default: 'undefined / undefined / 1', desc: 'Bounds and step (scrubbing moves one step per 2px).' },
    { name: 'size / invalid / placeholder', type: "UiSize / boolean / string", default: "'md' / false / ''", desc: 'See ui-number-input on the Forms page.' },
    { name: '[uiNumberLabel]', type: 'directive', default: '', desc: 'Mark a projected icon to show (and scrub) in place of the text label.' },
  ];
  protected readonly meterApi: ApiRow[] = [
    { name: 'value / max', type: 'number', default: '0 / 100', desc: 'The measurement and the scale.' },
    { name: 'warnAt / dangerAt', type: 'number | null', default: 'null / null (max)', desc: 'Thresholds. dangerAt falls back to max.' },
    { name: 'label / valueText', type: 'string', default: "''", desc: 'Heading and how the value is written (falls back to value / max).' },
    { name: 'warnText / dangerText', type: 'string', default: "'Getting large' / 'Over the limit'", desc: 'Said alongside the colour.' },
  ];
  protected readonly deviceApi: ApiRow[] = [
    { name: 'width / height', type: 'number', default: '390 / 844', desc: 'Screen size in CSS pixels.' },
    { name: 'bezel / island', type: 'boolean', default: 'true', desc: 'Draw the phone body / the camera island (the island needs the bezel).' },
    { name: 'cornerRadius', type: 'number | null', default: 'null', desc: 'The screen\'s corner radius in px, with or without the bezel; null is 42 with it, the theme radius without (0.132.0).' },
    { name: 'maxScale', type: 'number', default: '1', desc: 'Never fit above this (zoom is not capped by it).' },
    { name: 'zoom', type: 'number', default: '1', desc: 'Multiplies the fitted scale; kept within 0.25–8. Above 1 the host scrolls both ways.' },
    { name: 'scale', type: 'Signal<number>', default: '1', desc: 'Read-only scale actually drawn (fitScale × zoom), read from a template reference (#f then f.scale()) to line overlays up with the screen.' },
    { name: 'fitScale', type: 'Signal<number>', default: '1', desc: 'Read-only scale at zoom 1 (fits the host).' },
    { name: 'scrollElement', type: 'HTMLElement', default: '—', desc: 'The element that scrolls when zoomed in (the host).' },
    { name: 'pointAt(x, y) / scrollPointTo(p, x, y)', type: 'method', default: '—', desc: 'Screen px under a client point; scroll so that point is under the client point again (call after the new zoom renders).' },
    { name: '<ng-content>', type: 'slot', default: '', desc: 'The screen content, laid out at true size.' },
  ];
  protected readonly resizeApi: ApiRow[] = [
    { name: 'size', type: 'number', default: '240', desc: 'Two-way (`[(size)]`). Panel size in px, clamped to min / max.' },
    { name: 'edge', type: "'top' | 'bottom' | 'left' | 'right'", default: "'top'", desc: 'Where the handle sits on the panel.' },
    { name: 'min / max', type: 'number', default: '0 / 10000', desc: 'Bounds in px.' },
    { name: 'snaps / snapDistance', type: 'number[] / number', default: '[] / 28', desc: 'Snap points, and how close (px) a release must be to settle on one.' },
    { name: 'label', type: 'string', default: "'Resize'", desc: 'Accessible name.' },
  ];
  protected readonly transformShapes = `interface UiBox { x: number; y: number; w: number; h: number; rotate: number; }
type UiTransformMode = 'move' | 'resize' | 'rotate';
interface UiTransformTap { clientX: number; clientY: number; shiftKey: boolean; pointerType: string; }
interface UiRect { x: number; y: number; w: number; h: number; }
interface UiGuide { orientation: 'vertical' | 'horizontal'; at: number; from: number; to: number; }
interface UiSnapResult { dx: number; dy: number; guides: UiGuide[]; }`;
  protected readonly pathShapes = `type UiPathEditorMode = 'objects' | 'points' | 'draw' | 'pen';
interface UiPathXY { x: number; y: number; }
interface UiPathPoint extends UiPathXY { in?: UiPathXY | null; out?: UiPathXY | null; }
interface UiPathContour { points: UiPathPoint[]; closed: boolean; }
type UiPathOp = 'add' | 'cut' | 'intersect' | 'exclude';
interface UiPathItem { id: string; contours: UiPathContour[]; cut?: boolean; op?: UiPathOp; fill?: string | null; name?: string; }
interface UiPathBounds { x: number; y: number; w: number; h: number; }
interface UiPointRef { contour: number; point: number; }
interface UiInkStroke { samples: UiInkSample[]; brush: UiBrush; pieces: UiPathXY[][]; shape: UiInkShape | null; }`;
  protected readonly inkShapes = `type UiBrushKind = 'pen' | 'marker' | 'pencil' | 'brush' | 'calligraphy' | 'eraser';
interface UiBrush { kind: UiBrushKind; size: number; }
interface UiInkSample extends UiPathXY { pressure: number; } // 0…1
type UiInkShape =
  | { kind: 'line'; from: UiPathXY; to: UiPathXY }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'polygon'; points: UiPathXY[] };`;
  protected readonly sequencerShapes = `interface UiSequencerKeyframe { id: string; at: number; label?: string; } // at: 0…1 within the bar
interface UiSequencerRow {
  id: string; label: string; start: number; end: number;
  keyframes?: readonly UiSequencerKeyframe[]; depth?: number; muted?: boolean; locked?: boolean; kind?: string; fixed?: boolean;
  quiet?: boolean; expandable?: boolean; expanded?: boolean;
}
interface UiSequencerMarker { at: number; label: string; }
interface UiSequencerRangeChange { rowId: string; start: number; end: number; final: boolean; }
interface UiSequencerKeyframeChange { rowId: string; keyframeId: string; at: number; final: boolean; }
interface UiSequencerKeyframeRef { rowId: string; keyframeId: string; clientX: number; clientY: number; }`;
  protected readonly scrubberShapes = `interface UiScrubberMarker { at: number; label: string; }
interface UiScrubberTick { at: number; active?: boolean; }
interface UiScrubberLane { start: number; end: number; selected?: boolean; muted?: boolean; }`;
  protected readonly resizeOutputs: ApiRow[] = [
    { name: 'resizeEnd', type: 'number', desc: 'After a drag, double-click or key.' },
  ];

  protected readonly vpNodes = [
    { id: 'trigger', label: 'Form submitted', x: 60, y: 190, w: 160, h: 64 },
    { id: 'review', label: 'Supervisor review', x: 310, y: 120, w: 170, h: 64 },
    { id: 'notify', label: 'Notify applicant', x: 560, y: 240, w: 160, h: 64 },
  ];
  protected readonly vpSelected = signal<string | null>('review');
  protected readonly vpView = signal<UiViewportView>({ x: 0, y: 0, zoom: 1 });
  protected readonly vpMinimap = computed<UiMinimapItem[]>(() =>
    this.vpNodes.map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h, active: this.vpSelected() === n.id })),
  );
  protected readonly viewportApi: ApiRow[] = [
    { name: 'contentWidth / contentHeight', type: 'number', default: '800 / 600', desc: 'World size in px.' },
    { name: 'minZoom / maxZoom', type: 'number', default: '0.25 / 2.5', desc: 'Zoom limits.' },
    { name: 'fitMinZoom / padding', type: 'number', default: '0.6 / 32', desc: 'Smallest auto-fit zoom and edge padding in px.' },
    { name: 'controls', type: 'boolean', default: 'true', desc: 'Show the zoom out / % / zoom in / fit corner toolbar.' },
    { name: 'minimap / minimapItems', type: 'boolean / UiMinimapItem[]', default: 'false / []', desc: 'Interactive overview map (shown when the host is at least 520 × 340 px).' },
    { name: 'label', type: 'string', default: "'Diagram'", desc: 'Accessible name (aria-label).' },
    { name: 'view', type: 'UiViewportView (model)', default: '{ x: 0, y: 0, zoom: 1 }', desc: 'Two-way ([(view)]) pan offset and zoom.' },
    { name: 'toWorld(clientX, clientY)', type: 'method', default: '—', desc: 'Convert pointer client coordinates into world coordinates.' },
    { name: 'fit(all?) / zoomBy(factor, cx?, cy?) / centerOn(x, y) / reveal(x, y, w, h)', type: 'methods', default: '—', desc: 'Programmatic framing and navigation.' },
  ];
  protected readonly viewportOutputs: ApiRow[] = [
    { name: 'backgroundClick', type: 'void', desc: 'Clicked empty canvas space (not after a pan).' },
  ];
  protected readonly viewportShapes = `interface UiViewportView { x: number; y: number; zoom: number; }
interface UiMinimapItem { x: number; y: number; w: number; h: number; active?: boolean; }`;

  protected readonly unused = computed(() => this.tokenInput());
}
