import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiPersonCard } from './person-card';
import { UiStepCard, UiStepCards } from './step-card';

@Component({
  imports: [UiPersonCard, UiStepCards, UiStepCard],
  template: `
    <ui-person-card
      id="p1"
      role="Councillor · North ward"
      name="A. Name"
      place="North ward office"
      [src]="photo()"
      alt="A. Name"
    >
      <a person-actions href="/contact">Get in touch</a>
    </ui-person-card>
    <ui-person-card id="p2" name="B. Name" />
    <ui-step-cards label="Start a business" [columns]="4">
      <ui-step-card [number]="1" title="Find a plot" tag="City council"
        ><p>Your land must be marked for this use.</p>
        <a step-actions href="/plots">See the plots</a></ui-step-card
      >
      <ui-step-card [number]="2" title="Register for tax" tag="Tax office" tagTone="success"
        ><p>Register the business.</p></ui-step-card
      >
    </ui-step-cards>
  `,
})
class Host {
  photo = signal<string | null>(null);
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ui-person-card', () => {
  it('is an article named by the name, with role, place and actions; a placeholder icon until a photo exists', () => {
    const { f, el } = setup();
    const p1 = el.querySelector('#p1')!;
    const article = p1.querySelector('article')!;
    expect(p1.querySelector('#' + article.getAttribute('aria-labelledby'))!.textContent).toBe(
      'A. Name',
    );
    expect(p1.querySelector('h3')!.textContent).toBe('A. Name');
    expect(p1.querySelector('.role')!.textContent).toBe('Councillor · North ward');
    expect(p1.querySelector('.place')!.textContent!.trim()).toBe('North ward office');
    expect(p1.querySelector('.actions a')!.getAttribute('href')).toBe('/contact');
    expect(p1.querySelector('.portrait hugeicons-icon[aria-hidden="true"]')).not.toBeNull();
    expect(p1.querySelector('img')).toBeNull();
    f.componentInstance.photo.set('/img/a.jpg');
    f.detectChanges();
    const img = p1.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/img/a.jpg');
    expect(img.getAttribute('alt')).toBe('A. Name');
    expect(p1.querySelector('.portrait hugeicons-icon')).toBeNull();
  });

  it('leaves out the role, place and actions it is not given', () => {
    const { el } = setup();
    const p2 = el.querySelector('#p2')!;
    expect(p2.querySelector('.role')).toBeNull();
    expect(p2.querySelector('.place')).toBeNull();
    expect((p2.querySelector('.actions') as HTMLElement).children.length).toBe(0);
  });
});

describe('ui-step-cards', () => {
  it('is a named list of step cards: number, tag in its tone, title with the number for screen readers, text and action', () => {
    const { el } = setup();
    const list = el.querySelector('ui-step-cards [role="list"]')!;
    expect(list.getAttribute('aria-label')).toBe('Start a business');
    expect(
      (el.querySelector('ui-step-cards') as HTMLElement).style.getPropertyValue('--ui-step-cards'),
    ).toBe('4');
    const [one, two] = [...el.querySelectorAll('ui-step-card')];
    expect(one.getAttribute('role')).toBe('listitem');
    expect(one.querySelector('.number')!.getAttribute('aria-hidden')).toBe('true');
    expect(one.querySelector('.number')!.textContent).toBe('1');
    expect(one.querySelector('h3')!.textContent).toBe('1. Find a plot');
    expect(one.querySelector('.tag')!.textContent).toBe('City council');
    expect(one.querySelector('.tag')!.getAttribute('data-tone')).toBe('primary');
    expect(two.querySelector('.tag')!.getAttribute('data-tone')).toBe('success');
    expect(one.querySelector('.text p')!.textContent).toBe(
      'Your land must be marked for this use.',
    );
    expect(one.querySelector('.actions a')!.getAttribute('href')).toBe('/plots');
    expect((two.querySelector('.actions') as HTMLElement).children.length).toBe(0);
  });
});
