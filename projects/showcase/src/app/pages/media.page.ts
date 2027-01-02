import { UiSearchInput } from '@zouriel/ui/form';
import { Component, computed, signal } from '@angular/core';
import { UiAvatar, UiBadge } from '@zouriel/ui/badge';
import { UiButton, UiIconButton } from '@zouriel/ui/button';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import PlayIcon from '@hugeicons/core-free-icons/PlayIcon';
import ViewIcon from '@hugeicons/core-free-icons/ViewIcon';
import { UiCarousel, UiCoverHero, UiSiteHero, UiGallery, UiImagePicker, UiMediaPicker, UiPosterAction, UiPosterCorner, UiPosterDetails, UiPosterGrid, UiPosterView, UiScrim, UiSelectable, UiSelectionBar, UiMasonryGrid, UiMasonryTile, UiLikeCount, UiHeartBurst, UiLikeButton, type UiCarouselSlide, type UiGalleryImage, type UiImagePickerItem, type UiMediaItem, type UiPoster, type UiPosterDrop, type UiSelectionAction } from '@zouriel/ui/media';
import { UiText } from '@zouriel/ui/text';
import type { UiMenuItem } from '@zouriel/ui/overlay';
import { UiTaskProgressDialog } from '@zouriel/ui/dialog';
import { UiAvatarTag } from '@zouriel/ui/avatar-tag';
import { UiFilter, UiFilterChips, uiFilterPrune, type UiFilterSection, type UiFilterValue } from '@zouriel/ui/filter';
import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import Download04Icon from '@hugeicons/core-free-icons/Download04Icon';
import Share08Icon from '@hugeicons/core-free-icons/Share08Icon';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';
import { UiReposition, type UiRepositionPosition } from '@zouriel/ui/reposition';

