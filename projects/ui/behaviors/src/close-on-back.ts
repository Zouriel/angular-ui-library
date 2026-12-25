import { DestroyRef, effect, inject, untracked } from '@angular/core';

/** Marks the history entries added here, with how many layers were open at each. */
const KEY = 'uiBack';

interface Layer {
  open: () => boolean;
  close: () => void;
}

/** What is open, the topmost last. One entry in the browser's history stands for each. */
const layers: Layer[] = [];
let listening = false;
let queued = false;
/** Our own step back is under way; its popstate is not the person's. */
let moving: ReturnType<typeof setTimeout> | null = null;

const depth = (): number => Number((window.history.state as Record<string, unknown> | null)?.[KEY]) || 0;

function settleSoon(): void {
  if (queued) return;
  queued = true;
  // After the click that opened or closed something: one layer giving way to another changes nothing.
  setTimeout(() => {
    queued = false;
    if (moving) return;
    const at = depth();
    for (let i = at + 1; i <= layers.length; i++) window.history.pushState({ ...(window.history.state as object | null), [KEY]: i }, '');
    if (at > layers.length) {
      moving = setTimeout(arrived, 1000);
      window.history.go(layers.length - at);
    }
  });
}

function arrived(): void {
  if (moving) clearTimeout(moving);
  moving = null;
  settleSoon();
}

function onPop(): void {
  if (moving) return arrived();
  const refused: Layer[] = [];
  while (layers.length > depth()) {
    const top = layers.pop()!;
    top.close();
    if (top.open()) refused.unshift(top);
    if (refused.length) break;
  }
  layers.push(...refused);
  settleSoon();
}

/**
 * Lets the browser's Back button (and the phone's back gesture) close something that covers the page, instead of
 * leaving the page: a full-screen chat, a sheet, an editor. The topmost one closes first; with nothing open, Back
 * is the page's own again. Call it where `inject` works:
 *
 * ```ts
 * uiCloseOnBack(this.open, () => this.open.set(false));
 * ```
 *
 * It adds an entry to the browser's history while something is open and takes it away when it closes some other
 * way, so Back never needs pressing twice. The address doesn't change. `close` may refuse (still saving): it stays
 * open and Back asks again. Nothing uses it by itself: overlays leave the history alone unless the app asks.
 */
export function uiCloseOnBack(open: () => boolean, close: () => void): void {
  if (typeof window === 'undefined') return;
  const layer: Layer = { open: () => untracked(open), close };
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPop);
    // Reloaded with something open: that entry has nothing to close any more.
    settleSoon();
  }
  const drop = () => {
    const i = layers.indexOf(layer);
    if (i < 0) return;
    layers.splice(i, 1);
    settleSoon();
  };
  effect(() => {
    if (!open()) drop();
    else if (!layers.includes(layer)) {
      layers.push(layer);
      settleSoon();
    }
  });
  inject(DestroyRef).onDestroy(drop);
}
