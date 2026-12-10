import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface UiRadioOption {
  label: string;
  value: string;
  disabled?: boolean;
  /** A second, muted line under the label (shown in both appearances). */
  description?: string;
}

let radioGroupSeq = 0;

/**
 * `ui-radio-group` — single-choice control (CVA). Built on native radio inputs
 * so keyboard interaction and group semantics are handled by the platform.
 * `appearance="card"`: each option is a bordered card (radio, bold label, description) that fills in
 * when chosen — the radio cards of a payment method, or yes/no tiles with `orientation="horizontal"`.
 */
@Component({
  selector: 'ui-radio-group',
  template: `
    <div class="ui-radio-group" role="radiogroup" [attr.aria-label]="label()" [class.row]="orientation() === 'horizontal'"
      [class.cards]="appearance() === 'card'">
      @for (opt of options(); track opt.value) {
        <label class="opt" [class.disabled]="disabled() || opt.disabled">
          <input
            type="radio"
            class="native"
            [name]="name"
            [value]="opt.value"
            [checked]="opt.value === value()"
            [disabled]="disabled() || !!opt.disabled"
            (change)="select(opt.value)"
            (blur)="onTouched()" />
          <span class="dot" aria-hidden="true"></span>
          <span class="text">
            <span class="label">{{ opt.label }}</span>
            @if (opt.description) { <span class="desc">{{ opt.description }}</span> }
          </span>
        </label>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .ui-radio-group { display: flex; flex-direction: column; gap: var(--ui-space-2); }
    .ui-radio-group.row { flex-direction: row; flex-wrap: wrap; gap: var(--ui-space-4); }
    .opt { display: inline-flex; align-items: flex-start; gap: var(--ui-space-2); cursor: pointer; font-family: var(--ui-font-default); font-size: var(--ui-font-size-md); line-height: 1.35; color: var(--ui-color-text); }
    .opt.disabled { opacity: .5; cursor: not-allowed; }
    .native { position: absolute; opacity: 0; width: 0; height: 0; }
    .dot {
      box-sizing: border-box; width: 18px; height: 18px; flex: none; margin-top: 1px; border-radius: 50%; zoom: var(--ui-density-scale);
      border: 1px solid var(--ui-control-border); background: var(--ui-color-surface);
      display: inline-flex; align-items: center; justify-content: center;
      transition: border-color var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .dot::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--ui-color-primary); transform: scale(0); transition: transform var(--ui-motion-fast) var(--ui-ease-spring); }
    .native:checked + .dot { border-color: var(--ui-color-primary); }
    .native:checked + .dot::after { transform: scale(1); }
    .native:focus-visible + .dot { box-shadow: var(--ui-focus-ring); }
    .opt:not(.disabled):hover .native:not(:checked) + .dot { border-color: var(--ui-color-primary); }
    .text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .desc { color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }

    .cards .opt {
      display: flex; gap: var(--ui-space-3); padding: var(--ui-space-3) var(--ui-space-4);
      border: 1.5px solid var(--ui-control-border); border-radius: var(--ui-radius); background: var(--ui-color-surface);
      min-height: var(--ui-size-touch); box-sizing: border-box;
      transition: border-color var(--ui-motion-fast) var(--ui-ease-standard), background var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .cards .dot { width: 22px; height: 22px; }
    .cards .dot::after { width: 10px; height: 10px; }
    .cards .label { font-weight: 600; }
    .cards.row { gap: var(--ui-space-3); }
    .cards.row .opt { flex: 1 1 7rem; }
    .cards .opt:not(.disabled):hover { border-color: var(--ui-color-primary); }
    .cards .opt:has(.native:checked) {
      border-color: var(--ui-color-primary); box-shadow: inset 0 0 0 1px var(--ui-color-primary);
      background: color-mix(in srgb, var(--ui-color-primary) 8%, var(--ui-color-surface));
    }
    /* The whole card shows the keyboard focus, not just the small radio. */
    .cards .opt:has(.native:focus-visible) { box-shadow: var(--ui-focus-ring); }
    .cards .native:focus-visible + .dot { box-shadow: none; }
    @media (prefers-reduced-motion: reduce) { .cards .opt { transition: none; } }
    /* Reduced motion calms the overshoot spring to a plain ease. */
    @media (prefers-reduced-motion: reduce) { .dot::after { transition-timing-function: var(--ui-ease-standard); } }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiRadioGroup), multi: true }],
})
export class UiRadioGroup implements ControlValueAccessor {
  options = input<UiRadioOption[]>([]);
  label = input<string>();
  orientation = input<'vertical' | 'horizontal'>('vertical');
  appearance = input<'plain' | 'card'>('plain');
  protected readonly name = `ui-radio-${radioGroupSeq++}`;

  protected readonly value = signal<string | null>(null);
  protected readonly disabled = signal(false);
  private onChange: (v: string | null) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(v: string | null): void { this.value.set(v ?? null); }
  registerOnChange(fn: (v: string | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected select(v: string): void {
    this.value.set(v);
    this.onChange(v);
  }
}