function grad(a: string, b: string): string {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="340" fill="url(#g)"/></svg>`);
}

@Component({
  selector: 'page-media',
  imports: [UiAvatar, UiBadge, UiButton, UiIconButton, UiText, HugeiconsIconComponent, UiCarousel, UiCoverHero, UiSiteHero, UiSearchInput, UiReposition, UiGallery, UiImagePicker, UiMediaPicker, UiPosterAction, UiPosterCorner, UiPosterDetails, UiPosterGrid, UiPosterView, UiScrim, UiSelectable, UiSelectionBar, UiMasonryGrid, UiMasonryTile, UiLikeCount, UiHeartBurst, UiLikeButton, UiAvatarTag, UiTaskProgressDialog, UiFilter, UiFilterChips, DocPage, DocSection, DocDemo],
  styles: `.site-hero-demos { display: grid; gap: var(--ui-space-4); }
    .site-hero-demos ui-site-hero { border-radius: var(--ui-radius); overflow: hidden; }
    .note { margin: var(--ui-space-2) 0 0; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .scrim-demo { position: relative; max-width: 360px; aspect-ratio: 3 / 4; border-radius: var(--ui-radius); overflow: hidden; }
    .scrim-demo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .scrim-demo ui-scrim { position: absolute; inset-inline: 0; bottom: 0; }
    .cover-demo { max-width: 760px; }
    .reposition-demo { width: min(100%, 420px); height: 180px; border-radius: var(--ui-radius); }
    .pv-title { margin: 0; font-size: var(--ui-font-size-lg); font-weight: 600; }
    .pv-meta { margin: 0; opacity: 0.9; }
    .pt-title { display: block; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pt-line { display: block; font-size: var(--ui-font-size-sm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pv-actions { display: flex; flex-wrap: wrap; gap: var(--ui-space-2); margin-top: var(--ui-space-2); }
    .sel-top { min-height: 56px; display: flex; align-items: center; margin-bottom: var(--ui-space-2); }
    .mg-buttons { display: flex; gap: var(--ui-space-2); margin-bottom: var(--ui-space-3); flex-wrap: wrap; }
    .mg-tile { display: grid; place-items: center; border-radius: var(--ui-radius-sm, 6px); color: #fff; font-weight: 600; font-size: var(--ui-font-size-sm); }
    .flt-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-2); margin-bottom: var(--ui-space-2); }
    .flt-note { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .flt-chips { margin-bottom: var(--ui-space-2); }
    .flt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 4px; }
    .flt-tile { aspect-ratio: 1; border-radius: var(--ui-radius-sm); display: grid; place-items: center; color: #fff; font: 600 12px var(--ui-font-default); text-align: center; padding: 4px; }
    .sel-top ui-selection-bar { flex: 1; min-width: 0; background: var(--ui-color-surface-raised); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); }
    .sel-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--ui-space-1); }
    @container (min-width: 544px) { .sel-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .sel-wrap { container-type: inline-size; }
    .sel-grid ui-selectable { aspect-ratio: 1; }
    .like-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--ui-space-1); max-width: 420px; }
    .like-grid ui-selectable { aspect-ratio: 1; }
    .like-grid img, .like-view img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .like-corner { position: absolute; left: var(--ui-space-1); bottom: var(--ui-space-1); }
    .like-view { position: relative; max-width: 420px; aspect-ratio: 4 / 3; border-radius: var(--ui-radius); overflow: hidden; margin-top: var(--ui-space-4); }
    .like-bar { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: flex-end; padding: var(--ui-space-2);
      background: linear-gradient(to top, color-mix(in srgb, var(--ui-media-scrim) 70%, transparent), transparent); }
    .sel-grid img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .at-phone { max-width: 390px; display: flex; flex-direction: column; gap: var(--ui-space-4); }
    .at-post-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
    .at-corner { position: absolute; top: var(--ui-space-1); left: var(--ui-space-1); max-width: calc(100% - 2 * var(--ui-space-1)); }
    .at-post { border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); overflow: hidden; background: var(--ui-color-surface); }
    .at-post-head { display: flex; align-items: center; gap: var(--ui-space-2); padding: var(--ui-space-2) var(--ui-space-3); }
    .at-post-head strong { flex: 1 1 auto; min-width: 0; font-size: var(--ui-font-size-sm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .at-post-head ui-avatar-tag { flex: 0 1 auto; max-width: 60%; }
    .at-post-photo { position: relative; aspect-ratio: 4 / 3; }
    .at-post-photo .at-corner { top: var(--ui-space-2); left: auto; right: var(--ui-space-2); max-width: calc(100% - 2 * var(--ui-space-2)); }
    .at-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-2); }`,
  template: `
    <doc-page eyebrow="Components" title="Media"
      lead="Image components from @zouriel/ui/media: a carousel, a thumbnail gallery with a lightbox, and a picker for choosing an image. ui-device-frame, the phone frame from the same entry point, is documented on the Design tools page.">

      <doc-section name="Carousel" selector="ui-carousel" [api]="carouselApi"
        summary="Slides with arrows, dots, a swipe that follows the finger, and optional autoplay (ms; 0 disables). Autoplay pauses while hovered or while focus is inside, and is off under prefers-reduced-motion. Arrows (hidden on devices without hover) wrap around; a swipe stops at the first and last slide with a little resistance. Each arrow and dot is a labelled button, so the carousel works from the keyboard with Tab and Enter. A swipe that starts inside is the carousel's own and never reaches page-level swipe handlers. Projected content is laid over the slides."
        [shapes]="'interface UiCarouselSlide { image: string; alt?: string; caption?: string; }'">
        <doc-demo code="<ui-carousel [slides]=&quot;slides&quot; [autoplay]=&quot;4000&quot; [(index)]=&quot;slide&quot; />">
          <ui-carousel [slides]="slides" [autoplay]="4000" [(index)]="slide" />
          <p class="note">Showing slide {{ slide() + 1 }} of {{ slides.length }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Gallery" selector="ui-gallery" [api]="galleryApi"
        summary="Responsive thumbnail grid (auto-fill columns at least minThumb wide). A thumbnail opens a full-screen lightbox with previous, next and close buttons. In the lightbox, Left/Right step (wrapping around), Esc or a click on the backdrop closes, and focus returns to the thumbnail. Thumbnails use alt as their accessible name, so give every image one."
        [shapes]="'interface UiGalleryImage { src: string; thumb?: string; alt?: string; }'">
        <doc-demo code="<ui-gallery [images]=&quot;images&quot; minThumb=&quot;90px&quot; />">
          <ui-gallery [images]="images" minThumb="90px" />
        </doc-demo>
      </doc-section>

      <doc-section name="Poster grid" selector="ui-poster-grid" [api]="posterGridApi" [outputs]="posterGridOut"
        summary="One grid of same-shape picture tiles (ratio): 2 columns on a phone, 3 from 544px, 4 from 992px and 5 from 1280px of the grid's own width (a container query, so it fits a sidebar too). With a uiPosterDetails template every tile carries its details over the bottom of its picture on a compact ui-scrim that fades from clear to dark, so the words stay readable on any picture; keep them short and non-interactive, since the whole tile is the target. Without the template a tile is the picture alone, named by its label. A tile with an href is a link; with handleClicks a plain click goes to (select) for client-side routing and a Ctrl/Cmd click still opens a new tab. No picture, or one that fails to load, shows a gradient of its colors (or the theme's primary and accent). A small dot (mark) can flag a tile; screen readers hear its label. A uiPosterCorner template draws something small, such as a venue's ui-avatar-tag at size xs, over every picture's top-start corner (top-left in a left-to-right page): inset by space2, above the picture, never wider than it (nor over the dot), and it takes no taps, so the whole tile stays the target. The Avatar tag demo below shows it. A uiPosterAction template gives every tile one small action of its own, such as a ghost ui-icon-button to view the invitation, at the picture's top-end corner on a round scrim backdrop: it sits beside the tile's link or button (never inside it), so it is its own tab stop and activating it never selects or opens the tile. A mark's dot then moves beside the action."
        [shapes]="posterShapes">
        <doc-demo [code]="posterGridCode">
          <ui-poster-grid [posters]="posters" focus="top" [handleClicks]="true" (select)="picked.set($event)">
            <ng-template uiPosterDetails let-p let-i="index">
              <span class="pt-title">{{ p.label }}</span>
              <span class="pt-line">{{ when[i % when.length] }}</span>
            </ng-template>
          </ui-poster-grid>
          <p class="note">Last picked: {{ posters[picked()].label }}</p>
        </doc-demo>
        <doc-demo [code]="posterActionCode">
          <ui-poster-grid [posters]="posters" focus="top" (select)="picked.set($event)">
            <ng-template uiPosterDetails let-p let-i="index">
              <span class="pt-title">{{ p.label }}</span>
              <span class="pt-line">{{ when[i % when.length] }}</span>
            </ng-template>
            <ng-template uiPosterAction let-p let-i="index">
              <ui-icon-button [label]="'View ' + p.label" variant="ghost" size="sm" (click)="viewed.set(i)">
                <hugeicons-icon [icon]="viewIcon" [size]="16" [strokeWidth]="1.8" />
              </ui-icon-button>
            </ng-template>
          </ui-poster-grid>
          <p class="note">Last picked: {{ posters[picked()].label }} · Last viewed: {{ viewed() < 0 ? 'none' : posters[viewed()].label }}</p>
        </doc-demo>
        <doc-demo [code]="posterDragCode">
          <ui-poster-grid [posters]="dragPosters" focus="top" [canDrop]="canMerge" (select)="picked.set($event)" (tileDrop)="merged.set($event)">
            <ng-template uiPosterDetails let-p><span class="pt-title">{{ p.label }}</span></ng-template>
          </ui-poster-grid>
          <p class="note">{{ merged() ? merged()!.dragged.label + ' merged into ' + merged()!.target.label : 'Drag "From the photographer" onto one of your own events (long press on a phone; Space, arrows, Enter from the keyboard). "Office dinner" is locked.' }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Poster view" selector="ui-poster-view" [api]="posterViewApi" [outputs]="posterViewOut"
        summary="One picture full-size, shown whole over a blurred copy of itself, with whatever you project laid over its bottom on a ui-scrim: the details and the buttons. A modal dialog: Tab stays inside, Esc or the close button closes it, focus returns to what opened it.">
        <doc-demo code="<ui-poster-view [(open)]=&quot;open&quot; [src]=&quot;src&quot; label=&quot;Aisha and Ali&quot;> <h3>Aisha and Ali</h3> <ui-button>Open invitation</ui-button> </ui-poster-view>">
          <ui-button (click)="viewOpen.set(true)">Open the poster view</ui-button>
          <ui-poster-view [(open)]="viewOpen" [src]="posters[0].src" [label]="posters[0].label">
            <p class="pv-title">{{ posters[0].label }}</p>
            <p class="pv-meta">Saturday 12 December, 7 pm · Malé</p>
            <div class="pv-actions"><ui-button (click)="viewOpen.set(false)">Open invitation</ui-button></div>
          </ui-poster-view>
        </doc-demo>
      </doc-section>

      <doc-section name="Scrim" selector="ui-scrim"
        summary="A see-through layer that fades from clear at its top to the media scrim colour at its bottom, for putting words on a picture. The fade reaches 60% before the content starts and 88% at the bottom, so its on-scrim text keeps at least 4.5:1 over any picture, white included. [compact]=&quot;true&quot; sizes it for a grid tile (a space8 fade, tighter padding), as ui-poster-grid uses it.">
        <doc-demo code="<div class=&quot;picture&quot;> <img ... /> <ui-scrim> <h3>Title</h3> <p>Details</p> </ui-scrim> </div>">
          <div class="scrim-demo">
            <img [src]="scrimPicture" alt="White to sky blue gradient" />
            <ui-scrim><p class="pv-title">Aisha and Ali</p><p class="pv-meta">Over a white picture, still readable.</p></ui-scrim>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Reposition" selector="ui-reposition" [api]="repositionApi" [outputs]="repositionOut"
        summary="Edits the focal point of any cover-cropped photo in place. Active mode dims the page around the frame, shows the overflow photo faintly, and keeps the frame bright. Drag with mouse, touch or pen; use arrow keys, Enter to save, or Escape to cancel. It opens no modal or route.">
        <doc-demo code="<ui-reposition [src]=&quot;photo&quot; [position]=&quot;position()&quot; [active]=&quot;editing()&quot; (save)=&quot;save($event)&quot; (cancel)=&quot;editing.set(false)&quot; />">
          <ui-reposition class="reposition-demo" [src]="coverPicture" [position]="repositionPosition()" [active]="repositionEditing()"
                         (save)="repositionPosition.set($event); repositionEditing.set(false)" (cancel)="repositionEditing.set(false)" />
          <ui-button size="sm" (click)="repositionEditing.set(true)">Reposition photo</ui-button>
          <ui-avatar id="avatar-reposition" size="sm" [src]="coverPicture" name="Eid" [position]="avatarPosition()" [repositionable]="avatarEditing()"
                     (positionSave)="avatarPosition.set($event); avatarEditing.set(false)" (repositionCancel)="avatarEditing.set(false)" />
          <ui-button size="sm" variant="secondary" id="avatar-reposition-go" (click)="avatarEditing.set(true)">Reposition avatar</ui-button>
          <p class="note">Saved focal point: {{ repositionPosition().x }}, {{ repositionPosition().y }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Site hero" selector="ui-site-hero" [api]="siteHeroApi"
        summary="A website's photo hero: the picture under the --ui-scrim-hero scrim, the h1 (heading) with a lede and an eyebrow, all in white and held to the page width, with room at the top for an overlay navbar. size=home is tall with [hero-search] and a [hero-caption] at the inline end (64rem+); overlap leaves --ui-site-hero-overlap at the bottom for a panel that sits over the photo. size=section is shorter with [hero-breadcrumbs], centred from 64rem, under the even --ui-scrim-section veil so its mid-photo title stays readable over a bright picture; with copy=narrow it keeps the copy at the start side, over the page grid. The picture is decorative unless alt is set, and loads with high priority; give srcset for phones.">
        <doc-demo code='<ui-site-hero src="/img/harbour.jpg" srcset="/img/harbour-800.jpg 800w, /img/harbour-1600.jpg 1600w"
  heading="Services for residents" lede="Pay, apply and report online." [overlap]="true">
  <ui-search-input hero-search label="Search services" [submit]="true" />
  <span hero-caption>The harbour at dawn</span>
</ui-site-hero>
<ui-site-hero size="section" src="/img/hall.jpg" heading="Your council">
  <ui-breadcrumbs hero-breadcrumbs [items]="crumbs" />
</ui-site-hero>
<ui-site-hero copy="narrow" src="/img/road.jpg" heading="Open. Simple. Close to home." />
<ui-site-hero size="section" copy="narrow" src="/img/hall.jpg" heading="Have your say" lede="Tell the council what you think before it decides." />
<ui-site-hero [fullscreen]="true" src="/img/road.jpg" video="/video/road.mp4" heading="Open. Simple. Close to home." />'>
          <div class="site-hero-demos">
            <ui-site-hero [src]="coverPicture" heading="Services for residents" lede="Pay, apply and report online." eyebrow="City council" [overlap]="true">
              <ui-search-input hero-search label="Search services" [submit]="true" />
              <span hero-caption>The harbour at dawn</span>
            </ui-site-hero>
            <ui-site-hero size="section" [src]="coverPicture" heading="Your council" lede="Members, meetings and decisions." />
            <ui-site-hero size="section" copy="narrow" [src]="coverPicture" heading="Have your say" lede="Tell the council what you think before it decides." />
            <ui-site-hero copy="narrow" [src]="coverPicture" heading="Open. Simple. Close to home." lede="Everything the council does for you, in one place.">
              <ui-search-input hero-search label="Search services" [submit]="true" />
            </ui-site-hero>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Cover hero" selector="ui-cover-hero" [api]="coverApi" [outputs]="coverOut"
        summary="A full-width cover picture with a bottom fade into the page, subtle top and logical start-side scrims, and slots for the top controls, title/metadata, and actions. Nested ui-text, ghost/link buttons, icon buttons, and ui-editable-text automatically use light on-media ink and soft shadows. A non-empty coverMenu makes the bare cover open Change/Remove actions on click/tap, right-click, 500ms touch hold, Enter/Space, or the context-menu key. Missing and failed pictures fall back to the page surface.">
        <doc-demo [code]="coverCode">
          <ui-cover-hero class="cover-demo" [src]="coverPicture" [coverMenu]="coverMenu" (coverMenuSelect)="coverChoice.set($event.label)"
                         [position]="coverPosition()" [repositionable]="coverEditing()" (positionSave)="coverPosition.set($event); coverEditing.set(false)" (repositionCancel)="coverEditing.set(false)">
            <ui-button hero-top-start variant="ghost" size="sm">Your events</ui-button>
            <ui-icon-button hero-top-end label="Options" variant="ghost" size="sm"><hugeicons-icon [icon]="viewIcon" /></ui-icon-button>
            <ui-text variant="h2" as="h3">Eid party</ui-text>
            <ui-text variant="caption">Saturday 12 December · Malé</ui-text>
            <ui-button hero-actions>Share with client</ui-button>
          </ui-cover-hero>
          <ui-button size="sm" id="cover-reposition" (click)="coverEditing.set(true)">Reposition cover</ui-button>
          <p class="note">Cover action: {{ coverChoice() }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Selectable" selector="ui-selectable" [api]="selectableApi" [outputs]="selectableOut"
        summary="Wraps one grid tile for long-press multi-select, like a phone gallery. A click, tap, Enter or Space emits (tap): the app opens the tile, or toggles it while selecting. Holding a finger or mouse down for 500ms emits (longPress) (with a short vibration where the browser allows it); moving more than 10px, any scroll, or a second finger going down anywhere (a pinch) cancels it, so a finger that scrolls or pinches never selects, and the click after a long press is swallowed. The phone's own long-press menu and callout are suppressed. From the keyboard, the context-menu key or Shift+F10 is the long press. While selecting, a round mark sits in the top corner: an empty ring over a small scrim, or filled with the primary colour and a check, readable on white and black pictures; a selected tile shrinks a little with a primary outline and tint. Project non-interactive overlays into [tile-top-end], [tile-bottom-start] and [tile-bottom-end]; pass [order] for a 1-based primary badge in top-end and [dimmed] when a selection limit is reached. It is a button named by its label, and a checkbox while selecting. In the demo: press and hold a photo, tap more, then Save to gallery for a fake job.">
        <doc-demo code="<ui-selectable [label]=&quot;'Photo ' + (i + 1)&quot; [selected]=&quot;picked.has(i)&quot; [selecting]=&quot;picked.size > 0&quot;
  (tap)=&quot;picked.size ? toggle(i) : open(i)&quot; (longPress)=&quot;toggle(i)&quot;>
  <img [src]=&quot;photo.src&quot; alt=&quot;&quot; />
  <ui-badge tile-top-end tone=&quot;media&quot;>0:24</ui-badge>
</ui-selectable>">
          <div class="sel-wrap">
            <div class="sel-top">
              @if (selPicked().size) {
                <ui-selection-bar [count]="selPicked().size" [total]="photos.length" [actions]="selActions" cancelLabel="Done"
                  (selectAll)="selectAllPhotos()" (clear)="clearPhotos()" (cancel)="clearPhotos()" (action)="act($event)" />
              } @else {
                <p class="note" style="margin: 0">{{ selNote() }}</p>
              }
            </div>
            <div class="sel-grid">
              @for (p of photos; track $index) {
                <ui-selectable [label]="'Photo ' + ($index + 1)" [selected]="selPicked().has($index)" [selecting]="selPicked().size > 0"
                  (tap)="selPicked().size ? togglePhoto($index) : selNote.set('Opened photo ' + ($index + 1) + '.')" (longPress)="togglePhoto($index)">
                  <img [src]="p" alt="" />
                  @if ($index % 4 === 1) {
                    <ui-badge tile-top-end tone="media"><hugeicons-icon [icon]="playIcon" [size]="12" [strokeWidth]="2" />0:24</ui-badge>
                  }
                </ui-selectable>
              }
            </div>
          </div>
          <ui-task-progress-dialog [(open)]="jobOpen" [title]="jobTitle()" [done]="jobDone()" [total]="jobTotal()" [detail]="jobDetail()"
            [(stopping)]="jobStopping" />
        </doc-demo>
        <doc-demo code="<ui-selectable [selecting]=&quot;true&quot; [selected]=&quot;order > 0&quot; [order]=&quot;order || null&quot; [dimmed]=&quot;!order && ordered.length >= 3&quot; (tap)=&quot;toggleOrdered(i)&quot;>
  <img [src]=&quot;photo.src&quot; alt=&quot;&quot; />
</ui-selectable>">
          <p class="note" style="margin: 0 0 var(--ui-space-2)">Ordered cover picker (pick up to 3):</p>
          <div class="like-grid">
            @for (p of photos.slice(0, 6); track $index) {
              @let ord = orderedIndex($index);
              <ui-selectable [label]="'Cover candidate ' + ($index + 1)" [selecting]="true" [selected]="ord > 0"
                [order]="ord > 0 ? ord : null" [dimmed]="ord === 0 && orderedIds().length >= 3"
                (tap)="toggleOrdered($index)">
                <img [src]="p" alt="" />
              </ui-selectable>
            }
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Likes" selector="ui-like-count" [api]="likeApi" [outputs]="likeOut"
        summary="Hearts on photos. ui-like-count is the small heart and number in a tile's corner: a dark see-through pill readable on any picture, nothing at all at 0, the heart filled when you liked it, big numbers shortened (1.2k), read out as &quot;Liked, 12 likes&quot;. It never takes a tap. Liking is a double tap: give ui-selectable [doubleTapEnabled] and it emits (doubleTap) with the point, while a single tap waits 280ms for a second one before (tap) fires (never while selecting, never from the keyboard). ui-heart-burst sits over the media and play(x, y) pops a big heart there (a fade only with reduced motion). ui-like-button is the viewer's heart toggle with its count beside it (tone=&quot;surface&quot; on an ordinary background); it emits (likedChange) and pops when liked. Double tap a tile, or the big photo, or use its heart.">
        <doc-demo code="<ui-selectable [doubleTapEnabled]=&quot;true&quot; (tap)=&quot;open(i)&quot; (doubleTap)=&quot;like(i); burst.play($event.x, $event.y)&quot;>
  <img [src]=&quot;photo.src&quot; alt=&quot;&quot; />
  <ui-heart-burst #burst />
  <ui-like-count tile-bottom-start [count]=&quot;photo.likes&quot; [liked]=&quot;photo.liked&quot; />
</ui-selectable>
<ui-like-button [liked]=&quot;photo.liked&quot; [count]=&quot;photo.likes&quot; (likedChange)=&quot;setLiked(i, $event)&quot; />">
          <div class="like-grid">
            @for (p of photos.slice(0, 6); track $index) {
              <ui-selectable [label]="'Photo ' + ($index + 1)" [doubleTapEnabled]="true"
                (tap)="likeOpen.set($index)" (doubleTap)="setLiked($index, !likes()[$index].liked); burst.play($event.x, $event.y)">
                <img [src]="p" alt="" />
                <ui-heart-burst #burst />
                <ui-like-count tile-bottom-start [count]="likes()[$index].count" [liked]="likes()[$index].liked" />
              </ui-selectable>
            }
          </div>
          <div class="like-view">
            <ui-selectable [label]="'Photo ' + (likeOpen() + 1) + ', large'" [doubleTapEnabled]="true"
              (doubleTap)="setLiked(likeOpen(), !likes()[likeOpen()].liked); big.play($event.x, $event.y)">
              <img [src]="photos[likeOpen()]" alt="" />
              <ui-heart-burst #big />
            </ui-selectable>
            <div class="like-bar">
              <ui-like-button [liked]="likes()[likeOpen()].liked" [count]="likes()[likeOpen()].count" (likedChange)="setLiked(likeOpen(), $event)" />
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Avatar tag" selector="ui-avatar-tag" [api]="avatarTagApi"
        summary="A tiny round picture and a name in small text, for a venue or a person on the corner of an album tile or a feed post. The picture is decorative (alt=&quot;&quot;); without one, or when it fails to load, the circle shows the name's first letter on the primary colour. A long name ends in an ellipsis inside the width the tag is given; it never grows past its container, so give the corner a max-width. variant=&quot;overlay&quot; (the default) is the dark see-through pill of ui-like-count, readable on any picture, white included; with glass (the library's glass config by default) it also blurs the photo behind it and lights its rim. variant=&quot;plain&quot; sits on an ordinary surface. size xs (16px picture) is for a small tile's corner, sm (20px) for a post. Read out as prefix + name (&quot;At Coco Palm&quot;); it takes no tap of its own.">
        <doc-demo [code]="avatarTagCode">
          <div class="at-phone">
            <ui-poster-grid [posters]="avatarTagPosters" [ratio]="1" focus="top">
              <ng-template uiPosterDetails let-p><span class="pt-title">{{ p.label }}</span></ng-template>
              <ng-template uiPosterCorner let-i="index">
                <ui-avatar-tag size="xs" prefix="At" [name]="avatarTagAlbums[i].venue" [src]="avatarTagAlbums[i].logo" />
              </ng-template>
            </ui-poster-grid>
            <div class="at-post">
              <div class="at-post-head">
                <strong>Aisha and Ali's wedding</strong>
                <ui-avatar-tag variant="plain" prefix="At" name="Coco Palm Dhuni Kolhu" [src]="avatarTagLogo" />
              </div>
              <div class="at-post-photo">
                <img [src]="photos[4]" alt="" />
                <ui-avatar-tag class="at-corner" prefix="At" name="Coco Palm Dhuni Kolhu" [src]="avatarTagLogo" />
              </div>
            </div>
            <div class="at-row">
              <ui-avatar-tag variant="plain" name="Bandos Hall" />
              <ui-avatar-tag variant="plain" prefix="by" [showPrefix]="true" name="Studio Reef" />
              <ui-avatar-tag variant="plain" size="xs" name="Bandos Hall" />
              <ui-avatar-tag variant="plain" [glass]="true" name="Glass, plain" [src]="avatarTagLogo" />
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Selection bar" selector="ui-selection-bar" [api]="selectionBarApi" [outputs]="selectionBarOut"
        summary="The bar shown while selecting: Cancel (an X, or a ghost button when cancelLabel such as &quot;Done&quot; is given) at the start, &quot;12 selected&quot;, a Select all toggle that reads Clear once count reaches total (canSelectAll / canClear false hide a side), then the actions. With [docked]=&quot;true&quot; it fixes itself to the bottom of the viewport with a surface background, top hairline, safe-area inset padding, and optional [maxWidth]. Actions are disabled while nothing is selected or when enabled is false; danger draws the destructive style. When the labels don't all fit (a 360px phone with three actions) the toggle and the actions with an icon become icon buttons that keep their label as their accessible name and tooltip, and if &quot;12 selected&quot; still doesn't fit the number shows alone, so nothing overflows at 320px. Count changes are announced politely. The demo is in Selectable above."
        [shapes]="'interface UiSelectionAction { id: string; label: string; icon?: IconSvgObject; danger?: boolean; enabled?: boolean; }'"></doc-section>

      <doc-section name="Filter" selector="ui-filter" [api]="filterApi"
        summary="One compact Filter button for a toolbar, however many filters there are: a filter icon, the words and, while filters are on, a count bubble or countStyle='inline' text such as Filter (2); both read as &quot;Filter, 2 on&quot;. It opens a panel of sections. On a screen under narrowAt (600px) the panel is a modal bottom sheet with its footer pinned; wider, a 340px popover under the button whose body scrolls between its title and footer. Each section is a titled group: its &quot;all&quot; row (allLabel, e.g. Everyone) first, then its options with counts; multiple sections have checkboxes (any chosen option passes), the others radios, and from searchAt options (8) a search field narrows the rows. Rows are 44px tall. Every tap changes [(value)] at once so the page behind updates; the footer's Show N (resultCount) or Done closes it, Clear all turns everything off. Escape and a tap outside close it too, focus goes back to the button. To add a filter, add a section: the toolbar keeps its one button. ui-filter-chips shows the filters that are on as removable chips with Clear all, for under the toolbar; uiFilterPrune drops choices the sections no longer offer, so a stale choice never empties the page. ui-filter-button, ui-filter-panel and ui-filter-footer are the parts, for your own container."
        [shapes]="'interface UiFilterOption { id: string; label: string; count?: number | null; }\ninterface UiFilterSection { id: string; title: string; options: UiFilterOption[]; multiple?: boolean; allLabel?: string; allCount?: number | null; searchAt?: number; }\ntype UiFilterValue = Record<string, string[]>;  // section id -> chosen option ids; missing or [] = everything\nuiFilterCount(value) · uiActiveFilters(sections, value) · uiFilterPrune(sections, value) · uiFilterToggle(section, value, id) · uiFilterSet(value, section, ids) · uiFilterRemove(value, section, id)'">
        <doc-demo code="<ui-filter [sections]=&quot;sections&quot; [(value)]=&quot;filter&quot; [resultCount]=&quot;shown().length&quot; countStyle=&quot;inline&quot; />
<ui-filter-chips [sections]=&quot;sections&quot; [(value)]=&quot;filter&quot; />">
          <div class="flt-bar">
            <ui-filter [sections]="fltSections()" [(value)]="fltValue" [resultCount]="fltShown().length" countStyle="inline" />
            <span class="flt-note">{{ fltShown().length }} of {{ fltItems.length }}</span>
          </div>
          <ui-filter-chips class="flt-chips" [sections]="fltSections()" [(value)]="fltValue" />
          <div class="flt-grid">
            @for (it of fltShown(); track it.n) {
              <div class="flt-tile" [style.background]="masonryColours[it.n % masonryColours.length]">{{ it.who }}{{ it.video ? ' (video)' : '' }}</div>
            }
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Masonry grid" selector="ui-masonry-grid" [api]="masonryApi" [outputs]="masonryOut"
        summary="A photo grid of columns of different heights, each picture in its own shape (ratios: height / width), like a phone's gallery. A two-finger pinch changes [(columns)] (apart: fewer, bigger; together: more), between minColumns and maxColumns. Every change animates: each tile on screen moves and grows or shrinks from where it was to its new place (duration, ease-out), and a second pinch mid-way carries on from where the tiles are. After a pinch the page scrolls so the picture under the fingers stays under them. Tiles off screen just take their new place, so a big album costs no more than one screenful. Reduced motion or animations off make it instant. keyOf keeps tiles' identity (so pictures don't reload). Pinch the demo on a phone, or use the buttons.">
        <doc-demo code="<ui-masonry-grid [ratios]=&quot;ratios&quot; [(columns)]=&quot;columns&quot; [keyOf]=&quot;keyOf&quot;>
  <ng-template uiMasonryTile let-i><img [src]=&quot;photos[i].thumb&quot; alt=&quot;&quot; /></ng-template>
</ui-masonry-grid>">
          <div class="mg-buttons">
            @for (n of [1, 2, 3, 4, 5]; track n) {
              <ui-button size="sm" [variant]="masonryColumns() === n ? 'primary' : 'outline'" (click)="masonryColumns.set(n)">{{ n }}</ui-button>
            }
          </div>
          <div>
            <ui-masonry-grid [ratios]="masonryRatios" [(columns)]="masonryColumns">
              <ng-template uiMasonryTile let-i><div class="mg-tile" [style.background]="masonryColours[i % masonryColours.length]">{{ i + 1 }}</div></ng-template>
            </ui-masonry-grid>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Task progress" selector="ui-task-progress" [api]="taskApi" [outputs]="taskOut"
        summary="Progress for a job over many files: the title, &quot;12 of 40&quot;, a detail line (the file in hand) and a bar that fills as files finish (it sweeps while total is 0). Cancel sets stopping (two-way) and emits (cancel); the button then reads Stopping, busy, until the job closes it. ui-task-progress-dialog shows it in a small modal ([(open)], the same inputs): the backdrop doesn't close it, Escape cancels like the button, and it closes only when the job sets open to false.">
        <doc-demo code="<ui-task-progress-dialog [(open)]=&quot;saving&quot; title=&quot;Saving photos&quot; [done]=&quot;done&quot; [total]=&quot;40&quot; [detail]=&quot;file&quot;
  [(stopping)]=&quot;stopping&quot; (cancel)=&quot;stopAfterThisFile()&quot; />">
          <ui-button (click)="runJob('Saving photos', 40)">Save 40 photos</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Media picker" selector="ui-media-picker" [api]="mediaPickerApi"
        summary="Choose an image from a media library (a CMS editor): search (alt text and caption), upload (reports the files; the app stores them and adds them to items) and a grid whose captions are the alt text, so images without a description stand out. The chosen tile is pressed and ringed, and its alt text and caption are read out below the grid."
        [shapes]="'interface UiMediaItem { id: string; src: string; alt: string; decorative?: boolean; caption?: string; }'">
        <doc-demo code='<ui-media-picker [items]="media" [(selected)]="imageId" (upload)="store($event)" />'>
          <ui-media-picker [items]="mediaItems()" [(selected)]="mediaSelected" (upload)="mediaUploads.set(mediaUploads() + $event.length)" />
          <p>Files reported for upload: {{ mediaUploads() }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Image picker" selector="ui-image-picker" [api]="pickerApi" [outputs]="pickerOut"
        summary="A grid of tiles to choose from (search results, stock art). Each tile is a button named by its label; tap, click, Enter or Space picks it. While busyId is set, that tile shows a spinner and every other tile is disabled. With hasMore on, scrolling within 240px of the end emits (more), and it asks again after a page loads if the end is still in view. Thumbnails that fail to load fall back to the label. Tiles sit on a faint checkerboard so white or transparent art shows. With dragType set, tiles can be dragged (HTML drag and drop, so mouse only)."
        [shapes]="'interface UiImagePickerItem { id: string; src: string; label: string; badge?: string; disabled?: boolean; hint?: string; pending?: boolean; }'">
        <doc-demo code="<ui-image-picker [items]=&quot;items&quot; [busyId]=&quot;busy&quot; [hasMore]=&quot;true&quot; (pick)=&quot;choose($event)&quot; (more)=&quot;loadMore()&quot; />">
          <ui-image-picker [items]="pickerItems()" [busyId]="busy()" [hasMore]="pickerItems().length < 24" [captions]="true" minThumb="88px"
            (pick)="choose($event)" (more)="loadMore()" />
        </doc-demo>
        <doc-demo code="<ui-image-picker [items]=&quot;[{ id: 'new', src: '', label: 'Pink roses', pending: true }, ...made]&quot; [selectedId]=&quot;chosen&quot; />">
          <ui-button size="sm" variant="outline" (click)="making.set(!making())">{{ making() ? 'Stop making one' : 'Make one' }}</ui-button>
          <ui-image-picker [items]="madeItems()" [selectedId]="chosenArt()" minThumb="88px" (pick)="chosenArt.set($event.id)" />
        </doc-demo>
      </doc-section>
    </doc-page>
  `,
})
export class MediaPage {
  protected readonly slides: UiCarouselSlide[] = [
    { image: grad('#3d5afe', '#e5484d'), alt: 'Blue to red gradient', caption: 'Slide one' },
    { image: grad('#2faa6e', '#d9a521'), alt: 'Green to amber gradient', caption: 'Slide two', position: { x: 50, y: 20 } },
    { image: grad('#8a8f98', '#3d5afe'), alt: 'Grey to blue gradient', caption: 'Slide three' },
  ];
  protected readonly images: UiGalleryImage[] = [
    { src: grad('#3d5afe', '#2faa6e'), alt: 'Blue to green gradient' }, { src: grad('#e5484d', '#d9a521'), alt: 'Red to amber gradient' },
    { src: grad('#8a8f98', '#3d5afe'), alt: 'Grey to blue gradient' }, { src: grad('#2faa6e', '#e5484d'), alt: 'Green to red gradient' },
  ];
  protected readonly slide = signal(0);
  protected readonly posters: UiPoster[] = [
    { src: grad('#3d5afe', '#e5484d'), label: 'Aisha and Ali', mark: { tone: 'primary', label: 'New' } },
    { src: grad('#2faa6e', '#d9a521'), label: 'Eid get-together', position: { x: 50, y: 20 } },
    { src: null, label: 'Hawwa turns 30', colors: ['#5b2a86', '#e5484d'], mark: { tone: 'warning', label: 'Not finished' } },
    { src: grad('#8a8f98', '#3d5afe'), label: 'Graduation' },
    { src: null, label: 'Office dinner' },
    { src: grad('#d9a521', '#3d5afe'), label: 'Housewarming' },
  ];
  protected readonly posterGridCode = `<ui-poster-grid [posters]="posters" focus="top" [handleClicks]="true" (select)="open($event)">
  <ng-template uiPosterDetails let-p>
    <strong>{{ p.label }}</strong> <span>Sat 12 Dec · Malé</span>
  </ng-template>
</ui-poster-grid>`;
  protected readonly playIcon = PlayIcon;
  protected readonly viewIcon = ViewIcon;
  protected readonly viewed = signal(-1);
  protected readonly merged = signal<UiPosterDrop | null>(null);
  protected readonly dragPosters: UiPoster[] = [
    { src: grad('#3d5afe', '#e5484d'), label: 'From the photographer', draggable: true },
    { src: grad('#2faa6e', '#d9a521'), label: 'Aisha and Ali' },
    { src: null, label: 'Office dinner', colors: ['#5b2a86', '#e5484d'] },
    { src: grad('#d9a521', '#3d5afe'), label: 'Housewarming' },
  ];
  protected readonly canMerge = (_d: UiPoster, t: UiPoster) => t.label !== 'Office dinner';
  protected readonly posterDragCode = `<ui-poster-grid [posters]="posters" [canDrop]="canMerge" (tileDrop)="merge($event)" />
// posters: [{ label: 'From the photographer', src, draggable: true }, { label: 'Aisha and Ali', src }, ...]
canMerge = (dragged: UiPoster, target: UiPoster) => !target.locked;
merge(e: UiPosterDrop) { /* e.dragged, e.target, e.draggedIndex, e.targetIndex */ }`;
  protected readonly posterActionCode = `<ui-poster-grid [posters]="posters" (select)="open($event)">
  <ng-template uiPosterDetails let-p><strong>{{ p.label }}</strong></ng-template>
  <ng-template uiPosterAction let-p let-i="index">
    <ui-icon-button [label]="'View ' + p.label" variant="ghost" size="sm" (click)="view(i)">
      <hugeicons-icon [icon]="ViewIcon" [size]="16" [strokeWidth]="1.8" />
    </ui-icon-button>
  </ng-template>
</ui-poster-grid>`;
  protected readonly posterShapes = "interface UiPoster { src?: string | null; label: string; href?: string | null; colors?: string[]; mark?: UiPosterMark | null; draggable?: boolean; position?: { x: number; y: number } | null; }\ninterface UiPosterDrop { dragged: UiPoster; target: UiPoster; draggedIndex: number; targetIndex: number; }\ninterface UiPosterMark { tone: 'primary' | 'warning' | 'neutral'; label: string; }";
  protected readonly viewOpen = signal(false);
  protected readonly picked = signal(0);
  protected readonly when = ['Sat 12 Dec · Malé', 'Sun 20 Dec · Hulhumalé', 'Not finished', 'Fri 1 Jan · Harbourside', '12 guests', 'Tue 5 Jan'];
  protected readonly scrimPicture = grad('#ffffff', '#cfe8ff');
  protected readonly coverPicture = grad('#7a4fa0', '#66c2a5');
  protected readonly coverEditing = signal(false);
  protected readonly coverPosition = signal<UiRepositionPosition>({ x: 50, y: 50 });
  protected readonly avatarEditing = signal(false);
  protected readonly avatarPosition = signal<UiRepositionPosition>({ x: 50, y: 50 });
  protected readonly repositionEditing = signal(false);
  protected readonly repositionPosition = signal<UiRepositionPosition>({ x: 50, y: 50 });
  protected readonly repositionApi: ApiRow[] = [
    { name: 'src', type: 'string', default: 'required', desc: 'Photo URL.' },
    { name: 'position', type: 'UiRepositionPosition', default: '{ x: 50, y: 50 }', desc: 'Saved focal point, in 0–100 percentages.' },
    { name: 'active', type: 'boolean', default: 'false', desc: 'Shows the in-place editor.' },
    { name: 'circle', type: 'boolean', default: 'false', desc: 'Uses a round frame and scrim cutout.' },
  ];
  protected readonly repositionOut: ApiRow[] = [
    { name: 'save', type: 'UiRepositionPosition', default: '—', desc: 'The new focal point.' },
    { name: 'cancel', type: 'void', default: '—', desc: 'Discard the draft and retain position.' },
  ];
  protected readonly coverChoice = signal('none yet');
  protected readonly coverMenu: UiMenuItem[] = [
    { label: 'Change cover', value: 'change' },
    { label: 'Remove cover', value: 'remove', danger: true },
  ];
  protected readonly coverCode = `<ui-cover-hero [src]="cover" [coverMenu]="coverMenu" (coverMenuSelect)="changeCover($event)">
  <ui-button hero-top-start variant="ghost">Your events</ui-button>
  <ui-icon-button hero-top-end label="Options" variant="ghost">…</ui-icon-button>
  <ui-text variant="h2">Eid party</ui-text>
  <ui-text variant="caption">Saturday 12 December · Malé</ui-text>
  <ui-button hero-actions>Share with client</ui-button>
</ui-cover-hero>`;
  protected readonly siteHeroApi: ApiRow[] = [
    { name: 'heading', type: 'string (required)', default: '—', desc: 'The h1; it labels the section.' },
    { name: 'lede', type: 'string', default: 'null', desc: 'A sentence under the heading.' },
    { name: 'eyebrow', type: 'string', default: 'null', desc: 'Small upper-case line above the heading (48rem+; no upper case in Dhivehi).' },
    { name: 'src / srcset / sizes', type: 'string', default: "null / null / '100vw'", desc: 'The picture; without one the theme hero gradient shows.' },
    { name: 'alt', type: 'string', default: "''", desc: 'Alternative text; empty marks the picture decorative.' },
    { name: 'focal', type: 'string', default: "'50% 50%'", desc: 'object-position of the picture.' },
    { name: 'size', type: "'home' | 'section'", default: "'home'", desc: 'home: tall, bottom-aligned (400/520/620px); section: 250/430px, centred from 64rem.' },
    { name: 'copy', type: "'wide' | 'narrow'", default: "'wide'", desc: 'narrow: the heading, lede, search and projected content held to a ~640px column at the start side (0.129.1).' },
    { name: 'overlap', type: 'boolean', default: 'false', desc: 'Room at the bottom (--ui-site-hero-overlap 44/64px) for a panel over the photo.' },
    { name: 'headingId', type: 'string', default: 'generated', desc: 'Id of the h1.' },
    { name: 'video', type: 'string', default: 'null', desc: 'A muted, looping background clip (0.130.0). The picture shows until the clip plays its first frame, then the clip fades in; with reduced motion it does not start. A pause button sits at the bottom inline end (WCAG 2.2.2).' },
    { name: 'pauseLabel / playLabel', type: 'string', default: "strings.pause / strings.play", desc: 'Names of the pause button.' },
    { name: 'fullscreen', type: 'boolean', default: 'false', desc: 'Fill the screen (100svh) instead of the size height (0.130.0).' },
    { name: '[hero-search] [hero-caption] [hero-breadcrumbs]', type: 'slots', default: '—', desc: 'Search under the text; caption at the inline end (64rem+); breadcrumbs above the heading.' },
  ];
  protected readonly coverApi: ApiRow[] = [
    { name: 'src', type: 'string | null', default: 'null', desc: 'Decorative cover URL; missing or broken uses the page surface.' },
    { name: 'minHeight', type: 'number | null', default: '272 / 320 wide', desc: 'Minimum height in px; null uses the responsive default.' },
    { name: 'fadeBottom · scrimTop · scrimStart', type: 'boolean', default: 'true', desc: 'Bottom-to-page fade, and shades that keep the light text readable on any picture, a white one too.' },
    { name: 'coverMenu', type: 'readonly UiMenuItem[]', default: '[]', desc: 'Non-empty makes the cover an accessible menu trigger.' },
    { name: 'coverActionLabel', type: 'string', default: "'Change cover image'", desc: 'Accessible name of the editable cover.' },
    { name: 'position / repositionable', type: 'UiRepositionPosition / boolean', default: 'center / false', desc: 'Saved focal point and in-place editing state.' },
    { name: '[hero-top-start] / [hero-top-end]', type: 'slots', default: '—', desc: 'Controls at the logical top corners.' },
    { name: '(default)', type: 'slot', default: '—', desc: 'Title and metadata, width-limited to 85% / 69%.' },
    { name: '[hero-actions]', type: 'slot', default: '—', desc: 'Primary actions above the bottom fade.' },
  ];
  protected readonly coverOut: ApiRow[] = [
    { name: 'coverMenuSelect', type: 'UiMenuItem', default: '—', desc: 'The selected cover action.' },
    { name: 'positionSave / repositionCancel', type: 'UiRepositionPosition / void', default: '—', desc: 'Save or discard the reposition draft.' },
  ];
  protected readonly posterGridApi: ApiRow[] = [
    { name: 'posters', type: 'UiPoster[]', default: '[]', desc: 'The tiles: picture, accessible label, fallback colours, optional dot.' },
    { name: 'ratio', type: 'number', default: '0.75', desc: 'Width / height of every tile.' },
    { name: 'focus', type: "'top' | 'center'", default: "'center'", desc: "Which part of a picture survives the crop; 'top' keeps a poster's heading." },
    { name: 'handleClicks', type: 'boolean', default: 'false', desc: 'A plain click on a link tile goes to (select) only (no browser navigation), for client-side routing.' },
    { name: 'poster.position', type: '{ x: number; y: number } | null', default: 'null', desc: "A poster's own focal point for its cropped picture (percent, like CSS object-position; the position ui-reposition saves). Without it the grid's focus is used, so nothing changes by default." },
    { name: 'canDrop', type: '(dragged: UiPoster, target: UiPoster) => boolean', default: '() => true', desc: 'Whether a dragged tile may be dropped on this one (a tile never accepts itself). Only tiles with draggable: true can be dragged; grids without any behave as before. While dragging, valid tiles get an accent outline, the rest dim, and the one under the pointer gets a clear ring. Touch: long press, then drag (scrolling and tapping are unchanged); mouse: drag; keyboard: Space picks up (Enter still opens), arrows choose, Enter drops, Escape cancels, with a live-region announcement. Built on uiDragItem and uiDropTarget.' },
    { name: '<ng-template uiPosterDetails>', type: 'slot', default: '—', desc: 'Details drawn on every tile over a compact scrim; context: the poster ($implicit) and index.' },
    { name: '<ng-template uiPosterCorner>', type: 'slot', default: '—', desc: "Something small (a ui-avatar-tag, size xs) over each picture's top-start corner, inside it with a space2 inset; no taps of its own. Context: the poster ($implicit) and index. 0.74.0." },
    { name: '<ng-template uiPosterAction>', type: 'slot', default: '—', desc: "One small action (a ui-icon-button, size sm or md) at each picture's top-end corner on a round scrim backdrop, outside the tile's link or button: its own tab stop, and it never selects the tile. A mark's dot moves beside it. Context: the poster ($implicit) and index. 0.77.0." },
  ];
  protected readonly posterGridOut: ApiRow[] = [
    { name: 'select', type: 'number', default: '—', desc: 'The index of the tile that was activated.' },
    { name: 'tileDrop', type: 'UiPosterDrop', default: '—', desc: 'A draggable tile was dropped on a valid one: { dragged, target, draggedIndex, targetIndex }. Dropping anywhere else cancels with no event.' },
  ];
  protected readonly posterViewApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the view is showing.' },
    { name: 'src', type: 'string | null', default: 'null', desc: 'The picture.' },
    { name: 'label', type: 'string', default: "''", desc: "The dialog's accessible name and the picture's alt text." },
    { name: 'colors', type: 'string[] | null', default: 'null', desc: 'Fallback gradient when there is no picture, as on ui-poster-grid.' },
    { name: '<ng-content>', type: 'slot', default: '—', desc: 'Details and buttons, laid over the bottom of the picture on a ui-scrim.' },
  ];
  protected readonly posterViewOut: ApiRow[] = [{ name: 'closed', type: 'void', default: '—', desc: 'Closed by Esc or the close button.' }];
  protected readonly pickerItems = signal<UiImagePickerItem[]>(this.page(0));
  protected readonly busy = signal<string | null>(null);
  /** One chosen, and one still being made. */
  protected readonly making = signal(false);
  protected readonly madeItems = computed<UiImagePickerItem[]>(() => [...(this.making() ? [{ id: 'new', src: '', label: 'Being made', pending: true }] : []), ...this.page(0).slice(0, 3)]);
  protected readonly chosenArt = signal<string | null>('0');

  private page(from: number): UiImagePickerItem[] {
    const colours = ['#3d5afe', '#e5484d', '#2faa6e', '#d9a521', '#8a8f98'];
    return Array.from({ length: 8 }, (_, i) => ({
      id: String(from + i), src: grad(colours[(from + i) % 5], colours[(from + i + 2) % 5]), label: `Art ${from + i + 1}`,
      badge: (from + i) % 3 === 0 ? 'Moves' : undefined, disabled: from + i === 5, hint: from + i === 5 ? 'Too large' : undefined,
    }));
  }

  protected choose(item: UiImagePickerItem): void {
    this.busy.set(item.id);
    setTimeout(() => this.busy.set(null), 1200);
  }

  protected loadMore(): void {
    this.pickerItems.update((items) => [...items, ...this.page(items.length)]);
  }

  protected readonly mediaSelected = signal<string | null>(null);
  protected readonly mediaUploads = signal(0);
  protected readonly mediaItems = signal<UiMediaItem[]>([
    { id: 'm1', src: grad('#3d5afe', '#2faa6e'), alt: 'Boats in the harbour at dawn', caption: 'Photo: Harbourside Council' },
    { id: 'm2', src: grad('#d9a521', '#e5484d'), alt: 'Stalls at the Saturday market' },
    { id: 'm3', src: grad('#8a8f98', '#3d5afe'), alt: '', decorative: true },
  ]);
  protected readonly mediaPickerApi: ApiRow[] = [
    { name: 'items', type: 'UiMediaItem[]', default: '[]', desc: 'The library (alt text is the tile caption; decorative items say so). video: true draws the tile as the first frame of the clip (0.130.1).' },
    { name: '[(query)] / filterLocally', type: 'string / boolean', default: "'' / true", desc: 'The search; filtered here by alt and caption unless the app searches itself.' },
    { name: '[(selected)]', type: 'string | null', default: 'null', desc: 'The chosen image id.' },
    { name: 'accept / multipleUpload / uploading', type: 'string / boolean / boolean', default: "'image/*' / false / false", desc: 'The upload field; the button is busy while uploading.' },
    { name: 'labels', type: 'Partial<UiMediaPickerLabels>', default: 'English', desc: 'search, upload, decorative, empty, selected.' },
    { name: '(upload) / (pick)', type: 'File[] / UiMediaItem', default: '—', desc: 'Files chosen to upload / an image picked.' },
  ];
  protected readonly pickerApi: ApiRow[] = [
    { name: 'items', type: 'UiImagePickerItem[]', default: '[]', desc: 'The tiles; video: true shows a muted, still video (0.130.1).' },
    { name: 'busyId', type: 'string | null', default: 'null', desc: 'The tile being fetched; it shows a spinner and the others are disabled.' },
    { name: 'selectedId', type: 'string | null', default: 'null', desc: 'The chosen tile: a ring and a tick.' },
    { name: 'item: pending', type: 'boolean', default: 'false', desc: 'Still being made (0.146.0): a spinner stands where the picture will appear; the other tiles can be picked.' },
    { name: 'loading', type: 'boolean', default: 'false', desc: 'A page is loading (spinner under the grid).' },
    { name: 'hasMore', type: 'boolean', default: 'false', desc: 'Reaching the end emits (more), unless loading is on.' },
    { name: 'minThumb', type: 'string', default: "'96px'", desc: 'Min tile width.' },
    { name: 'captions', type: 'boolean', default: 'false', desc: 'Show each label under its tile.' },
    { name: 'emptyText', type: 'string', default: "''", desc: 'Shown when there are no items.' },
    { name: 'dragType', type: 'string | null', default: 'null', desc: 'Makes tiles draggable; drag data is the id under this type.' },
  ];
  protected readonly pickerOut: ApiRow[] = [
    { name: 'pick', type: 'UiImagePickerItem', default: '—', desc: 'A tile was chosen.' },
    { name: 'more', type: 'void', default: '—', desc: 'Scrolled near the end with hasMore on; the next page is wanted.' },
  ];
  protected readonly carouselApi: ApiRow[] = [
    { name: 'slides', type: 'UiCarouselSlide[]', default: '[]', desc: 'Slides: image, alt text and an optional caption (clamped to three lines). A slide\'s optional position { x, y } (percent, default 50/50) is the focal point of its cropped image, like CSS object-position.' },
    { name: 'autoplay', type: 'number', default: '0', desc: 'Auto-advance interval (ms); 0 = off.' },
    { name: 'index', type: 'number', default: '0', desc: 'Two-way (`[(index)]`). The slide showing; bind it to draw your own position marker.' },
    { name: 'dots', type: 'boolean', default: 'true', desc: 'Built-in dots. Turn off when drawing your own.' },
    { name: 'arrows', type: 'boolean', default: 'true', desc: 'Built-in arrows (shown only where there is a mouse).' },
    { name: '<ng-content>', type: 'slot', default: '—', desc: 'Laid over the slides, e.g. a title or counter.' },
  ];
  // Selectable demo: twelve photos, a selection bar, and a fake many-file job.
  protected readonly photos = Array.from({ length: 12 }, (_, i) => grad(['#3d5afe', '#2faa6e', '#8a8f98', '#7a4fa0', '#b34a3c', '#1f6f8b'][i % 6], ['#e5484d', '#d9a521', '#3d5afe', '#66c2a5', '#f2e1c2', '#99d8e2'][i % 6]));
  protected readonly selPicked = signal<ReadonlySet<number>>(new Set());
  protected readonly selNote = signal('Press and hold a photo to start selecting.');
  protected readonly selActions: UiSelectionAction[] = [
    { id: 'share', label: 'Share', icon: Share08Icon },
    { id: 'save', label: 'Save to gallery', icon: Download04Icon },
    { id: 'delete', label: 'Delete', icon: Delete02Icon, danger: true },
  ];
  protected togglePhoto(i: number): void {
    const next = new Set(this.selPicked());
    if (next.has(i)) next.delete(i);
    else next.add(i);
    this.selPicked.set(next);
  }
  protected selectAllPhotos(): void {
    this.selPicked.set(new Set(this.photos.map((_, i) => i)));
  }
  protected clearPhotos(): void {
    this.selPicked.set(new Set());
  }
  protected async act(id: string): Promise<void> {
    const n = this.selPicked().size;
    if (id === 'save') await this.runJob(`Saving ${n} photos`, n);
    this.selNote.set(id === 'share' ? `Shared ${n} photos.` : id === 'save' ? `Saved ${n} photos.` : `Deleted ${n} photos (not really).`);
    this.clearPhotos();
  }
  protected readonly jobOpen = signal(false);
  protected readonly jobTitle = signal('');
  protected readonly jobDone = signal(0);
  protected readonly jobTotal = signal(0);
  protected readonly jobDetail = signal<string | null>(null);
  protected readonly jobStopping = signal(false);
  /** One "file" every 120ms until done or cancelled; stopping takes a moment, as finishing the file in hand would. */
  protected async runJob(title: string, count: number): Promise<void> {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    this.jobTitle.set(title);
    this.jobTotal.set(count);
    this.jobDone.set(0);
    this.jobStopping.set(false);
    this.jobOpen.set(true);
    for (let i = 0; i < count && !this.jobStopping(); i++) {
      this.jobDetail.set(`IMG_${1000 + i}.jpg`);
      await wait(120);
      this.jobDone.set(i + 1);
    }
    if (this.jobStopping()) await wait(600);
    this.jobOpen.set(false);
    this.jobStopping.set(false);
  }
  protected readonly orderedIds = signal<readonly number[]>([0, 2]);
  protected orderedIndex(i: number): number {
    return this.orderedIds().indexOf(i) + 1;
  }
  protected toggleOrdered(i: number): void {
    const cur = this.orderedIds();
    if (cur.includes(i)) this.orderedIds.set(cur.filter((x) => x !== i));
    else if (cur.length < 3) this.orderedIds.set([...cur, i]);
  }
  protected readonly selectableApi: ApiRow[] = [
    { name: 'selected', type: 'boolean', default: 'false', desc: 'Whether this tile is selected.' },
    { name: 'selecting', type: 'boolean', default: 'false', desc: 'Selection mode: the marks show.' },
    { name: 'label', type: 'string | null', default: 'null', desc: "The tile's accessible name." },
    { name: 'borderRadius', type: 'string | null', default: 'null', desc: "The tile's corners (any CSS radius); the theme's radius when null." },
    { name: 'order', type: 'number | null', default: 'null', desc: 'Optional 1-based selection index rendered as a primary badge in the top-end corner.' },
    { name: 'dimmed', type: 'boolean', default: 'false', desc: 'Dims unselected tiles (0.45 opacity) when a maximum selection limit is reached.' },
    { name: '[tile-top-end], [tile-bottom-start], [tile-bottom-end]', type: 'slots', default: '—', desc: 'Logical corner overlay slots (space1 inset, pointer-events: none) for video duration pills or like counts.' },
    { name: '<ng-content>', type: 'slot', default: '—', desc: 'The tile (a picture).' },
  ];
  protected readonly selectableOut: ApiRow[] = [
    { name: 'tap', type: 'void', default: '—', desc: 'A click, tap, Enter or Space (open, or toggle while selecting).' },
    { name: 'longPress', type: 'void', default: '—', desc: 'Held 500ms without moving 10px or scrolling; the context-menu key or Shift+F10.' },
    { name: 'doubleTap', type: '{ x: number; y: number }', default: '—', desc: 'With doubleTapEnabled: two taps close together (see Likes).' },
  ];
  protected readonly likeOpen = signal(0);
  protected readonly likes = signal([0, 3, 1250, 0, 12, 1].map((count) => ({ count, liked: false })));
  protected setLiked(i: number, liked: boolean): void {
    this.likes.update((all) => all.map((l, j) => (j !== i || l.liked === liked ? l : { liked, count: l.count + (liked ? 1 : -1) })));
  }
  protected readonly likeApi: ApiRow[] = [
    { name: 'ui-like-count [count]', type: 'number', default: '0', desc: 'Hearts on the item. Nothing shows at 0 unless liked.' },
    { name: 'ui-like-count [liked]', type: 'boolean', default: 'false', desc: 'You liked it: the heart is filled.' },
    { name: 'ui-like-count [size]', type: "'sm' | 'md'", default: "'sm'", desc: 'sm for grid tiles, md for larger cards.' },
    { name: 'ui-heart-burst play(x?, y?)', type: 'method', default: '—', desc: 'Pops a heart at a point inside its box (the centre without one).' },
    { name: 'ui-heart-burst [size]', type: 'number', default: '88', desc: "The heart's size in px." },
    { name: 'ui-like-button [liked] / [count] / [disabled]', type: 'boolean / number / boolean', default: 'false / 0 / false', desc: 'State shown; the count hides at 0.' },
    { name: 'ui-like-button [tone]', type: "'media' | 'surface'", default: "'media'", desc: 'White over media, or text colour on a normal background.' },
    { name: 'ui-selectable [doubleTapEnabled]', type: 'boolean', default: 'false', desc: 'Listen for double taps; a single tap then waits 280ms.' },
    { name: 'ui-media-lightbox [doubleTap] / (doubleTapped) / playHeart(x, y)', type: "'zoom' | 'emit'", default: "'zoom'", desc: 'emit: a double tap reports the item and point instead of zooming; playHeart pops the heart there. Put ui-like-button in the [lightbox-bottom] slot (0.63.1), the start of the bottom bar.' },
  ];
  protected readonly avatarTagLogo = grad('#1f6f8b', '#66c2a5');
  protected readonly avatarTagAlbums = [
    { cover: grad('#3d5afe', '#e5484d'), venue: 'Coco Palm', logo: grad('#1f6f8b', '#66c2a5') },
    { cover: grad('#f7f3ea', '#ffffff'), venue: 'The Sunset Ballroom at Kurumba Maldives Resort', logo: grad('#b34a3c', '#f2e1c2') },
    { cover: grad('#2faa6e', '#d9a521'), venue: 'Bandos Hall', logo: null },
    { cover: grad('#7a4fa0', '#99d8e2'), venue: 'Dharubaaruge', logo: 'data:image/png;base64,broken' },
  ];
  protected readonly avatarTagCode = `<ui-poster-grid [posters]="albums" (select)="open($event)">
  <ng-template uiPosterDetails let-p><strong>{{ p.label }}</strong></ng-template>
  <!-- Over each picture's top-left corner, inside it -->
  <ng-template uiPosterCorner let-i="index">
    <ui-avatar-tag size="xs" prefix="At" [name]="venues[i].name" [src]="venues[i].logo" />
  </ng-template>
</ui-poster-grid>
<ui-avatar-tag variant="plain" prefix="At" [name]="venue.name" [src]="venue.logo" />`;
  protected readonly avatarTagPosters: UiPoster[] = [
    { src: this.avatarTagAlbums[0].cover, label: 'Aisha and Ali', mark: { tone: 'primary', label: 'New' } },
    { src: this.avatarTagAlbums[1].cover, label: 'Hawwa turns 30' },
    { src: this.avatarTagAlbums[2].cover, label: 'Eid get-together' },
    { src: null, label: 'Office dinner', colors: ['#5b2a86', '#e5484d'] },
  ];
  protected readonly avatarTagApi: ApiRow[] = [
    { name: 'name', type: 'string', default: "''", desc: 'The name shown, ellipsised when long; its first letter is the fallback picture.' },
    { name: 'src', type: 'string | null', default: 'null', desc: "The picture's URL (decorative). Missing or failing: the first letter." },
    { name: 'prefix', type: 'string | null', default: 'null', desc: 'Words read before the name, e.g. "At" for "At Coco Palm". Not shown unless showPrefix.' },
    { name: 'showPrefix', type: 'boolean', default: 'false', desc: 'Shows the prefix too, for a credit: "by Studio Reef". The letter still comes from the name (0.140.0).' },
    { name: 'variant', type: "'overlay' | 'plain'", default: "'overlay'", desc: 'overlay: dark see-through pill for photos; plain: for a normal surface.' },
    { name: 'size', type: "'sm' | 'xs'", default: "'sm'", desc: 'sm: 20px picture (a post); xs: 16px picture (a small tile corner).' },
    { name: 'glass', type: 'boolean', default: 'config.glass', desc: 'Blur what is behind the tag and light its rim.' },
  ];
  protected readonly likeOut: ApiRow[] = [
    { name: 'ui-like-button (likedChange)', type: 'boolean', default: '—', desc: 'The new state; the count is yours to update.' },
    { name: 'ui-selectable (doubleTap)', type: '{ x, y }', default: '—', desc: 'Two taps within 280ms and 24px, with the point relative to the tile.' },
  ];
  protected readonly masonryColumns = signal(3);
  protected readonly masonryRatios = Array.from({ length: 60 }, (_, i) => [1, 1.5, 0.66, 1.25, 0.8][(i * 7) % 5]);
  protected readonly masonryColours = ['#3d5afe', '#e5484d', '#2faa6e', '#d9a521', '#8a8f98', '#5b2a86'];
  protected readonly masonryApi: ApiRow[] = [
    { name: 'ratios', type: 'number[]', default: '[]', desc: "Each item's height / width; its length is the number of tiles. Bad values count as square." },
    { name: 'columns', type: 'number (model)', default: '2', desc: 'Columns shown, two-way: a pinch changes it, and any change animates.' },
    { name: 'gap', type: 'number', default: '4', desc: 'Space between tiles, px.' },
    { name: 'minColumns / maxColumns', type: 'number', default: '1 / 5', desc: 'How far a pinch can go.' },
    { name: 'pinchable', type: 'boolean', default: 'true', desc: 'Let a two-finger pinch change the count.' },
    { name: 'duration', type: 'number', default: '280', desc: 'How long the change between sizes takes, ms (ease-out).' },
    { name: 'keyOf', type: '(index) => unknown', default: 'index', desc: 'A stable identity per item, so tiles survive a change of order.' },
    { name: '<ng-template uiMasonryTile>', type: 'slot', default: '—', desc: 'One tile, filling its box; context: the index ($implicit).' },
  ];
  protected readonly masonryOut: ApiRow[] = [{ name: 'columnsChange', type: 'number', default: '—', desc: 'The new column count after a pinch.' }];
  protected readonly fltItems = Array.from({ length: 30 }, (_, n) => ({
    n, who: ['Aisha', 'Ali', 'Mariyam', 'Hassan', 'Shaina', 'Ibrahim', 'Fathimath', 'Ahmed', 'Zara', 'Moosa'][(n * 7) % (n < 12 ? 3 : 10)], video: n % 5 === 0,
  }));
  protected readonly fltValue = signal<UiFilterValue>({});
  protected readonly fltSections = computed<UiFilterSection[]>(() => {
    const counts = new Map<string, number>();
    for (const it of this.fltItems) counts.set(it.who, (counts.get(it.who) ?? 0) + 1);
    const videos = this.fltItems.filter((it) => it.video).length;
    return [
      { id: 'who', title: 'Uploaded by', multiple: true, allLabel: 'Everyone', allCount: this.fltItems.length,
        options: [...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ id: name, label: name, count })) },
      { id: 'kind', title: 'Type', allLabel: 'Photos and videos',
        options: [{ id: 'photo', label: 'Photos', count: this.fltItems.length - videos }, { id: 'video', label: 'Videos', count: videos }] },
    ];
  });
  protected readonly fltShown = computed(() => {
    const v = uiFilterPrune(this.fltSections(), this.fltValue());
    return this.fltItems.filter((it) => (!v['who'] || v['who'].includes(it.who)) && (!v['kind'] || v['kind'].includes(it.video ? 'video' : 'photo')));
  });
  protected readonly filterApi: ApiRow[] = [
    { name: 'sections', type: 'UiFilterSection[]', default: '[]', desc: 'The panel, top to bottom. Add one to add a filter.' },
    { name: 'value', type: 'UiFilterValue (model)', default: '{}', desc: 'Chosen option ids by section id, two-way; changes on every tap.' },
    { name: 'resultCount', type: 'number | null', default: 'null', desc: 'How many pass: the footer reads Show N; null: Done.' },
    { name: 'label / title', type: 'string', default: "'' (Filter)", desc: "The button's words / the panel's title (default the label)." },
    { name: 'countStyle', type: "'badge' | 'inline'", default: "'badge'", desc: 'Corner count bubble, or inline text such as Filter (2).' },
    { name: 'size', type: "'sm' | 'md'", default: "'sm'", desc: 'The button size (44px to the touch either way).' },
    { name: 'narrowAt', type: 'number', default: '600', desc: 'Below this width (px) the panel is a bottom sheet, else a popover.' },
    { name: 'open', type: 'boolean (model)', default: 'false', desc: 'Whether the panel is open.' },
    { name: 'disabled · glass · radius', type: 'boolean', default: 'false · UiConfig', desc: 'The button off; the popover see-through; square corners.' },
    { name: 'ui-filter-chips: sections, value (model), label', type: '', default: '', desc: 'The filters that are on as chips (× turns one off) and Clear all; nothing while none is on.' },
    { name: 'ui-filter-button: count, countStyle, label, size, disabled', type: '', default: '', desc: 'Only the button, for your own panel.' },
    { name: 'ui-filter-panel: sections, value (model)', type: '', default: '', desc: 'Only the sections, for your own container.' },
    { name: 'ui-filter-footer: count, resultCount → clearAll, done', type: '', default: '', desc: 'Only the footer.' },
  ];
  protected readonly selectionBarApi: ApiRow[] = [
    { name: 'count', type: 'number', default: '0', desc: 'How many are selected.' },
    { name: 'total', type: 'number | null', default: 'null', desc: 'Everything there is; at count == total the toggle reads Clear.' },
    { name: 'actions', type: 'UiSelectionAction[]', default: '[]', desc: 'The buttons at the end.' },
    { name: 'canSelectAll', type: 'boolean', default: 'true', desc: 'Show Select all.' },
    { name: 'canClear', type: 'boolean', default: 'true', desc: 'Show Clear once everything is selected.' },
    { name: 'cancelLabel', type: 'string | null', default: 'null', desc: 'Optional text for the cancel button (e.g. "Done"); renders a ghost ui-button instead of the X icon.' },
    { name: 'docked', type: 'boolean', default: 'false', desc: 'Fixes the bar to the bottom of the viewport with surface fill, top border, and safe-area inset padding.' },
    { name: 'maxWidth', type: 'number | null', default: 'null', desc: 'Optional maximum width (px) for the inner bar row.' },
  ];
  protected readonly selectionBarOut: ApiRow[] = [
    { name: 'cancel', type: 'void', default: '—', desc: 'The X: leave selecting.' },
    { name: 'selectAll', type: 'void', default: '—', desc: 'Select all pressed.' },
    { name: 'clear', type: 'void', default: '—', desc: 'Clear pressed.' },
    { name: 'action', type: 'string', default: '—', desc: 'The id of the action pressed.' },
  ];
  protected readonly taskApi: ApiRow[] = [
    { name: 'title', type: 'string', default: '(required)', desc: 'What the job is; also names the bar and the dialog.' },
    { name: 'done', type: 'number', default: '0', desc: 'How many are finished.' },
    { name: 'total', type: 'number', default: '0', desc: 'How many there are; 0 sweeps the bar.' },
    { name: 'detail', type: 'string | null', default: 'null', desc: 'A line under the count, e.g. the file in hand.' },
    { name: 'cancelLabel', type: 'string', default: "strings.cancel", desc: 'The Cancel button.' },
    { name: 'stopping', type: 'boolean', default: 'false', desc: 'Two-way (`[(stopping)]`). Set by Cancel; shows Stopping until closed.' },
    { name: 'open', type: 'boolean', default: 'false', desc: 'ui-task-progress-dialog only. Two-way (`[(open)]`); the job sets it false to close.' },
  ];
  protected readonly taskOut: ApiRow[] = [{ name: 'cancel', type: 'void', default: '—', desc: 'Cancel pressed (or Escape in the dialog).' }];
  protected readonly galleryApi: ApiRow[] = [
    { name: 'images', type: 'UiGalleryImage[]', default: '[]', desc: 'Images: the full src, an optional smaller thumb, and alt.' },
    { name: 'minThumb', type: 'string', default: "'120px'", desc: 'Min thumbnail width.' },
  ];
}
