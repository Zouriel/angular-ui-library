import { DestroyRef } from '@angular/core';

/**
 * Re-runs `check` whenever any of `elements` (or the children of `watchChildren`) change size, after fonts load,
 * and when children are added or removed. Used by the navbar and the official banner to decide whether a row of
 * links fits on one line, in any language, instead of guessing a breakpoint.
 */
export function observeFit(elements: () => Element[], watchChildren: Element | null, check: () => void, destroyRef: DestroyRef): void {
  if (typeof ResizeObserver === 'undefined') return;
  const resize = new ResizeObserver(() => check());
  const observeAll = () => {
    resize.disconnect();
    for (const element of elements()) resize.observe(element);
    for (const child of Array.from(watchChildren?.children ?? [])) resize.observe(child);
  };
  observeAll();
  const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => { observeAll(); check(); });
  if (watchChildren) mutations?.observe(watchChildren, { childList: true });
  (watchChildren?.ownerDocument as Document | undefined)?.fonts?.ready.then(() => check());
  check();
  destroyRef.onDestroy(() => { resize.disconnect(); mutations?.disconnect(); });
}
