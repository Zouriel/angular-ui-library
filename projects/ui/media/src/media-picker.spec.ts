import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiMediaPicker, type UiMediaItem } from './media-picker';

@Component({
  imports: [UiMediaPicker],
  template: `
    <ui-media-picker [items]="items()" [(query)]="query" [(selected)]="selected" [filterLocally]="filterLocally()"
      [uploading]="uploading()" (pick)="picked = $event" (upload)="uploaded = $event" />
  `,
})
class MediaHost {
  items = signal<UiMediaItem[]>([
    { id: 'a', src: '', alt: 'Harbourside banner', caption: 'Wide view' },
    { id: 'b', src: '', alt: '', decorative: true, caption: 'Texture' },
  ]);
  query = signal('');
  selected = signal<string | null>(null);
  filterLocally = signal(true);
  uploading = signal(false);
  picked: UiMediaItem | undefined;
  uploaded: File[] = [];
}

describe('UiMediaPicker', () => {
  it('draws a video item as a muted, still video tile and an image item as an img', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.componentInstance.items.set([
      { id: 'a', src: '/a.jpg', alt: 'Harbourside banner' },
      { id: 'v', src: '/clip.mp4', alt: '', decorative: true, video: true, caption: 'clip.mp4' },
    ]);
    fixture.detectChanges();
    const tiles = fixture.nativeElement.querySelectorAll('button.tile') as NodeListOf<HTMLElement>;
    expect(tiles[0].querySelector('img')!.getAttribute('src')).toBe('/a.jpg');
    expect(tiles[0].querySelector('video')).toBeNull();
    const clip = tiles[1].querySelector('video') as HTMLVideoElement;
    expect(clip.getAttribute('src')).toBe('/clip.mp4');
    expect(clip.muted).toBe(true);
    expect(clip.hasAttribute('autoplay')).toBe(false);
    expect(tiles[1].querySelector('img')).toBeNull();
  });

  it('filters by alt and caption and names decorative media', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Harbourside banner');
    expect(fixture.nativeElement.textContent).toContain('Decorative (no alt text)');
    fixture.componentInstance.query.set('wide');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('button.tile').length).toBe(1);
    fixture.componentInstance.query.set('texture');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('button.tile').length).toBe(1);
  });

  it('selects a media item and exposes its details', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('button.tile') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('a');
    expect(fixture.componentInstance.picked?.caption).toBe('Wide view');
    expect(fixture.nativeElement.querySelector('.details')?.textContent).toContain('Wide view');
  });

  it('shows the empty text when nothing matches, and every item when the app filters itself', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.query.set('nothing like this');
    fixture.detectChanges();
    expect(el.querySelectorAll('button.tile').length).toBe(0);
    expect(el.textContent).toContain('No images match your search.');
    fixture.componentInstance.filterLocally.set(false);
    fixture.detectChanges();
    expect(el.querySelectorAll('button.tile').length).toBe(2);
  });

  it('marks the picked tile pressed and names the decorative one in the details', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const tiles = [...el.querySelectorAll<HTMLButtonElement>('button.tile')];
    tiles[1].click();
    fixture.detectChanges();
    expect(tiles[1].getAttribute('aria-pressed')).toBe('true');
    expect(tiles[0].getAttribute('aria-pressed')).toBe('false');
    expect(el.querySelector('.details')!.textContent).toContain('Decorative (no alt text)');
  });

  it('reports chosen files, clears the file field, and keeps it out of the tab order', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const field = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(field.getAttribute('tabindex')).toBe('-1');
    expect(field.getAttribute('accept')).toBe('image/*');
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    Object.defineProperty(field, 'files', { value: [file], configurable: true });
    field.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.uploaded).toEqual([file]);
    expect(field.value).toBe('');
  });

  it('turns the upload button off while uploading', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = () => el.querySelector('ui-button button') as HTMLButtonElement;
    expect(button().disabled).toBe(false);
    fixture.componentInstance.uploading.set(true);
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
  });

  it('picks from the keyboard in RTL', () => {
    const fixture = TestBed.createComponent(MediaHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    el.setAttribute('dir', 'rtl');
    document.body.appendChild(el);
    const tile = el.querySelector<HTMLButtonElement>('button.tile')!;
    tile.focus();
    expect(document.activeElement).toBe(tile);
    tile.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('a');
    el.remove();
  });
});
