import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { UiFigureBand } from './figure-band';
import { UiHelpBand } from './help-band';
import { UiLeaderBlock } from './leader-block';
import { UiNewsCard } from './news-card';
import { UiPhotoCard } from './photo-card';
import { UiProjectCard } from './project-card';

@Component({
  imports: [UiPhotoCard, UiNewsCard, UiFigureBand, UiHelpBand, UiProjectCard, UiLeaderBlock],
  template: `
    <div class="first">
      <ui-photo-card href="/a" title="A" src="/a.jpg" loading="eager" />
      <ui-news-card href="/b" title="B" src="/b.jpg" loading="eager" />
      <ui-figure-band src="/c.jpg" loading="eager" />
      <ui-help-band heading="D" src="/d.jpg" loading="eager" />
      <ui-project-card title="E" src="/e.jpg" loading="eager" />
      <ui-leader-block quote="F" name="F" src="/f.jpg" loading="eager" />
    </div>
    <div class="later">
      <ui-photo-card href="/a" title="A" src="/a.jpg" />
      <ui-news-card href="/b" title="B" src="/b.jpg" />
      <ui-figure-band src="/c.jpg" />
      <ui-help-band heading="D" src="/d.jpg" />
      <ui-project-card title="E" src="/e.jpg" />
      <ui-leader-block quote="F" name="F" src="/f.jpg" />
    </div>
  `,
})
class Host {}

describe('card pictures: loading', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('loads first-screen pictures eagerly with high priority when asked, lazily by default', () => {
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    const el = fx.nativeElement as HTMLElement;
    const first = [...el.querySelectorAll('.first img')];
    const later = [...el.querySelectorAll('.later img')];
    expect(first).toHaveLength(6);
    expect(later).toHaveLength(6);
    for (const img of first) {
      expect(img.getAttribute('loading')).toBe('eager');
      expect(img.getAttribute('fetchpriority')).toBe('high');
    }
    for (const img of later) {
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.hasAttribute('fetchpriority')).toBe(false);
    }
  });
});
