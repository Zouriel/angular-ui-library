import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { By } from '@angular/platform-browser';
import { UiScrollFade } from '@zouriel/ui/behaviors';
import { UiTopicFilter, type UiTopicFilterItem } from './topic-filter';

@Component({
  imports: [UiTopicFilter],
  template: `
    <ui-topic-filter
      [topics]="topics()"
      [(value)]="value"
      [total]="total()"
      [label]="label()" />
  `,
})
class TopicFilterHost {
  topics = signal<UiTopicFilterItem[]>([
    { value: 'permits', label: 'Permits', count: 12 },
    { value: 'marina', label: 'Harbourside Marina' },
  ]);
  value = signal('');
  total = signal<number | null>(null);
  label = signal('Service topics');
}

describe('UiTopicFilter', () => {
  it('fades the phone chip row at an edge with more chips past it, so a cut chip reads as swipe for more', () => {
    const f = TestBed.createComponent(TopicFilterHost);
    f.detectChanges();
    const row = f.debugElement.query(By.css('.chips'));
    const fade = row.injector.get(UiScrollFade);
    expect(fade.size()).toBe(40);
    Object.defineProperty(row.nativeElement, 'clientWidth', { get: () => 200 });
    Object.defineProperty(row.nativeElement, 'scrollWidth', { get: () => 600 });
    fade.update();
    expect(fade.more()).toEqual({ start: false, end: true });
  });

  it('renders All first and pressed by default, with optional total and topic counts', () => {
    const f = TestBed.createComponent(TopicFilterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const chips = Array.from(el.querySelectorAll('.chips button')) as HTMLButtonElement[];
    const side = Array.from(el.querySelectorAll('.side button')) as HTMLButtonElement[];
    expect(chips.length).toBe(3);
    expect(side.length).toBe(3);

    expect(f.componentInstance.value()).toBe('');
    expect(chips[0].textContent?.trim()).toBe('All');
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');
    expect(chips[0].querySelector('.n')).toBeNull();
    expect(side[0].getAttribute('aria-pressed')).toBe('true');
    expect(side[0].querySelector('.n')).toBeNull();

    expect(chips[1].querySelector('.n')?.textContent?.trim()).toBe('12');
    expect(chips[2].querySelector('.n')).toBeNull();
    expect(side[1].querySelector('.n')?.textContent?.trim()).toBe('12');
    expect(side[2].querySelector('.n')).toBeNull();

    f.componentInstance.total.set(18);
    f.detectChanges();
    expect(chips[0].querySelector('.n')?.textContent?.trim()).toBe('18');
    expect(side[0].querySelector('.n')?.textContent?.trim()).toBe('18');
  });

  it('syncs two-way value and pressed state between chips and side list', () => {
    const f = TestBed.createComponent(TopicFilterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const chips = Array.from(el.querySelectorAll('.chips button')) as HTMLButtonElement[];
    const side = Array.from(el.querySelectorAll('.side button')) as HTMLButtonElement[];

    chips[1].click();
    f.detectChanges();

    expect(f.componentInstance.value()).toBe('permits');
    expect(chips.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(side.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);

    side[2].click();
    f.detectChanges();

    expect(f.componentInstance.value()).toBe('marina');
    expect(chips.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(side.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
  });

  it('sets group roles, aria-label, and button type on both layouts', () => {
    const f = TestBed.createComponent(TopicFilterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    const chipsGroup = el.querySelector('.chips')!;
    const sideGroup = el.querySelector('.side')!;
    expect(chipsGroup.getAttribute('role')).toBe('group');
    expect(chipsGroup.getAttribute('aria-label')).toBe('Service topics');
    expect(sideGroup.getAttribute('role')).toBe('group');
    expect(sideGroup.getAttribute('aria-label')).toBe('Service topics');

    const buttons = Array.from(el.querySelectorAll('button')) as HTMLButtonElement[];
    for (const button of buttons) {
      expect(button.getAttribute('type')).toBe('button');
    }
  });

  it('supports keyboard focus activation and toggling in RTL', () => {
    const f = TestBed.createComponent(TopicFilterHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    el.setAttribute('dir', 'rtl');
    document.body.appendChild(el);

    const chips = Array.from(el.querySelectorAll('.chips button')) as HTMLButtonElement[];
    expect(chips.length).toBe(3);

    chips[1].focus();
    expect(document.activeElement).toBe(chips[1]);
    chips[1].click();
    f.detectChanges();

    expect(f.componentInstance.value()).toBe('permits');
    expect(chips[1].getAttribute('aria-pressed')).toBe('true');

    el.remove();
  });
});
