import { Directive } from '@angular/core';

/**
 * `uiLtr` — keeps a reference, an amount, a phone number or a plate left-to-right inside right-to-left
 * text (Dhivehi), isolated so it neither flips nor drags the words around it: `<span uiLtr>LR-2026-0042</span>`.
 */
@Directive({
  selector: '[uiLtr]',
  host: { dir: 'ltr', style: 'unicode-bidi: isolate' },
})
export class UiLtr {}
