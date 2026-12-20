import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiList, UiListItem } from './list';

@Component({
  imports: [UiList, UiListItem],
  template: `<ui-list [ruled]="ruled()" [bordered]="bordered()"><ui-list-item title="One" /><ui-list-item title="Two" /></ui-list>`,
})
class Host {
  ruled = signal(true);
  bordered = signal(false);
}

describe('ui-list ruled', () => {
  it('rules the rows without a box, and gives way to bordered', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const list = () => (f.nativeElement as HTMLElement).querySelector('.ui-list')!;
    expect(list().classList.contains('ruled')).toBe(true);
    const styles = ((UiList as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
    expect(styles).toMatch(/\.ui-list\.ruled\[[^\]]+\]\s*\{[^}]*border-block: 1px solid/);
    f.componentInstance.bordered.set(true);
    f.detectChanges();
    expect(list().classList.contains('ruled')).toBe(false);
    expect(list().classList.contains('bordered')).toBe(true);
    f.componentInstance.bordered.set(false);
    f.componentInstance.ruled.set(false);
    f.detectChanges();
    expect(list().classList.contains('ruled')).toBe(false);
  });
});
