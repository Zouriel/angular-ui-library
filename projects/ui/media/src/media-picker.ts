import { Component, computed, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UiButton } from '@zouriel/ui/button';
import { UiSearchInput } from '@zouriel/ui/form';
import { UiImagePicker, type UiImagePickerItem } from './image-picker';

export interface UiMediaItem {
  id: string;
  src: string;
  /** The image's text alternative; shown under the tile so a missing or poor one is noticed. */
  alt: string;
  /** The image is decoration only (empty alt on purpose). */
  decorative?: boolean;
  caption?: string;
  /** `src` is a video (0.130.1), such as a hero's background clip; its tile shows the first frame. */
  video?: boolean;
}

export interface UiMediaPickerLabels {
  search: string;
  upload: string;
  decorative: string;
  empty: string;
  selected: string;
}

const defaultLabels: UiMediaPickerLabels = {
  search: 'Search images',
  upload: 'Upload',
  decorative: 'Decorative (no alt text)',
  empty: 'No images match your search.',
  selected: 'Selected',
};

/**
 * `ui-media-picker` — choose an image from a media library (a CMS editor): search, upload, and a grid
 * whose captions are the alt text, so an editor sees at once which images lack a description.
 * Upload only reports the files (`upload`); the app stores them and adds them to `items`.
 */
@Component({
  selector: 'ui-media-picker',
  imports: [FormsModule, UiButton, UiSearchInput, UiImagePicker],
  template: `
    <div class="toolbar">
      <ui-search-input class="search" [(ngModel)]="query" [label]="resolvedLabels().search" />
      <ui-button variant="outline" [loading]="uploading()" [disabled]="uploading()"
        (click)="fileInput.click()">{{ resolvedLabels().upload }}</ui-button>
      <input #fileInput class="file-input" type="file" tabindex="-1" aria-hidden="true"
        [accept]="accept()" [multiple]="multipleUpload()" (change)="onFiles($event)" />
    </div>
    <ui-image-picker [items]="pickerItems()" [captions]="true" [selectedId]="selected()"
      [emptyText]="resolvedLabels().empty" [loading]="loading()" (pick)="onPick($event)" />
    @if (selectedItem(); as item) {
      <p class="details" aria-live="polite">{{ resolvedLabels().selected }}: {{ item.decorative ? resolvedLabels().decorative : item.alt }}@if (item.caption) { <span> — {{ item.caption }}</span> }</p>
    }
  `,
  styles: `
    :host { display: block; }
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-3); margin-block-end: var(--ui-space-4); }
    .search { flex: 1 1 240px; min-inline-size: 160px; }
    .file-input { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .details { margin: var(--ui-space-3) 0 0; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-sm); }
  `,
})
export class UiMediaPicker {
  readonly items = input<UiMediaItem[]>([]);
  readonly query = model('');
  /** Filter `items` by `query` (alt text and caption) here; off when the app searches itself. */
  readonly filterLocally = input(true);
  readonly selected = model<string | null>(null);
  readonly accept = input('image/*');
  readonly multipleUpload = input(false);
  readonly uploading = input(false);
  readonly loading = input(false);
  readonly labels = input<Partial<UiMediaPickerLabels>>({});
  readonly upload = output<File[]>();
  readonly pick = output<UiMediaItem>();

  protected readonly resolvedLabels = computed<UiMediaPickerLabels>(() => ({ ...defaultLabels, ...this.labels() }));

  protected readonly pickerItems = computed<UiImagePickerItem[]>(() => {
    const q = this.query().trim().toLowerCase();
    const decorative = this.resolvedLabels().decorative;
    return this.items()
      .filter((item) => !this.filterLocally() || !q || `${item.alt} ${item.caption ?? ''}`.toLowerCase().includes(q))
      .map((item) => ({ id: item.id, src: item.src, video: item.video, label: item.decorative ? decorative : item.alt }));
  });

  protected readonly selectedItem = computed(() => this.items().find((item) => item.id === this.selected()) ?? null);

  protected onPick(item: UiImagePickerItem): void {
    const original = this.items().find((candidate) => candidate.id === item.id);
    if (!original) return;
    this.selected.set(original.id);
    this.pick.emit(original);
  }

  protected onFiles(event: Event): void {
    const field = event.target as HTMLInputElement;
    this.upload.emit(Array.from(field.files ?? []));
    field.value = '';
  }
}
