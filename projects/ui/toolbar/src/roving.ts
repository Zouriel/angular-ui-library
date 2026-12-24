import { uiLogicalKey } from '@zouriel/ui';

const FOCUSABLE = 'button, a[href], input, select, textarea, [contenteditable], [tabindex]';
/** Controls that use the arrow keys themselves: they keep their own Tab stop, and their arrows. */
const OWN_ARROWS_ROLES = new Set(['slider', 'spinbutton', 'combobox', 'textbox', 'searchbox', 'radio', 'tab', 'listbox', 'grid']);
const PLAIN_INPUTS = new Set(['button', 'checkbox', 'submit', 'reset', 'file', 'color', 'image']);
const MARK = 'data-ui-roving';

function ownsArrows(el: HTMLElement): boolean {
  if (el instanceof HTMLInputElement) return !PLAIN_INPUTS.has(el.type);
  if (el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement || el.isContentEditable) return true;
  return OWN_ARROWS_ROLES.has(el.getAttribute('role') ?? '');
}

/**
 * One Tab stop for a toolbar's buttons, with the arrow keys moving between them (WAI-ARIA toolbar). It works on
 * whatever buttons are inside `root`, projected components included, and follows them as they come and go.
 */
export class UiRovingFocus {
  private current: HTMLElement | null = null;
  private observer: MutationObserver | null = null;

  constructor(private readonly root: HTMLElement) {}

  start(): void {
    this.sync();
    this.observer ??= new MutationObserver(() => this.sync());
    this.observer.observe(this.root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  }

  stop(): void {
    this.observer?.disconnect();
    this.observer = null;
  }

  /** The buttons the arrow keys move between. */
  items(): HTMLElement[] {
    return [...this.root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
      if (ownsArrows(el) || (el as HTMLButtonElement).disabled || el.closest('[inert]')) return false;
      // Something its owner took out of the Tab order stays out.
      return el.hasAttribute(MARK) || el.getAttribute('tabindex') !== '-1';
    });
  }

  sync(): void {
    const items = this.items();
    if (!this.current || !items.includes(this.current)) this.current = items[0] ?? null;
    for (const el of items) {
      const want = el === this.current ? '0' : '-1';
      if (el.getAttribute('tabindex') !== want) el.setAttribute('tabindex', want);
      if (!el.hasAttribute(MARK)) el.setAttribute(MARK, '');
    }
  }

  /** Focus landed on something inside: that is where Tab comes back to. */
  focused(target: EventTarget | null): void {
    const el = this.items().find((i) => i === target);
    if (!el || el === this.current) return;
    this.current = el;
    this.sync();
  }

  /** Moves with the arrow keys along `orientation`, Home and End. Returns whether it did. */
  key(e: KeyboardEvent, orientation: 'horizontal' | 'vertical'): boolean {
    const items = this.items();
    const at = items.indexOf(e.target as HTMLElement);
    if (at < 0 || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return false;
    const k = orientation === 'horizontal' ? uiLogicalKey(e) : e.key;
    const next = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
    const previous = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
    let to: number;
    if (k === next) to = (at + 1) % items.length;
    else if (k === previous) to = (at - 1 + items.length) % items.length;
    else if (k === 'Home') to = 0;
    else if (k === 'End') to = items.length - 1;
    else return false;
    e.preventDefault();
    e.stopPropagation();
    items[to].focus();
    return true;
  }
}
