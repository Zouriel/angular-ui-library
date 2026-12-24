import { Component, TemplateRef, inject, signal, viewChild } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import FileAddIcon from '@hugeicons/core-free-icons/FileAddIcon';
import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon';
import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import Settings01Icon from '@hugeicons/core-free-icons/Settings01Icon';
import Moon02Icon from '@hugeicons/core-free-icons/Moon02Icon';
import Mic01Icon from '@hugeicons/core-free-icons/Mic01Icon';
import Edit02Icon from '@hugeicons/core-free-icons/Edit02Icon';
import SentIcon from '@hugeicons/core-free-icons/SentIcon';
import { UiText } from '@zouriel/ui/text';
import { FormsModule } from '@angular/forms';
import { UiFormField, UiInput, UiPhoneInput } from '@zouriel/ui/form';
import { UiMultiSelect, type UiComboboxOption } from '@zouriel/ui/combobox';
import { UiButton, UiIconButton } from '@zouriel/ui/button';
import { UiBackdrop, UiTooltip, UiHint, UiPopover, UiMenu, UiContextMenu, type UiMenuItem, type UiHintCloseReason, type UiHintPlacement } from '@zouriel/ui/overlay';
import { UiModal, UiDrawer, UiConfirmDialog, UiToastService, UiBlobToast, UiBottomSheet, UiSnackbar, UiSnackbarService, UiActionSheet, type UiToast } from '@zouriel/ui/dialog';
import { UiCommandPalette, type UiCommand } from '@zouriel/ui/command-palette';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';

const MENU_ITEM = "interface UiMenuItem {\n  label: string;\n  value: string;\n  disabled?: boolean;\n  danger?: boolean;\n}";

