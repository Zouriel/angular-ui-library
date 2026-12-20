import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { UiFormField } from './form-field';
import { UiChipInput } from './chip-input';
import { UiInput } from './input';

@Component({
  imports: [ReactiveFormsModule, UiFormField, UiChipInput, UiInput],
  template: `
    <ui-form-field class="tags" label="Tags"><ui-chip-input [formControl]="tags" /></ui-form-field>
    <ui-form-field class="name" label="Name"><ui-input [formControl]="name" /></ui-form-field>
    <ui-form-field class="custom" label="Custom">
      <input aria-label="Other" />
      <input data-ui-field-control id="mine" />
    </ui-form-field>
  `,
})
class Host {
  tags = new FormControl<string[]>(['angular', 'forms']);
  name = new FormControl('');
}

describe('UiFormField label association', () => {
  it('names the text field, not the first chip remove button', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;

    const tagsLabel = root.querySelector('.tags label') as HTMLLabelElement;
    const entry = root.querySelector('.tags ui-chip-input input') as HTMLInputElement;
    expect(root.querySelector('.tags ui-chip-input button')).not.toBeNull();
    expect(entry.id).toBeTruthy();
    expect(tagsLabel.htmlFor).toBe(entry.id);
    expect(tagsLabel.control).toBe(entry);

    const nameLabel = root.querySelector('.name label') as HTMLLabelElement;
    expect(nameLabel.control).toBe(root.querySelector('.name input'));

    // An element marked data-ui-field-control wins, and keeps its own id.
    const customLabel = root.querySelector('.custom label') as HTMLLabelElement;
    expect(customLabel.htmlFor).toBe('mine');
    expect(customLabel.control).toBe(root.querySelector('#mine'));
  });
});

@Component({
  imports: [ReactiveFormsModule, UiFormField, UiInput],
  template: `<ui-form-field label="Plot number"><ui-input inputId="plot" [formControl]="plot" /></ui-form-field>`,
})
class IdHost {
  plot = new FormControl('');
}

describe('UiInput inputId', () => {
  it('gives the native field the id, and the form field label keeps pointing at it', async () => {
    const f = TestBed.createComponent(IdHost);
    f.detectChanges();
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const field = root.querySelector('input') as HTMLInputElement;
    expect(field.id).toBe('plot');
    expect((root.querySelector('label') as HTMLLabelElement).control).toBe(field);
  });
});

@Component({
  imports: [UiFormField, UiInput],
  template: `
    <ui-form-field class="above" label="Priorities" hint="Choose up to three." hintPosition="above"><ui-input /></ui-form-field>
    <ui-form-field class="below" label="Name" hint="As on your ID card."><ui-input /></ui-form-field>
  `,
})
class HintHost {}

describe('UiFormField hintPosition', () => {
  it('above: the hint is ordered between the label text and the control; below (default) keeps it after the control', () => {
    const f = TestBed.createComponent(HintHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const above = el.querySelector('.above .ui-field') as HTMLElement;
    expect(above.classList.contains('hint-above')).toBe(true);
    expect(getComputedStyle(above.querySelector('.field-label')!).display).toBe('contents');
    const order = (sel: string) => Number(getComputedStyle(above.querySelector(sel)!).order);
    expect(order('.lbl')).toBeLessThan(order('.hint'));
    expect(order('.hint')).toBeLessThan(order('ui-input'));
    // The label still names the field.
    const input = above.querySelector('input')!;
    expect(above.querySelector('label')!.getAttribute('for')).toBe(input.id);
    const below = el.querySelector('.below .ui-field') as HTMLElement;
    expect(below.classList.contains('hint-above')).toBe(false);
    expect(getComputedStyle(below.querySelector('.field-label')!).display).not.toBe('contents');
    el.remove();
  });
});
