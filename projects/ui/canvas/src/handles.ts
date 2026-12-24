import { DestroyRef, type Signal, inject, signal } from '@angular/core';

/** Which edges a resize handle drags: -1 left/top, 1 right/bottom, 0 untouched. */
export type UiHandleSpec = { id: string; sx: -1 | 0 | 1; sy: -1 | 0 | 1 };

export const UI_HANDLES: readonly UiHandleSpec[] = [
  { id: 'nw', sx: -1, sy: -1 },
  { id: 'n', sx: 0, sy: -1 },
  { id: 'ne', sx: 1, sy: -1 },
  { id: 'e', sx: 1, sy: 0 },
  { id: 'se', sx: 1, sy: 1 },
  { id: 's', sx: 0, sy: 1 },
  { id: 'sw', sx: -1, sy: 1 },
  { id: 'w', sx: -1, sy: 0 },
];

/** An area that takes the pointer (from the box's top left, in screen px) and the dot drawn in it (from the area's own). */
export interface UiHitArea {
  left: number;
  top: number;
  width: number;
  height: number;
  dotX: number;
  dotY: number;
}

export interface UiPlacedHandle extends UiHitArea {
  handle: UiHandleSpec;
}

export interface UiHandleLayout {
  handles: UiPlacedHandle[];
  knob: UiHitArea;
  /** Length of the line from the box's top edge to the knob. */
  stem: number;
  /** How far the body's drag area reaches past the box, each side. */
  bodyX: number;
  bodyY: number;
  /** How far below the box its handles reach: where the size readout goes. */
  below: number;
}

/** Sizes on screen, in px: a mouse's, and a finger's. */
const FINE = { hit: 24, corner: 5, edge: 5, body: 24, knobHit: 30, knobAt: 23 };
const COARSE = { hit: 44, corner: 7, edge: 6, body: 44, knobHit: 44, knobAt: 36 };

/**
 * Where the handles go around a box that is `w` × `h` px on screen, and what each one's hit area is.
 *
 * The body comes first: `body` px of it (centred) always belongs to moving the object, and reaches past
 * the box when the box is smaller than that. Handles take what is left inside, up to half their size, and the
 * rest of their hit area grows outwards. A corner's dot sits on the corner until it would cover the body,
 * then moves outside. An edge handle needs a side long enough to keep clear of the corners, or a box long enough
 * in the direction it drags (the two ends of a line), and goes when its dot no longer fits on the edge.
 * `allEdges` keeps them whatever the size (during a drag, nothing vanishes from under the pointer).
 */
export function uiHandleLayout(w: number, h: number, coarse: boolean, cornersOnly = false, allEdges = false): UiHandleLayout {
  const m = coarse ? COARSE : FINE;
  const axis = (size: number) => {
    /** Px of the box, at each end, that the body doesn't need (negative: the body reaches past the box). */
    const room = (size - m.body) / 2;
    return {
      size,
      body: Math.max(0, -room),
      /** The hit area runs from here outwards (positive is outside the box). */
      from: -Math.min(room, m.hit / 2),
      /** The dot's centre, outside the corner. */
      out: Math.max(0, m.corner - room),
    };
  };
  const x = axis(w);
  const y = axis(h);

  /** Along one axis: the hit area's start and size, and the dot's centre, from the box's start. */
  const along = (a: ReturnType<typeof axis>, side: -1 | 0 | 1) => {
    if (side === 0) return { start: a.size / 2 - m.hit / 2, dot: a.size / 2 };
    if (side < 0) return { start: -a.from - m.hit, dot: -a.out };
    return { start: a.size + a.from, dot: a.size + a.out };
  };

  const edgeFits = (side: ReturnType<typeof axis>, across: ReturnType<typeof axis>) =>
    across.out === 0 && (side.size >= m.hit * 2 || across.size >= m.hit * 3);
  const shown = (s: UiHandleSpec) => {
    if (s.sx !== 0 && s.sy !== 0) return true;
    if (cornersOnly) return false;
    if (allEdges) return true;
    return s.sx === 0 ? edgeFits(x, y) : edgeFits(y, x);
  };

  const handles = UI_HANDLES.filter(shown).map((handle): UiPlacedHandle => {
    const ax = along(x, handle.sx);
    const ay = along(y, handle.sy);
    return { handle, left: ax.start, top: ay.start, width: m.hit, height: m.hit, dotX: ax.dot - ax.start, dotY: ay.dot - ay.start };
  });

  // The knob keeps clear of the top handle's hit area on a touch screen.
  const top = handles.find((p) => p.handle.id === 'n');
  const knobAt = coarse && top ? Math.max(m.knobAt, -top.top + m.knobHit / 2) : m.knobAt + y.out;
  return {
    handles,
    knob: { left: w / 2 - m.knobHit / 2, top: -knobAt - m.knobHit / 2, width: m.knobHit, height: m.knobHit, dotX: m.knobHit / 2, dotY: m.knobHit / 2 },
    stem: knobAt,
    bodyX: x.body,
    bodyY: y.body,
    below: y.out > 0 ? y.out + m.corner : 0,
  };
}

/** Whether the main pointer is a finger, kept up to date (a tablet's keyboard comes and goes). Call in an injection context. */
export function uiCoarsePointer(): Signal<boolean> {
  const query = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : null;
  const coarse = signal(query?.matches ?? false);
  if (query?.addEventListener) {
    const update = () => coarse.set(query.matches);
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  }
  return coarse.asReadonly();
}