@Component({
  selector: 'page-overlays',
  imports: [ UiFormField, UiInput, UiPhoneInput, UiMultiSelect, FormsModule, UiBottomSheet, UiBackdrop, UiCommandPalette, HugeiconsIconComponent,
    UiText, UiButton, UiIconButton, UiTooltip, UiHint, UiPopover, UiMenu, UiContextMenu, UiModal, UiDrawer, UiConfirmDialog, UiSnackbar,
    DocPage, DocSection, DocDemo, UiBlobToast,
  ],
  template: `
    <doc-page eyebrow="Components" title="Overlays & dialogs"
      lead="Anchored overlays (tooltip, popover, menu, context menu) use the CDK Overlay and flip or shift to stay on screen. Dialogs (modal, drawer, confirm) trap focus, lock scroll and give focus back on close. Also here: backdrop, bottom sheet, toasts and the command palette. Overlays come from @zouriel/ui/overlay, dialogs and toasts from @zouriel/ui/dialog, the palette from @zouriel/ui/command-palette.">

      <doc-section name="Tooltip" selector="[uiTooltip]" [api]="tooltipApi"
        summary="Directive. Shows on hover and keyboard focus, hides on leave, blur and Escape. Backed by the CDK Overlay: if there is no room on the chosen side it flips to the opposite one, and it is kept 8px inside the viewport. Sets aria-describedby on the host while shown. The text is the directive value; an empty string shows nothing.">
        <doc-demo lang="ts + html" code="import { UiTooltip } from '@zouriel/ui/overlay';

<button uiTooltip=&quot;Saved to cloud&quot; uiTooltipPosition=&quot;top&quot;>Hover</button>">
          <ui-button variant="outline" uiTooltip="Backed by the CDK Overlay">Hover me</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Hint" anchor="hint" selector="[uiHint]" [api]="hintApi"
        summary="A coachmark: a small callout pointed at an element, opened from code (a first-run tip, “hold to record”). Not a dialog: it is a polite live region (role=status), never takes focus and never blocks typing or taps outside it. It closes on a tap on it or on its anchor, on Escape, or after uiHintDuration ms (0 keeps it until dismissed), and uiHintClosed says why. Above or below, it slides along that side to stay on screen and flips to the opposite side only when there is no room; it never moves beside the anchor unless placed there. It follows the anchor when it moves, and the arrow keeps pointing at it. start and end follow the text direction. Primary colours from the theme; under reduced motion it only fades.">
        <doc-demo lang="ts + html" code="import { UiHint, type UiHintCloseReason } from '@zouriel/ui/overlay';

<ui-icon-button label=&quot;Record&quot; [uiHint]=&quot;'Hold to record a voice note'&quot;
  [(uiHintOpen)]=&quot;showHint&quot; uiHintPlacement=&quot;top&quot; [uiHintDuration]=&quot;6000&quot;
  (uiHintClosed)=&quot;closedBy = $event&quot;>…</ui-icon-button>">
          <div class="hint-demo">
            <ui-icon-button label="Record a voice note" variant="outline" [uiHint]="'Hold to record a voice note'" [(uiHintOpen)]="hintOpen"
              [uiHintPlacement]="hintPlacement()" [uiHintDuration]="hintSticky() ? 0 : 6000" [uiHintDismissible]="hintSticky()"
              (uiHintClosed)="hintReason.set($event)"><hugeicons-icon [icon]="micIcon" [size]="16" [strokeWidth]="1.8" /></ui-icon-button>
            <ui-button size="sm" (click)="hintOpen.set(true)">Show hint</ui-button>
            @for (p of hintPlacements; track p) {
              <ui-button size="sm" [variant]="hintPlacement() === p ? 'secondary' : 'ghost'" (click)="hintPlacement.set(p)">{{ p }}</ui-button>
            }
            <ui-button size="sm" [variant]="hintSticky() ? 'secondary' : 'ghost'" (click)="hintSticky.set(!hintSticky())">Until dismissed, with ×</ui-button>
            <ui-text variant="caption">Closed by: {{ hintReason() }}</ui-text>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Popover" selector="ui-popover" [api]="popoverApi"
        summary="Click-triggered floating panel (role=&quot;dialog&quot;). Project the trigger with [popover-trigger] and the panel body as default content. Closes on outside click and Escape. Focus is not moved into the panel; when Escape closes it from inside, focus goes back to the trigger. The panel is named by label (aria-label) when set, otherwise by the trigger's text (aria-labelledby). Falls back to above the trigger when there is no room below, and shifts sideways to stay on screen.">
        <doc-demo code="<ui-popover [(open)]=&quot;open&quot; placement=&quot;bottom-start&quot; label=&quot;Popover&quot;>
  <ui-button popover-trigger>Open</ui-button>
  Panel content
</ui-popover>">
          <ui-popover>
            <ui-button popover-trigger variant="outline">Open popover</ui-button>
            <ui-text variant="label">Popover</ui-text>
            <ui-text variant="caption">Anchored to its trigger.</ui-text>
          </ui-popover>
        </doc-demo>
      </doc-section>

      <doc-section name="Menu" selector="ui-menu" [api]="menuApi" [outputs]="menuOut" [shapes]="MENU_ITEM"
        summary="Dropdown menu (role=&quot;menu&quot;). Project the trigger with [menu-trigger]; pass items; listen to (select). Opening focuses the first enabled item; ArrowUp/Down, Home and End move focus, Enter activates. Choosing an item or pressing Escape closes it and puts focus back on the trigger; Tab closes it and moves on. Flips above, or lines up with the trigger's right edge, to stay on screen.">
        <doc-demo lang="ts + html" code="import { UiMenu, type UiMenuItem } from '@zouriel/ui/overlay';

<ui-menu [items]=&quot;items&quot; (select)=&quot;run($event)&quot;>
  <ui-button menu-trigger>Actions</ui-button>
</ui-menu>">
          <ui-menu [items]="menuItems" (select)="toast.info($event.label)">
            <ui-button menu-trigger variant="outline">Actions <hugeicons-icon aria-hidden="true" [icon]="icons.chevron" [size]="16" [strokeWidth]="1.8" /></ui-button>
          </ui-menu>
        </doc-demo>
      </doc-section>

      <doc-section name="Context menu" selector="[uiContextMenu]" [api]="ctxApi" [outputs]="ctxOut" [shapes]="MENU_ITEM"
        summary="Directive. Right-click, the context-menu key / Shift+F10, or a 500ms touch long-press opens it at the pointer; moving 10px, scrolling, lifting early, or a second finger cancels the hold. With openOnClick, an ordinary click/tap and Enter/Space also open it. The menu flips and shifts inside the screen, focuses its first item, and returns focus after Escape or a choice.">
        <doc-demo code="<div tabindex=&quot;0&quot; [uiContextMenu]=&quot;items&quot; [openOnClick]=&quot;true&quot; (contextSelect)=&quot;run($event)&quot;>Open menu</div>">
          <div class="ctx" tabindex="0" [uiContextMenu]="menuItems" [openOnClick]="true" (contextSelect)="toast.info($event.label)">Click, hold, or right-click me</div>
        </doc-demo>
      </doc-section>

      <doc-section name="Modal" selector="ui-modal" [api]="modalApi"
        summary="Centered dialog (role=&quot;dialog&quot;, aria-modal). Opens on its own layer at the end of <body>, so a transformed or clipped ancestor cannot squash it. Moves focus inside and traps it (CDK a11y), gives focus back to what had it when it closes, locks body scroll, and closes on Escape or a backdrop click. Only the body scrolls; the header and footer stay put. size=&quot;full&quot; fills the screen with no padding, for editors opened over a page.">
        <doc-demo lang="ts + html" code="import { UiModal } from '@zouriel/ui/dialog';

<ui-modal [(open)]=&quot;open&quot; title=&quot;Title&quot; size=&quot;md&quot;>
  Body…
  <div modal-footer><ui-button>Save</ui-button></div>
</ui-modal>">
          <ui-button (click)="modal.set(true)">Open modal</ui-button>
        </doc-demo>
        <doc-demo [code]="formModalCode">
          <ui-button variant="outline" (click)="formModal.set(true)">Form fields inside modal</ui-button>
        </doc-demo>
        <doc-demo [code]="responsiveModalCode">
          <ui-button variant="outline" (click)="responsiveModal.set(true)">Responsive sheet-or-modal</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Drawer" selector="ui-drawer" [api]="drawerApi" [outputs]="drawerOut"
        summary="Edge-anchored panel that slides in from side (role=&quot;dialog&quot;, aria-modal). Like the modal it opens on its own layer at the end of <body>, traps focus and gives it back on close, locks scroll, and closes on Escape or a backdrop click. With [modal]=&quot;false&quot; it sits over the page without blocking it (no backdrop, scroll lock or focus trap; Escape still closes it), for a peek opened on hover; (panelEnter) and (panelLeave) say when the pointer enters or leaves it. Left and right drawers are up to 360px wide; top and bottom ones up to 320px tall. A bottom drawer rests on the on-screen keyboard while it is up (0.41.3), sized to the part left visible, so its fields and footer stay in view. Project the body as content. [drawer-header] and [drawer-footer] are fixed above and below it: only the body scrolls, the footer stays at the bottom of the panel (clear of the home indicator), and a hairline shows under the header and over the footer while the body is scrolled out of sight on that side. Focus and screen readers go header, body, footer.">
        <doc-demo code="<ui-drawer [(open)]=&quot;open&quot; side=&quot;right&quot; title=&quot;Panel&quot;>…</ui-drawer>">
          <ui-button variant="outline" (click)="drawer.set(true)">Open drawer</ui-button>
        </doc-demo>
        <doc-demo [code]="chatsDrawerCode">
          <ui-button (click)="chatsDrawer.set(true)">Chats (fixed header and footer)</ui-button>
        </doc-demo>
        <doc-demo [code]="formDrawerCode">
          <ui-button variant="outline" class="open-form-drawer" (click)="formDrawer.set(true)">Bottom drawer with fields</ui-button>
        </doc-demo>
        <doc-demo [code]="fitDrawerCode">
          <ui-button variant="outline" class="open-fit-drawer" (click)="fitDrawer.set(true)">Edit guest (fits content)</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Action sheet" selector="UiActionSheet · ui-action-sheet" [api]="sheetActionApi" [shapes]="ACTION"
        summary="A compact list of actions in a bottom drawer with a drag handle, as tall as its content (up to 90% of the screen, then the rows scroll). An optional title (a guest's name) and a muted message sit above full-width 48px rows with a 20px icon. Danger rows are red, icon too, and always come after the others. open() resolves with the chosen action's value; the backdrop, a swipe down, Escape and Cancel resolve undefined. Focus starts on the first action and the arrow keys move between rows. (0.61.0)">
        <doc-demo [code]="actionSheetCode">
          <ui-button class="open-action-sheet" (click)="openActions()">Guest actions</ui-button>
          <ui-text variant="caption">Chose: {{ sheetChoice() }}</ui-text>
        </doc-demo>
      </doc-section>

      <doc-section name="Confirm dialog" selector="ui-confirm-dialog" [api]="confirmApi" [outputs]="confirmOut"
        summary="Confirm/cancel prompt built on a small ui-modal, so it traps and returns focus the same way. Bind [(open)]; listen to (confirm) and (cancel). (cancel) fires only for the Cancel button: Escape, the backdrop and the close button just set open to false. Normally both buttons sit right-aligned; with destructive the confirm button turns red and Cancel moves to the far left, away from it. Labels too long for one line stack the buttons.">
        <doc-demo code="<ui-confirm-dialog [(open)]=&quot;open&quot; title=&quot;Delete?&quot; message=&quot;…&quot;
  confirmLabel=&quot;Delete&quot; [destructive]=&quot;true&quot; (confirm)=&quot;remove()&quot; />">
          <ui-button variant="destructive" (click)="confirm.set(true)">Delete…</ui-button>
          <ui-button variant="outline" (click)="confirmLong.set(true)">Long labels</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Backdrop" selector="ui-backdrop" [api]="backdropApi" [outputs]="backdropOut"
        summary="The dimmed full-screen layer behind an overlay of your own. Render it with @if; it fades in and out with the shared backdrop animation and reports clicks so you can close what it sits behind. It does nothing else: focus, Escape and scroll locking are up to you.">
        <doc-demo code="@if (open()) {
  <ui-backdrop [blur]=&quot;true&quot; (backdropClick)=&quot;open.set(false)&quot; />
  <my-panel />
}">
          <ui-button variant="outline" (click)="backdrop.set(true)">Show backdrop</ui-button>
        </doc-demo>
      </doc-section>

      <doc-section name="Bottom sheet" selector="ui-bottom-sheet" [api]="sheetApi" [outputs]="sheetOut"
        summary="A panel that rests at the bottom of the screen and is dragged between heights: the mobile stand-in for a sidebar. Drag or flick the header to resize it; pulling the body down moves the sheet when the content is already at its top, and pushing the body up only ever scrolls the content (bodyExpands brings back growing it). The handle is a button that steps through the snaps (ArrowUp/Down on it do the same). Non-modal by default: opening it does not move focus and Tab can leave it. With backdrop it is modal while open: the page dims and a tap on it closes the sheet, the sheet is aria-modal, focus moves in (to the element marked cdkFocusInitial, else the handle) and Tab is trapped inside. Escape closes it while focus is inside; closing either way sends focus back to where it came from. Fingers are followed with touch events, so it drags on a phone even inside scrolling pages. While an on-screen keyboard is up it rests on top of it. [sheet-footer] content (0.44.0) is a primary action bar pinned to the bottom of the visible sheet at every open snap, the peek included: the body scrolls above it, it has a top hairline, the sheet's surface and the safe area below it, it counts in coverChange and rests on the keyboard with the sheet, and a snap too short for the header and the footer is raised to fit them. Positioned fixed, so keep it out of transformed ancestors.">
        <doc-demo lang="ts + html" code="import { UiBottomSheet } from '@zouriel/ui/dialog';

<ui-bottom-sheet [(snap)]=&quot;snap&quot; [snaps]=&quot;[0, 0.4, 0.9]&quot; title=&quot;Layers&quot; [offset]=&quot;56&quot;>
  …content…
  <!-- 0.44.0: pinned to the bottom of the visible sheet at every snap; the body scrolls above it. -->
  <div sheet-footer><ui-button [block]=&quot;true&quot;>Apply the layers</ui-button></div>
</ui-bottom-sheet>">
          <div class="row">
            <ui-button variant="outline" (click)="sheetSnap.set(1)">Open half</ui-button>
            <ui-button variant="outline" (click)="sheetSnap.set(2)">Open full</ui-button>
            <ui-button variant="outline" (click)="sheetModal.set(true); sheetSnap.set(1)">Open with backdrop</ui-button>
            <span class="sheet-state">snap: {{ sheetSnap() }}</span>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Toast" selector="UiToastService · ui-toast-host" [api]="toastApi"
        summary="Imperative notifications. Render <ui-toast-host /> once near the app root (this site does), then call the service: show(options), or info/success/warning/danger(message, title?). Each returns an id; dismiss(id) removes it. Toasts stack at the host's position (a corner, or centred on the top or bottom edge), newest last, slide in from that edge and back out toward it, and leave on their own after duration ms (4000 by default; 0 keeps them). The countdown pauses while the pointer or focus is on a toast and resumes with the time left, at least one more second. Warning and danger toasts use role=&quot;alert&quot;, the rest role=&quot;status&quot;, inside an aria-live=&quot;polite&quot; region. For a quick note about something the person just did, like Deleted with Undo, use the snackbar below."
        [shapes]="TOAST">
        <doc-demo lang="ts" code="import { UiToastService, UiToastHost } from '@zouriel/ui/dialog';

// once, in the root component's template: <ui-toast-host position=&quot;bottom-end&quot; />
toast = inject(UiToastService);
this.toast.success('Saved', 'Done');
this.toast.show({ message: 'Hi', duration: 0 });
this.toast.show({ message: 'Layer deleted', duration: 6000, action: { label: 'Undo', run: () => undo() } });">
          <div class="row">
            <ui-button variant="outline" (click)="toast.success('Changes saved', 'Success')">Success</ui-button>
            <ui-button variant="outline" (click)="toast.danger('Could not connect', 'Error')">Error</ui-button>
            <ui-button variant="outline" (click)="toast.show({ message: 'Layer deleted', duration: 6000, action: { label: 'Undo', run: undoToast } })">With action</ui-button>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Blob toast" selector="UiToastService.blob · update · promise" [api]="blobApi"
        summary="A toast drawn as one liquid shape (0.88.0): a dark pill with the tone's icon and the title, which grows a card beneath it for the message, your own content and a full-width action. The pill stays on top as a tab and joins the card with curved shoulders. It uses the inverted surface the snackbar uses (near-black on a light theme, near-white on a dark one) and colours the icon, title and action by tone. Call blob(title, options), or show({ variant: 'blob' }); with no message, content or action it stays a pill. update(id, changes) changes a showing toast: the card closes to the pill, the title and colour change there, and it opens again. promise(promise, { loading, success, error }) shows a loading pill with a spinner and turns it into the success or error toast when the promise settles. Blob toasts sit in the same stack as the others, on the host's side (the pill in the middle for a centred host). One blob toast opens its card by itself; when more than one is showing they stay pills, and each opens while the pointer or focus is on it, or on a click or tap of its pill (the host's blobExpand: 'auto', the default; 'always' opens every one, 'hover' none by itself). Clicking the pill of an open toast, or of one with no card, dismisses it."
        [shapes]="BLOB">
        <doc-demo lang="ts" code="toast = inject(UiToastService);

this.toast.blob('Changes Saved', { tone: 'success', message: 'Changes saved successfully to the database.' });
this.toast.blob('New Update Available', { message: 'Version 2.4 is ready.', action: { label: 'Share Now', run: () => share() } });

// a loading pill that becomes a success card, or an error card
this.toast.promise(book(), {
  loading: 'Booking Flight',
  success: (b) => ({ title: 'Booking Confirmed', content: this.flightTpl, action: { label: 'View Details', run: () => open(b) } }),
  error: { title: 'Something Went Wrong', message: 'The booking did not go through.' },
});

// or by hand
const id = this.toast.blob('Uploading', { loading: true });
this.toast.update(id, { loading: false, tone: 'success', title: 'File Uploaded', message: 'report.pdf is in your files.' });">
          <div class="blob-stage">
            <ui-blob-toast [toast]="blobDemo()" side="center" (act)="blobState('saved')" (dismiss)="blobState('saved')" />
          </div>
          <div class="row">
            <ui-button variant="outline" (click)="blobState('saved')">Success</ui-button>
            <ui-button variant="outline" (click)="blobState('error')">Error</ui-button>
            <ui-button variant="outline" (click)="blobState('warning')">Warning</ui-button>
            <ui-button variant="outline" (click)="blobState('info')">Info with action</ui-button>
            <ui-button variant="outline" (click)="blobBooking()">Promise with custom content</ui-button>
            <ui-button variant="outline" (click)="blobState('pill')">Pill only</ui-button>
          </div>
          <div class="row">
            <ui-button (click)="toast.blob('Changes Saved', { tone: 'success', message: 'Changes saved successfully to the database. Please refresh the page to see the changes.' })">Show in the stack</ui-button>
            <ui-button (click)="blobStackPromise()">Promise in the stack</ui-button>
            <ui-button variant="outline" (click)="blobStackThree()">Three at once (hover to open)</ui-button>
          </div>
          <ng-template #flight>
            <div class="flight">
              <div class="flight-head"><strong>Coastal Air</strong><span>CA 204</span></div>
              <div class="flight-route">
                <span>HBR</span>
                <svg viewBox="0 0 160 30" preserveAspectRatio="none" aria-hidden="true"><path d="M4 26 Q80 -14 156 26" /></svg>
                <span>NTG</span>
              </div>
            </div>
          </ng-template>
        </doc-demo>
      </doc-section>

      <doc-section name="Snackbar" selector="UiSnackbarService · ui-snackbar-host · ui-snackbar" [api]="snackApi" [shapes]="SNACK"
        summary="A short note about something the person just did, with at most one action: Deleted with Undo, Grouped, Keyframe added. It is a compact inverted bar centred at the bottom of the screen, the one the form builder uses. Only one shows at a time; a new one replaces it. Render <ui-snackbar-host /> once near the app root (this site does) and call the service: show('Saved'), or show({ message, title?, action?, duration? }). It leaves after 4 s, or 10 s when it has an action so there is time to reach Undo, and holds while the pointer or focus is on it. offset lifts it above a bottom bar. Screen readers hear it through an always-present polite live region. Use toasts instead for messages that should stack or carry a tone, such as errors. Editors that place it themselves (the form builder does) can use the bare ui-snackbar.">
        <doc-demo lang="ts + html" code="import { UiSnackbarService, UiSnackbarHost } from '@zouriel/ui/dialog';

// once, in the root component's template: <ui-snackbar-host [offset]=&quot;bottomBarHeight&quot; />
snackbar = inject(UiSnackbarService);
this.snackbar.show('Grouped');
this.snackbar.show({ message: 'Deleted “Title”', action: { label: 'Undo', run: () => store.undo() } });

// or just the bar, positioned by you:
<ui-snackbar message=&quot;Deleted “Title”&quot; actionLabel=&quot;Undo&quot; (action)=&quot;undo()&quot; />">
          <div class="row">
            <ui-button variant="outline" (click)="snackbar.show('Grouped')">Simple</ui-button>
            <ui-button variant="outline" (click)="snackbar.show({ message: 'Deleted “Title”', action: { label: 'Undo', run: undoSnack } })">Deleted, with Undo</ui-button>
            <ui-button variant="outline" (click)="snackbar.show({ title: 'Stopped at a keyframe', message: 'Move or delete that keyframe to trim further.' })">With a title</ui-button>
          </div>
          <div class="row"><ui-snackbar message="Deleted “Title”" actionLabel="Undo" /></div>
        </doc-demo>
      </doc-section>

      <doc-section name="Command palette" selector="ui-command-palette" [api]="paletteApi" [outputs]="paletteOut" [shapes]="COMMAND"
        summary="A search-and-run dialog for commands, like the Search docs button in this site's header. Bind [(open)], pass commands, listen to (run). Typing filters by case-insensitive substring over label, group and keywords. ArrowUp/Down move the highlight (the field keeps focus, with aria-activedescendant), Enter runs it, and so does a click; running closes the palette. Escape or a backdrop click closes it. Focus is trapped while it is open and goes back to where it was on close. It binds no keyboard shortcut of its own: listen for Ctrl/Cmd+K yourself, as in the snippet. While open it sits on its own layer at the end of <body>, so a transformed or clipped ancestor cannot trap it, and page scroll is blocked (CDK block scroll strategy; needs @angular/cdk/overlay-prebuilt.css, like the other overlays).">
        <doc-demo lang="ts" code="import { UiCommandPalette, type UiCommand } from '@zouriel/ui/command-palette';
import FileAddIcon from '@hugeicons/core-free-icons/FileAddIcon';

// template
<ui-command-palette [(open)]=&quot;paletteOpen&quot; [commands]=&quot;commands&quot; (run)=&quot;run($event)&quot; />

// component
paletteOpen = signal(false);
commands: UiCommand[] = [
  { label: 'New file', value: 'new', group: 'File', icon: FileAddIcon, shortcut: 'Ctrl+N' },
  { label: 'Toggle dark mode', value: 'theme', group: 'View', keywords: 'theme night' },
];
@HostListener('document:keydown', ['$event'])
onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) &amp;&amp; e.key.toLowerCase() === 'k') { e.preventDefault(); this.paletteOpen.set(true); }
}">
          <div class="row">
            <ui-button variant="outline" (click)="palette.set(true)">Open command palette</ui-button>
          </div>
        </doc-demo>
      </doc-section>
    </doc-page>

    <ui-command-palette [(open)]="palette" [commands]="commands" (run)="toast.info($event.label, 'Ran command')" />

    <ui-bottom-sheet [(snap)]="sheetSnap" (snapChange)="$event === 0 && sheetModal.set(false)" [snaps]="[0, 0.4, 0.9]" title="Layers" [hasHeader]="true" [backdrop]="sheetModal()">
      <ui-button sheet-actions size="sm" variant="ghost">Add</ui-button>
      <div class="sheet-rows">
        @for (n of sheetRows; track n) { <div class="sheet-row">Layer {{ n }}</div> }
      </div>
      <div sheet-footer class="sheet-foot"><ui-button [block]="true" (click)="sheetSnap.set(0)">Apply the layers</ui-button></div>
    </ui-bottom-sheet>

    @if (backdrop()) {
      <ui-backdrop [blur]="true" (backdropClick)="backdrop.set(false)" />
      <div class="floating" role="dialog" aria-label="Example panel">
        <ui-text variant="body">Click anywhere outside to close.</ui-text>
      </div>
    }
    <ui-modal [(open)]="modal" title="Modal title">
      <ui-text variant="body">Traps focus, locks scroll, closes on Esc / backdrop.</ui-text>
      <div modal-footer><ui-button variant="ghost" size="sm" (click)="modal.set(false)">Cancel</ui-button><ui-button size="sm" (click)="modal.set(false)">Save</ui-button></div>
    </ui-modal>
    <ui-modal [(open)]="formModal" title="Add guest">
      <ui-form-field label="Phone"><ui-phone-input defaultCountry="GB" [(ngModel)]="modalPhone" /></ui-form-field>
      <ui-form-field label="Roles"><ui-multi-select [options]="modalRoles" [(ngModel)]="modalSelectedRoles" /></ui-form-field>
      <div modal-footer><ui-button variant="ghost" size="sm" (click)="formModal.set(false)">Cancel</ui-button><ui-button size="sm" (click)="formModal.set(false)">Save</ui-button></div>
    </ui-modal>
    <ui-modal [(open)]="responsiveModal" title="Feed photos" [sheetBelow]="768">
      <ui-text variant="body">Below 768px this opens as a bottom sheet; wider screens show a centred modal, sharing one template and footer.</ui-text>
      <ui-text modal-footer-start variant="caption" as="span">{{ pickedCount() }} / 6</ui-text>
      <div modal-footer>
        <ui-button variant="ghost" size="sm" [disabled]="pickedCount() === 0" (click)="pickedCount.set(0)">Clear</ui-button>
        <ui-button size="sm" (click)="responsiveModal.set(false)">Save</ui-button>
      </div>
    </ui-modal>
    <ui-drawer [(open)]="drawer" side="end" title="Drawer"><ui-text variant="body">An end-anchored sheet: the right in LTR, the left in RTL.</ui-text></ui-drawer>
    <ui-drawer [(open)]="formDrawer" side="bottom" title="Why cancel?">
      <ui-form-field label="Reason"><ui-input placeholder="The customer asked me to" [(ngModel)]="cancelReason" /></ui-form-field>
      <div drawer-footer><ui-button [block]="true" (click)="formDrawer.set(false)">Cancel the job</ui-button></div>
    </ui-drawer>
    <ui-drawer [(open)]="fitDrawer" side="bottom" title="Edit guest" [handle]="true" fit="content">
      <ui-form-field label="Name"><ui-input value="Aminath Hassan" /></ui-form-field>
      <ui-form-field label="Phone"><ui-input value="+960 777 1234" /></ui-form-field>
      <div drawer-footer class="fit-footer"><ui-button variant="outline" (click)="fitDrawer.set(false)">Cancel</ui-button><ui-button (click)="fitDrawer.set(false)">Save</ui-button></div>
    </ui-drawer>
    <ui-drawer [(open)]="chatsDrawer" side="start" title="Chats">
      <ui-button drawer-header [block]="true" (click)="chatsDrawer.set(false)">New chat</ui-button>
      @for (c of chatRows; track c) { <button type="button" class="chat-row" (click)="chatsDrawer.set(false)">Conversation {{ c }}</button> }
      <div drawer-footer class="chat-foot">
        <ui-button variant="ghost" [block]="true" (click)="chatsDrawer.set(false)">My nurse visits</ui-button>
        <ui-button variant="ghost" [block]="true" (click)="chatsDrawer.set(false)">Profile</ui-button>
      </div>
    </ui-drawer>
    <ui-confirm-dialog [(open)]="confirm" title="Delete item?" message="This cannot be undone." confirmLabel="Delete" [destructive]="true" (confirm)="toast.warning('Deleted')" />
    <ui-confirm-dialog [(open)]="confirmLong" title="Delete this event?" message="On a phone the buttons stack." confirmLabel="Delete this event for good" cancelLabel="Keep this event for now" [destructive]="true" />
  `,
  styles: `
    .sheet-foot { display: flex; }
    .fit-footer { display: flex; justify-content: flex-end; gap: var(--ui-space-2); }
    ui-form-field + ui-form-field { display: block; margin-top: var(--ui-space-3); }
    .chat-row { display: block; width: 100%; box-sizing: border-box; min-height: var(--ui-size-touch); padding: 0 var(--ui-space-2);
      text-align: start; background: none; border: none; border-radius: var(--ui-radius); color: var(--ui-color-text); font: inherit; cursor: pointer; }
    .chat-row:hover { background: var(--ui-color-surface-hover); }
    .chat-row:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .chat-foot { display: flex; flex-direction: column; gap: var(--ui-space-1); }
    .hint-demo { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-2); padding-top: var(--ui-space-12); }
    .row { display: flex; flex-wrap: wrap; gap: var(--ui-space-3); }
    .blob-stage { display: flex; justify-content: center; align-items: flex-start; min-height: 240px; padding: var(--ui-space-6) var(--ui-space-4); margin-bottom: var(--ui-space-4); border-radius: var(--ui-radius); background: var(--ui-color-bg); border: 1px solid var(--ui-color-border); }
    .blob-stage ui-blob-toast { width: 100%; max-width: 340px; }
    .flight { display: flex; flex-direction: column; gap: var(--ui-space-2); }
    .flight-head { display: flex; justify-content: space-between; }
    .flight-head strong { color: var(--ui-color-bg); font-weight: 600; }
    .flight-route { display: flex; align-items: flex-end; gap: var(--ui-space-2); font-weight: 600; color: var(--ui-color-bg); }
    .flight-route svg { flex: 1; min-width: 0; height: 30px; fill: none; stroke: var(--ui-toast-tone); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 1 6; }
    .floating { position: fixed; z-index: calc(var(--ui-z-overlay) + 1); left: 50%; top: 50%; transform: translate(-50%, -50%);
      padding: var(--ui-space-4); border-radius: var(--ui-radius); background: var(--ui-color-surface-raised); border: 1px solid var(--ui-color-border);
      box-shadow: var(--ui-shadow-3); }
    .sheet-state { align-self: center; color: var(--ui-color-text-muted); font: var(--ui-font-size-sm) var(--ui-font-mono); }
    .sheet-rows { display: grid; }
    /* The sheet already pads its body 16px at the sides; rows only add their own vertical room. */
    .sheet-row { padding: var(--ui-space-2) 0; font-size: var(--ui-font-size-sm); border-bottom: 1px solid var(--ui-color-border-subtle); }
    .ctx { display: inline-flex; align-items: center; padding: 0 var(--ui-space-4); height: var(--ui-size-md);
      border: 1px dashed var(--ui-color-border); border-radius: var(--ui-radius); color: var(--ui-color-text-muted);
      font-size: var(--ui-font-size-sm); user-select: none; }
  `,
})
export class OverlaysPage {
  protected readonly toast = inject(UiToastService);
  private readonly actionSheet = inject(UiActionSheet);
  protected readonly fitDrawer = signal(false);
  protected readonly sheetChoice = signal('nothing yet');
  protected async openActions(): Promise<void> {
    const v = await this.actionSheet.open<string>({
      title: 'Aminath Hassan', message: 'Invited 3 Nov', cancelLabel: '',
      actions: [
        { label: 'Remove', value: 'remove', icon: Delete02Icon, danger: true },
        { label: 'Edit', value: 'edit', icon: Edit02Icon },
        { label: 'Resend', value: 'resend', icon: SentIcon },
      ],
    });
    this.sheetChoice.set(v ?? 'closed');
  }
  protected readonly ACTION = "interface UiActionSheetAction<T> {\n  label: string;\n  value: T;\n  icon?: IconSvgObject;  // 20px\n  danger?: boolean;      // red, placed after the others\n  disabled?: boolean;\n}";
  protected readonly actionSheetCode = `const action = await inject(UiActionSheet).open<string>({
  title: guest.name,
  cancelLabel: '', // '' = the built-in Cancel
  actions: [
    { label: 'Edit', value: 'edit', icon: Edit02Icon },
    { label: 'Resend', value: 'resend', icon: SentIcon },
    { label: 'Remove', value: 'remove', icon: Delete02Icon, danger: true },
  ],
}); // undefined when dismissed`;
  protected readonly sheetActionApi: ApiRow[] = [
    { name: 'open(options)', type: 'Promise<T | undefined>', default: '—', desc: 'Opens the sheet; resolves with the chosen value, undefined when dismissed.' },
    { name: 'title / message', type: 'string', default: 'undefined', desc: 'Above the rows; the title also names the sheet.' },
    { name: 'actions', type: 'UiActionSheetAction<T>[]', default: '—', desc: 'Rows. Danger rows are placed after the others, keeping their order.' },
    { name: 'cancelLabel', type: 'string', default: 'undefined', desc: "A Cancel button at the end; '' for the built-in cancel string; omitted for none." },
  ];
  protected readonly fitDrawerCode = `<ui-drawer [(open)]="open" side="bottom" title="Edit guest" [handle]="true" fit="content">
  <ui-form-field label="Name"><ui-input [(ngModel)]="name" /></ui-form-field>
  <div drawer-footer><ui-button variant="outline">Cancel</ui-button><ui-button>Save</ui-button></div>
</ui-drawer>`;
  protected readonly backdrop = signal(false);
  protected readonly backdropApi: ApiRow[] = [
    { name: 'blur', type: 'boolean', default: 'false', desc: 'Blur what is behind it as well as dimming it.' },
  ];
  protected readonly backdropOut: ApiRow[] = [
    { name: 'backdropClick', type: 'void', default: '—', desc: 'The backdrop itself was clicked.' },
  ];
  protected readonly MENU_ITEM = MENU_ITEM;
  protected readonly icons = { chevron: ArrowDown01Icon };
  protected readonly palette = signal(false);
  protected readonly commands: UiCommand[] = [
    { label: 'New file', value: 'new', group: 'File', icon: FileAddIcon, shortcut: 'Ctrl+N' },
    { label: 'Duplicate', value: 'dup', group: 'Edit', icon: Copy01Icon, shortcut: 'Ctrl+D' },
    { label: 'Delete', value: 'del', group: 'Edit', icon: Delete02Icon, keywords: 'remove trash' },
    { label: 'Settings', value: 'settings', group: 'App', icon: Settings01Icon, keywords: 'preferences options' },
    { label: 'Toggle dark mode', value: 'theme', group: 'View', icon: Moon02Icon, keywords: 'theme night' },
  ];
  protected readonly COMMAND = `interface UiCommand {
  label: string;
  value: string;                   // unique; also the list's track key
  group?: string;                  // shown at the end of the row, and searched
  icon?: string | IconSvgObject;   // a HugeIcons icon, or a short string
  shortcut?: string;               // display only; the palette does not bind it
  keywords?: string;               // searched, not shown
}`;
  protected readonly paletteApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the palette is showing; opening clears the query and highlights the first command.' },
    { name: 'commands', type: 'UiCommand[]', default: '[]', desc: 'Everything it can run.' },
    { name: 'placeholder', type: 'string', default: "'Type a command or search…'", desc: 'Search field placeholder.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass panel.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
  ];
  protected readonly paletteOut: ApiRow[] = [
    { name: 'run', type: 'UiCommand', default: '—', desc: 'A command was chosen (Enter or click). The palette closes after emitting.' },
  ];
  protected readonly SNACK = `interface UiSnackbarOptions {
  message: string;
  title?: string;               // bold first line
  action?: UiSnackbarAction;    // usually Undo
  duration?: number;            // ms; 0 = stays; default 4000, or 10000 with an action
}
interface UiSnackbarAction {
  label: string;
  run: () => void;              // the snackbar is dismissed first
}
// What service.current() holds: the options with the duration filled in, plus the id.
interface UiSnack { id: number; message: string; title?: string; action?: UiSnackbarAction; duration: number }`;
  protected readonly TOAST = `type UiToastTone = 'info' | 'success' | 'warning' | 'danger';
type UiToastPosition = 'top-end' | 'top-start' | 'top-center' | 'bottom-end' | 'bottom-start' | 'bottom-center'
  | 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';   // -start / -end follow the text direction (0.46.0)
interface UiToastOptions {
  message: string;
  title?: string;
  tone?: UiToastTone;   // default 'info'
  duration?: number;    // ms; 0 = stays until dismissed; default 4000
  action?: UiToastAction;
}
// What service.toasts() holds: the options with defaults filled in, plus the id.
interface UiToast {
  id: number;
  message: string;
  title?: string;
  tone: UiToastTone;
  duration: number;
  action?: UiToastAction;
}
interface UiToastAction {
  label: string;
  run: () => void;   // the toast is dismissed after it runs
}`;
  protected readonly BLOB = `type UiToastVariant = 'card' | 'blob';
interface UiToastOptions {
  message?: string;              // the card's text; without it (and content, action) the toast stays a pill
  title?: string;                // the pill's text
  tone?: UiToastTone;            // colours the icon, title and action; default 'info'
  duration?: number;             // ms; default 4000, or 0 while loading
  action?: UiToastAction;        // a full-width button at the bottom of the card
  variant?: UiToastVariant;      // default 'card'
  loading?: boolean;             // a spinner for the icon and a muted title
  content?: TemplateRef<unknown>; // your content in the card; implicit context: the toast
}
type UiToastState = string | Partial<UiToastOptions>;   // a title, or any options
interface UiToastPromiseStates<T> {
  loading: UiToastState;
  success: UiToastState | ((value: T) => UiToastState);
  error: UiToastState | ((error: unknown) => UiToastState);
}`;
  private readonly flightTpl = viewChild<TemplateRef<unknown>>('flight');
  private readonly BLOB_STATES: Record<string, Partial<UiToast>> = {
    saved: { tone: 'success', title: 'Changes Saved', message: 'Changes saved successfully to the database. Please refresh the page to see the changes.' },
    error: { tone: 'danger', title: 'Something Went Wrong', message: 'We could not reach the server. Check your connection and try again.' },
    warning: { tone: 'warning', title: 'Storage Almost Full', message: 'You have used 92% of your storage. Remove some files or upgrade your plan.' },
    info: { tone: 'info', title: 'New Update Available', message: 'Version 2.4 is ready, with faster search and a new look.', action: { label: 'Share Now', run: () => {} } },
    pill: { tone: 'success', title: 'Link Copied' },
  };
  private blobToast(patch: Partial<UiToast>): UiToast {
    return { id: 0, message: '', tone: 'info', duration: 0, variant: 'blob', loading: false, ...patch };
  }
  protected readonly blobDemo = signal<UiToast>(this.blobToast(this.BLOB_STATES['saved']));
  private blobTimer: ReturnType<typeof setTimeout> | null = null;
  protected blobState(name: string): void {
    if (this.blobTimer) clearTimeout(this.blobTimer);
    this.blobDemo.set(this.blobToast(this.BLOB_STATES[name]));
  }
  protected blobBooking(): void {
    this.blobState('pill');
    this.blobDemo.set(this.blobToast({ loading: true, title: 'Booking Flight' }));
    this.blobTimer = setTimeout(() => this.blobDemo.set(this.blobToast({ tone: 'success', title: 'Booking Confirmed', content: this.flightTpl(), action: { label: 'View Details', run: () => {} } })), 2200);
  }
  protected blobStackThree(): void {
    this.toast.blob('Changes Saved', { tone: 'success', message: 'Changes saved successfully to the database.', duration: 9000 });
    this.toast.blob('Storage Almost Full', { tone: 'warning', message: 'You have used 92% of your storage.', duration: 9000 });
    this.toast.blob('New Update Available', { message: 'Version 2.4 is ready.', action: { label: 'Share Now', run: () => {} }, duration: 9000 });
  }
  protected blobStackPromise(): void {
    const booking = new Promise<string>((resolve) => setTimeout(() => resolve('CA 204'), 2200));
    void this.toast.promise(booking, {
      loading: 'Booking Flight',
      success: () => ({ title: 'Booking Confirmed', content: this.flightTpl(), action: { label: 'View Details', run: () => {} }, duration: 8000 }),
      error: { title: 'Something Went Wrong', message: 'The booking did not go through.' },
    });
  }
  protected readonly modal = signal(false);
  protected readonly formModal = signal(false);
  protected modalPhone: string | null = null;
  protected modalSelectedRoles: string[] = ['vip'];
  protected readonly modalRoles: UiComboboxOption[] = [
    { label: 'VIP', value: 'vip' },
    { label: 'Family', value: 'family' },
    { label: 'Host', value: 'host' },
  ];
  protected readonly formModalCode = `<ui-modal [(open)]="open" title="Add guest">
  <ui-form-field label="Phone"><ui-phone-input defaultCountry="GB" [(ngModel)]="phone" /></ui-form-field>
  <ui-form-field label="Roles"><ui-multi-select [options]="roles" [(ngModel)]="selectedRoles" /></ui-form-field>
  <div modal-footer><ui-button variant="ghost" size="sm">Cancel</ui-button><ui-button size="sm">Save</ui-button></div>
</ui-modal>`;
  protected readonly responsiveModal = signal(false);
  protected readonly pickedCount = signal(3);
  protected readonly responsiveModalCode = `<ui-modal [(open)]="open" title="Feed photos" [sheetBelow]="768">
  <ui-text variant="body">Pick up to six photos.</ui-text>
  <ui-text modal-footer-start variant="caption" as="span">3 / 6</ui-text>
  <div modal-footer>
    <ui-button variant="ghost" size="sm">Clear</ui-button>
    <ui-button size="sm">Save</ui-button>
  </div>
</ui-modal>`;
  protected readonly drawer = signal(false);
  protected readonly chatsDrawer = signal(false);
  /** The bottom drawer with a field: rests on the on-screen keyboard (0.41.3). */
  protected readonly formDrawer = signal(false);
  protected cancelReason = '';
  protected readonly formDrawerCode = `<ui-drawer [(open)]="open" side="bottom" title="Why cancel?">
  <ui-form-field label="Reason"><ui-input [(ngModel)]="reason" /></ui-form-field>
  <div drawer-footer><ui-button [block]="true">Cancel the job</ui-button></div>
</ui-drawer>`;
  protected readonly chatRows = Array.from({ length: 40 }, (_, i) => i + 1);
  protected readonly chatsDrawerCode = `<ui-drawer [(open)]="open" side="start" title="Chats">
  <ui-button drawer-header [block]="true">New chat</ui-button>
  @for (c of chats; track c.id) { <button class="chat">{{ c.title }}</button> }   <!-- only this scrolls -->
  <div drawer-footer>
    <ui-button variant="ghost" [block]="true">My nurse visits</ui-button>
    <ui-button variant="ghost" [block]="true">Profile</ui-button>
  </div>
</ui-drawer>`;
  protected readonly confirm = signal(false);
  protected readonly confirmLong = signal(false);
  protected readonly menuItems: UiMenuItem[] = [
    { label: 'Edit', value: 'edit' }, { label: 'Duplicate', value: 'dup' }, { label: 'Delete', value: 'del', danger: true },
  ];

