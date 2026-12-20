import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiStepBody, UiStepper } from './stepper';

@Component({
  imports: [UiStepper, UiStepBody],
  template: `
    <ui-stepper [steps]="steps" [active]="1" [orientation]="orientation()" [variant]="variant()" tone="success" label="Progress">
      <ng-template uiStepBody let-step let-i="index" let-state="state"><span class="b">{{ i }}:{{ step.label }}:{{ state }}</span></ng-template>
    </ui-stepper>
  `,
})
class Host {
  steps = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }];
  orientation = signal<'horizontal' | 'vertical'>('vertical');
  variant = signal<'default' | 'dots'>('default');
}

function render(orientation: 'horizontal' | 'vertical', variant: 'default' | 'dots') {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.orientation.set(orientation);
  fixture.componentInstance.variant.set(variant);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('UiStepper', () => {
  it('vertical: each step shows its body with its index and state', () => {
    const el = render('vertical', 'default');
    expect([...el.querySelectorAll('.b')].map((b) => b.textContent)).toEqual(['0:One:done', '1:Two:active', '2:Three:todo']);
    expect(el.querySelector('ui-stepper')!.getAttribute('data-tone')).toBe('success');
    expect(el.querySelector('ol')!.getAttribute('aria-label')).toBe('Progress');
  });

  it('horizontal steps have no bodies', () => {
    expect(render('horizontal', 'default').querySelectorAll('.b').length).toBe(0);
  });

  it('dots: no numbers or bodies, labels kept for screen readers and as tooltips', () => {
    const el = render('vertical', 'dots');
    const steps = [...el.querySelectorAll('li.step')];
    expect(el.querySelectorAll('.b').length).toBe(0);
    expect(steps.map((s) => s.querySelector('.marker')!.textContent!.trim())).toEqual(['', '', '']);
    expect(steps.map((s) => s.getAttribute('title'))).toEqual(['One', 'Two', 'Three']);
    expect(steps[0].textContent).toContain('done');
    expect(steps[1].textContent).toContain('current');
    expect(steps[2].textContent).toContain('not reached');
  });
});

@Component({
  imports: [UiStepper],
  template: `<ui-stepper variant="list" [steps]="steps" [active]="active()" [reachable]="reachable()" label="Application steps" (stepSelect)="chosen.set($event)" />`,
})
class ListHost {
  steps = [{ label: 'Applicant' }, { label: 'Plot' }, { label: 'Project details' }, { label: 'Documents' }];
  active = signal(1);
  reachable = signal(2);
  chosen = signal<number | null>(null);
}

describe('UiStepper variant="list"', () => {
  afterEach(() => TestBed.inject(UiStringsService).set({}));

  function make() {
    const f = TestBed.createComponent(ListHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, items: () => [...el.querySelectorAll('li.item')] as HTMLElement[] };
  }

  it('marks done, current and later steps; ticks the done ones; names the list', () => {
    const { el, items } = make();
    expect(el.querySelector('ol.list')!.getAttribute('aria-label')).toBe('Application steps');
    const [one, two, three, four] = items();
    expect(one.classList.contains('done')).toBe(true);
    expect(one.querySelector('.marker svg')).not.toBeNull();
    expect(two.getAttribute('aria-current')).toBe('step');
    expect(two.classList.contains('active')).toBe(true);
    expect(three.querySelector('.marker')!.textContent!.trim()).toBe('3');
    expect(four.classList.contains('done') || four.classList.contains('active')).toBe(false);
  });

  it('reachable steps other than the current one are buttons that emit their index; the rest are not', () => {
    const { f, items } = make();
    const [one, two, three, four] = items();
    expect(two.querySelector('button')).toBeNull();
    expect(four.querySelector('button')).toBeNull();
    (three.querySelector('button') as HTMLButtonElement).click();
    expect(f.componentInstance.chosen()).toBe(2);
    (one.querySelector('button') as HTMLButtonElement).click();
    expect(f.componentInstance.chosen()).toBe(0);
    f.componentInstance.reachable.set(-1);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('li.item button').length).toBe(0);
  });

  it('says where you are for phones: "Step 2 of 4", the next step and a bar, in Dhivehi too', () => {
    const { f, el } = make();
    expect(el.querySelector('.compact-text b')!.textContent).toBe('Step 2 of 4');
    expect(el.querySelector('.compact-text span')!.textContent!.trim()).toBe('Next: Project details');
    expect((el.querySelector('.compact-bar i') as HTMLElement).style.inlineSize).toBe('50%');
    f.componentInstance.active.set(3);
    f.detectChanges();
    expect(el.querySelector('.compact-text span')).toBeNull();
    TestBed.inject(UiStringsService).set(uiStringsDv);
    f.detectChanges();
    expect(el.querySelector('.compact-text b')!.textContent).toBe('4 ފިޔަވަޅުގެ ތެރެއިން 4');
  });
});