  protected readonly micIcon = Mic01Icon;
  protected readonly hintOpen = signal(false);
  protected readonly hintPlacement = signal<UiHintPlacement>('top');
  protected readonly hintPlacements: UiHintPlacement[] = ['top', 'bottom', 'start', 'end'];
  protected readonly hintSticky = signal(false);
  protected readonly hintReason = signal<UiHintCloseReason | '—'>('—');
  protected readonly hintApi: ApiRow[] = [
    { name: 'uiHint', type: 'string (required)', default: '—', desc: 'The hint text (the directive value).' },
    { name: 'uiHintOpen', type: 'boolean (model)', default: 'false', desc: 'Two-way ([(uiHintOpen)]). Set true to show it; it sets itself false when it closes.' },
    { name: 'uiHintPlacement', type: "UiHintPlacement: 'top' | 'bottom' | 'start' | 'end'", default: "'top'", desc: 'Preferred side; start/end follow the text direction. Above/below slide along their side and flip only to the opposite one; start/end may fall back to above or below.' },
    { name: 'uiHintDuration', type: 'number (ms)', default: '6000', desc: 'How long it stays; 0 keeps it until it is tapped or Escape is pressed.' },
    { name: 'uiHintDismissible', type: 'boolean', default: 'false', desc: 'Show a small × (aria-label “Dismiss”); it closes with reason tap.' },
    { name: '(uiHintClosed)', type: "UiHintCloseReason: 'timeout' | 'tap' | 'escape'", default: '—', desc: 'It closed by itself or by the person (a tap on it, its × or its anchor). Not emitted when the app sets uiHintOpen false.' },
  ];
  protected readonly tooltipApi: ApiRow[] = [
    { name: 'uiTooltip', type: 'string (required)', default: '—', desc: 'Tooltip text (the directive value). Read when it opens.' },
    { name: 'uiTooltipPosition', type: "UiTooltipPosition: 'top' | 'bottom' | 'left' | 'right'", default: "'top'", desc: 'Preferred side. The opposite side is used when this one has no room. Left out inside a vertical ui-floating-toolbar, it opens beside the bar (0.132.0; UI_TOOLTIP_POSITION does the same for your own column of buttons).' },
  ];
  protected readonly popoverApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the panel is showing.' },
    { name: 'placement', type: "UiPopoverPlacement: 'bottom' | 'top' | 'bottom-start' | 'bottom-end'", default: "'bottom-start'", desc: 'Preferred position. Falls back to top (centred) when it does not fit.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass panel.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: 'label', type: 'string', default: "''", desc: "Accessible name for the panel (aria-label). Empty: the panel is labelled by the trigger's text." },
    { name: '[popover-trigger]', type: 'slot', default: '—', desc: 'The element that toggles the panel on click.' },
    { name: '(default)', type: 'slot', default: '—', desc: 'Panel content.' },
  ];
  protected readonly menuApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the menu is showing.' },
    { name: 'items', type: 'UiMenuItem[]', default: '[]', desc: 'Menu items. Disabled ones are skipped by the arrow keys.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass panel.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: 'block', type: 'boolean', default: 'false', desc: 'The menu and its trigger take the full width, e.g. ui-sidebar-account in a sidebar footer (0.86.0).' },
    { name: '[menu-trigger]', type: 'slot', default: '—', desc: 'The element that toggles the menu on click; focus returns to it on close. Its first button (or link, or focusable element) gets aria-haspopup and aria-expanded, so a component that draws its own button works too.' },
  ];
  protected readonly menuOut: ApiRow[] = [
    { name: 'select', type: 'UiMenuItem', default: '—', desc: 'Chosen item.' },
  ];
  protected readonly ctxApi: ApiRow[] = [
    { name: 'uiContextMenu', type: 'UiMenuItem[]', default: '[]', desc: 'Items (the directive value). Read when the menu opens.' },
    { name: 'openOnClick', type: 'boolean', default: 'false', desc: 'Also open from an ordinary click/tap and Enter/Space.' },
  ];
  protected readonly ctxOut: ApiRow[] = [{ name: 'contextSelect', type: 'UiMenuItem', default: '—', desc: 'Chosen item.' }];
  protected readonly modalApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the dialog is showing.' },
    { name: 'title', type: 'string', default: 'undefined', desc: 'Header title, also the dialog\'s accessible name. Without it there is no header or close button, so give the dialog a way out in its content.' },
    { name: 'size', type: "'sm' | 'md' | 'lg' | 'full'", default: "'md'", desc: 'Max width: 360, 480 or 720px. full fills the screen with no padding.' },
    { name: 'sheetBelow', type: 'number | null', default: 'null', desc: 'Below this viewport width (px), renders as a ui-bottom-sheet with the same body and footer slots.' },
    { name: 'sheetSnaps', type: 'readonly number[]', default: '[0, 0.88]', desc: 'Resting snaps used when sheetBelow switches the modal to a bottom sheet.' },
    { name: 'resetScroll', type: 'boolean', default: 'true', desc: 'Scrolls the body back to the top (no animation) when the title changes or the projected content is swapped for other content, so a reused modal never shows the new content part-way down. Off keeps the scroll position.' },
    { name: 'closeOnBackdrop', type: 'boolean', default: 'true', desc: 'Click backdrop to close.' },
    { name: 'closeOnEscape', type: 'boolean', default: 'true', desc: 'Esc to close.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass panel.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: '(default)', type: 'slot', default: '—', desc: 'Body; scrolls when it is taller than the dialog.' },
    { name: '[modal-footer-start]', type: 'slot', default: '—', desc: 'Optional start-aligned footer metadata (e.g. a counter), routed to the sheet footer when sheetBelow is active.' },
    { name: '[modal-footer]', type: 'slot', default: '—', desc: 'Footer actions, right-aligned. A wrapping div lays its children out in a row with a gap.' },
  ];
  protected readonly drawerApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the drawer is showing.' },
    { name: 'side', type: "UiDrawerSide: 'start' | 'end' | 'left' | 'right' | 'top' | 'bottom'", default: "'right'", desc: 'Edge it slides in from. start / end follow the text direction (0.46.0): start is the right in RTL.' },
    { name: 'size', type: "'default' | 'full'", default: "'default'", desc: 'full (0.129.0): a side drawer covers the whole screen, edge to edge, with a round close button (a phone site menu). Ignored for bottom.' },
    { name: 'title', type: 'string', default: 'undefined', desc: 'Header title, also the accessible name. Without it there is no header or close button.' },
    { name: 'closeOnBackdrop', type: 'boolean', default: 'true', desc: 'Click backdrop to close.' },
    { name: 'closeOnEscape', type: 'boolean', default: 'true', desc: 'Esc to close.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass surface.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: 'modal', type: 'boolean', default: 'true', desc: 'False: no backdrop, scroll lock or focus trap, so the page stays usable (a hover peek).' },
    { name: 'handle', type: 'boolean', default: 'false', desc: 'Bottom drawers: a drag-handle pill (36x4, 8px from the top), hidden from screen readers; on touch a swipe down closes the drawer. (0.61.0)' },
    { name: 'fit', type: "'fixed' | 'content'", default: "'fixed'", desc: 'Top and bottom drawers: content makes it as tall as its title bar, header, body and footer, up to 90% of the room above the keyboard; the body scrolls past that. (0.61.0)' },
    { name: 'ariaLabel', type: 'string', default: 'undefined', desc: 'Accessible name when there is no title. (0.61.0)' },
    { name: '(default)', type: 'slot', default: '—', desc: 'Body; the only part that scrolls, when it is taller than the drawer.' },
    { name: '[drawer-header]', type: 'slot', default: '—', desc: 'Fixed above the body, under the title bar (a New chat button). Hairline under it while the body is scrolled down. (0.41)' },
    { name: '[drawer-footer]', type: 'slot', default: '—', desc: 'Fixed at the bottom, clear of the home indicator (account, settings). Hairline over it while more of the body is below. (0.41)' },
  ];
  protected readonly drawerOut: ApiRow[] = [
    { name: 'openChange', type: 'boolean', default: '—', desc: 'From `[(open)]`.' },
    { name: 'panelEnter', type: 'void', default: '—', desc: 'The pointer entered the panel.' },
    { name: 'panelLeave', type: 'void', default: '—', desc: 'The pointer left the panel (for drawers that close when it leaves).' },
  ];
  protected readonly confirmApi: ApiRow[] = [
    { name: 'open', type: 'boolean', default: 'false', desc: 'Two-way (`[(open)]`). Whether the prompt is showing; both buttons set it to false.' },
    { name: 'title', type: 'string', default: "'Are you sure?'", desc: 'Prompt title.' },
    { name: 'message', type: 'string', default: "''", desc: 'Body text.' },
    { name: 'confirmLabel', type: 'string', default: "'Confirm'", desc: 'Confirm button text.' },
    { name: 'cancelLabel', type: 'string', default: "'Cancel'", desc: 'Cancel button text.' },
    { name: 'destructive', type: 'boolean', default: 'false', desc: 'Red confirm button, with Cancel moved to the far left.' },
  ];
  protected readonly confirmOut: ApiRow[] = [
    { name: 'confirm', type: 'void', default: '—', desc: 'Confirm pressed.' },
    { name: 'cancel', type: 'void', default: '—', desc: 'Cancel pressed. Not emitted for Escape, the backdrop or the close button.' },
  ];
  protected readonly sheetSnap = signal(0);
  protected readonly sheetModal = signal(false);
  protected readonly sheetRows = Array.from({ length: 30 }, (_, i) => i + 1);
  protected readonly sheetApi: ApiRow[] = [
    { name: 'snaps', type: 'readonly number[]', default: '[0, 0.5, 1]', desc: 'Resting heights as fractions of the room it has, ascending. A first snap of 0 is closed.' },
    { name: 'snap', type: 'number', default: '0', desc: 'Two-way (`[(snap)]`). Index into snaps it rests at.' },
    { name: 'title', type: 'string', default: "''", desc: 'Header title and aria-label. A title, or hasHeader, shows the header row.' },
    { name: 'offset', type: 'number', default: '0', desc: 'Px kept free below it, for a toolbar it sits on.' },
    { name: 'topInset', type: 'number', default: '0', desc: 'Px kept free above its tallest snap.' },
    { name: 'backdrop', type: 'boolean', default: 'false', desc: 'Makes it modal while open: dims the page, closes on a backdrop tap, sets aria-modal, moves focus in and traps Tab.' },
    { name: 'closable', type: 'boolean', default: 'true', desc: 'Close button in the header.' },
    { name: 'hasHeader', type: 'boolean', default: 'false', desc: 'Show the header row without a title, for the close button and [sheet-actions].' },
    { name: 'expandOnFocus', type: 'boolean', default: 'true', desc: 'Rise to the tallest snap when a field inside gains focus on a touch screen.' },
    { name: 'resetScroll', type: 'boolean', default: 'true', desc: 'Scrolls the body back to the top (no animation) when the sheet opens, when the title changes and when the projected content is swapped for other content. Off keeps the scroll position.' },
    { name: 'bodyExpands', type: 'boolean', default: 'false', desc: 'Pushing the body up makes the sheet taller (while there is a taller snap) before the content scrolls. Off since 0.69: the body scrolls, and the handle and header resize the sheet. Pulling the body down from the top of its content still lowers it.' },
    { name: 'glass', type: 'boolean', default: 'false', desc: 'See-through surface for a sheet over a map (0.41.2); solid without backdrop-filter or under reduced transparency / more contrast. Not set by UiConfig.glass. See Map › Map page.' },
    { name: 'glassStrength', type: "'clear' | 'frosted'", default: "'clear'", desc: 'How see-through glass is (0.41.3): clear lets a map in the theme\'s brightness plainly show through, text AA over such a map; frosted is near-opaque, AA over any backdrop.' },
    { name: '[sheet-actions]', type: 'slot', default: '—', desc: 'Header controls.' },
    { name: '[sheet-footer-start]', type: 'slot', default: '—', desc: 'Optional start-aligned content inside the sticky footer bar (e.g. a selection counter).' },
    { name: '[sheet-footer]', type: 'slot', default: '—', desc: 'A footer pinned to the bottom of the visible sheet at every open snap (0.44.0): a primary action bar. Counts in coverChange; a snap too short for it is raised to fit. On a glass sheet it is always frosted, whatever glassStrength, so the body scrolling under it never shows through (0.44.2).' },
    { name: 'data-sheet-nodrag', type: 'attribute', default: '—', desc: 'On content that keeps its own drags.' },
    { name: 'close()', type: 'method', default: '—', desc: 'Close it (snap 0). If focus is inside, it goes back to where it came from first.' },
    { name: 'cdkFocusInitial', type: 'attribute', default: '—', desc: 'With backdrop: the element that gets focus on open (default: the first focusable one, the handle).' },
    { name: '(default)', type: 'slot', default: '—', desc: 'Body; scrolls inside the sheet.' },
    { name: '--ui-sheet-z', type: 'CSS variable', default: 'var(--ui-z-overlay)', desc: 'Stacking level, e.g. to sit under a toolbar but below dialogs.' },
  ];
  protected readonly sheetOut: ApiRow[] = [
    { name: 'heightChange', type: 'number', default: '—', desc: 'Px height once it settles.' },
    { name: 'coverChange', type: 'number', default: '—', desc: 'Px of the screen it takes from the bottom once settled, including what it rests on (offset or keyboard).' },
  ];
  protected readonly toastApi: ApiRow[] = [
    { name: 'host: position', type: 'UiToastPosition', default: "'bottom-end'", desc: 'Where ui-toast-host stacks toasts: a corner, or centred on the top or bottom edge. Toasts slide in from that side. -start / -end follow the text direction (0.46.0; the default was bottom-right, the same in LTR).' },
    { name: '--ui-toast-font', type: 'CSS custom property', default: 'var(--ui-font-default)', desc: "Set on ui-toast-host to draw the toasts' title, message and action in an app font, e.g. style=\"--ui-toast-font: Faruma, 'Noto Sans Thaana'\" so a Dhivehi name never shows as boxes (0.44.2)." },
    { name: 'service.show(opts)', type: '(UiToastOptions) => number', default: '—', desc: 'Enqueue; returns id.' },
    { name: 'service.info / success / warning / danger', type: '(message: string, title?: string) => number', default: '—', desc: 'Shorthands for show() with a tone.' },
    { name: 'service.dismiss(id)', type: '(number) => void', default: '—', desc: 'Remove a toast.' },
    { name: 'service.act(id)', type: '(number) => void', default: '—', desc: "Dismiss the toast and run its action. The action button calls this." },
    { name: 'service.pause(id) / resume(id)', type: '(number) => void', default: '—', desc: 'Hold or restart the countdown. The host calls these on hover and focus.' },
    { name: 'service.toasts', type: 'Signal<UiToast[]>', default: '[]', desc: 'The live queue.' },
    { name: 'opts.action', type: 'UiToastAction', default: '—', desc: 'One button in the toast, e.g. Undo. Running it dismisses the toast.' },
    { name: 'opts.loading', type: 'boolean', default: 'false', desc: "A spinner in place of the tone's icon; the toast then stays until updated or dismissed unless you give a duration (0.88.0)." },
    { name: 'service.update(id, changes)', type: '(number, Partial<UiToastOptions>) => void', default: '—', desc: 'Change a showing toast in place and restart its countdown (0.88.0). See Blob toast.' },
  ];
  protected readonly blobApi: ApiRow[] = [
    { name: 'service.blob(title, opts?)', type: '(string, Omit<UiToastOptions, "title" | "variant">) => number', default: '—', desc: "Show a blob toast; the same as show({ ...opts, title, variant: 'blob' }). Returns its id." },
    { name: 'service.update(id, changes)', type: '(number, Partial<UiToastOptions>) => void', default: '—', desc: 'Change a showing toast: tone, title, message, action, content or loading. A blob toast closes to its pill, changes there and opens again. The countdown restarts with changes.duration, else 4000 ms when the toast stops loading, else what it had. Pass undefined to clear the title, action or content.' },
    { name: 'service.promise(promise, states)', type: '<T>(Promise<T>, UiToastPromiseStates<T>) => Promise<T>', default: '—', desc: 'A loading pill that becomes the success toast (tone success) when the promise resolves, or the error toast (tone danger) when it rejects. Each state is a title or options; success and error can be functions of the result. Returns the same promise.' },
    { name: 'opts.content', type: 'TemplateRef<unknown>', default: '—', desc: "Your own content in the card, between the message and the action. It inherits the muted text colour; --ui-toast-tone holds the tone's colour for accents." },
    { name: 'opts.action', type: 'UiToastAction', default: '—', desc: "A full-width pill button at the bottom of the card, in a tint of the tone. Running it dismisses the toast." },
    { name: '--ui-toast-tone', type: 'CSS custom property (read)', default: '—', desc: "Set by the toast: the tone's colour adjusted to read on the dark surface. Use it in custom content." },
    { name: 'host: blobExpand', type: "'auto' | 'always' | 'hover'", default: "'auto'", desc: "When blob toasts open their card. auto: a lone blob toast opens by itself; with more than one showing they stay pills and open under the pointer, focus, or a click or tap of the pill. always: each opens by itself. hover: none opens by itself." },
    { name: 'ui-blob-toast', type: 'component: toast, side, expanded', default: "side 'center', expanded true", desc: "The view the host renders, for placing one yourself (as the preview here does): [toast] takes a UiToast, side 'left' | 'center' | 'right' puts the pill on that side of the card, and [expanded]=\"false\" keeps the card closed until hover, focus or a click on the pill; (act) and (dismiss) fire from the action and the pill." },
  ];
  protected readonly undoToast = () => this.toast.success('Restored');
  protected readonly snackbar = inject(UiSnackbarService);
  protected readonly undoSnack = () => this.snackbar.show('Restored “Title”');
  protected readonly snackApi: ApiRow[] = [
    { name: 'host: offset', type: 'number', default: '0', desc: 'Extra px below the snackbar, e.g. the height of a bottom navigation bar or editor dock. The safe-area inset is added for you.' },
    { name: 'service.show(opts | message)', type: '(UiSnackbarOptions | string) => number', default: '—', desc: 'Show a notice, replacing any current one; returns its id.' },
    { name: 'service.dismiss(id?)', type: '(number?) => void', default: '—', desc: 'Hide it; with an id, only if that notice is still the one showing.' },
    { name: 'service.act()', type: '() => void', default: '—', desc: 'Dismiss and run the action. The action button calls this.' },
    { name: 'service.pause() / resume()', type: '() => void', default: '—', desc: 'Hold or restart the countdown with the time left. The host calls these on hover and focus.' },
    { name: 'service.current', type: 'Signal<UiSnack | null>', default: 'null', desc: 'The notice showing now.' },
    { name: 'ui-snackbar: message / title / actionLabel', type: 'string', default: '—', desc: 'The bare bar. actionLabel shows the action button, which emits (action).' },
  ];
}
