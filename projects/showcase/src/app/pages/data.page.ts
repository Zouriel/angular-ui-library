import { Component, computed, signal } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import PencilEdit02Icon from '@hugeicons/core-free-icons/PencilEdit02Icon';
import Rocket01Icon from '@hugeicons/core-free-icons/Rocket01Icon';
import Settings01Icon from '@hugeicons/core-free-icons/Settings01Icon';
import Home01Icon from '@hugeicons/core-free-icons/Home01Icon';
import Store01Icon from '@hugeicons/core-free-icons/Store01Icon';
import Notification01Icon from '@hugeicons/core-free-icons/Notification01Icon';
import Folder01Icon from '@hugeicons/core-free-icons/Folder01Icon';
import File01Icon from '@hugeicons/core-free-icons/File01Icon';
import FileScriptIcon from '@hugeicons/core-free-icons/FileScriptIcon';
import Package01Icon from '@hugeicons/core-free-icons/Package01Icon';
import Flag01Icon from '@hugeicons/core-free-icons/Flag01Icon';
import CheckmarkCircle02Icon from '@hugeicons/core-free-icons/CheckmarkCircle02Icon';
import Money03Icon from '@hugeicons/core-free-icons/Money03Icon';
import UserGroupIcon from '@hugeicons/core-free-icons/UserGroupIcon';
import StethoscopeIcon from '@hugeicons/core-free-icons/StethoscopeIcon';
import AmbulanceIcon from '@hugeicons/core-free-icons/AmbulanceIcon';
import Medicine01Icon from '@hugeicons/core-free-icons/Medicine01Icon';
import Calendar03Icon from '@hugeicons/core-free-icons/Calendar03Icon';
import ViewIcon from '@hugeicons/core-free-icons/ViewIcon';
import ViewOffSlashIcon from '@hugeicons/core-free-icons/ViewOffSlashIcon';
import SquareLock02Icon from '@hugeicons/core-free-icons/SquareLock02Icon';
import SquareUnlock02Icon from '@hugeicons/core-free-icons/SquareUnlock02Icon';
import TextIcon from '@hugeicons/core-free-icons/TextIcon';
import Image01Icon from '@hugeicons/core-free-icons/Image01Icon';
import Layers01Icon from '@hugeicons/core-free-icons/Layers01Icon';
import SquareIcon from '@hugeicons/core-free-icons/SquareIcon';
import PlayIcon from '@hugeicons/core-free-icons/PlayIcon';
import { UiText, UiLtr } from '@zouriel/ui/text';
import { UiCell, UiTable, type UiColumn, type UiRowAction } from '@zouriel/ui/table';
import { UiContactChannels, UiMessengerButton, type UiEmailStatus, type UiMessengerApp, type UiMessengerChannel, type UiSendStatus } from '@zouriel/ui/messenger';
import { UiList, UiListItem, UiLinkRow, UiLinkRows, UiMetaLine, UiDeadlineList, UiDeadlineRow, type UiLinkRowMeta } from '@zouriel/ui/list';
import { UiTopicFilter, type UiTopicFilterItem } from '@zouriel/ui/filter';
import { UiThemeProvider } from '@zouriel/ui/theme';
import { UiFacts, UiDateTile, UiContactList, type UiFact, type UiContactItem } from '@zouriel/ui/data';
import { UiDatePipe } from '@zouriel/ui/datepicker';
import Clock02Icon from '@hugeicons/core-free-icons/Clock02Icon';
import UserCheck01Icon from '@hugeicons/core-free-icons/UserCheck01Icon';
import Location01Icon from '@hugeicons/core-free-icons/Location01Icon';
import { UiAccordion, UiAccordionItem, UiAccordionLinks, type UiAccordionLink } from '@zouriel/ui/accordion';
import { UiBadge, UiChip, UiAvatar, UiAvatarGroup, UiStoreBadge, type UiAvatarCrop } from '@zouriel/ui/badge';
import { UiCard, UiCardActions, UiStatCard, UiFeatureCard, UiIconTile, UiTaskCard, UiTaskGrid, UiFigure, UiFigureRow, UiFigureBand, UiPhotoCard, UiPhotoGrid, UiHelpBand, UiLeaderBlock, UiProjectCard, UiGoalList, UiGoal, UiNewsCard, UiGlassBackdrop, UiPersonCard, UiStepCards, UiStepCard, type UiFeatureLayout, type UiFeatureSize } from '@zouriel/ui/card';
import { UiInput } from '@zouriel/ui/form';
import { UiButton, UiIconButton, UiSegmented } from '@zouriel/ui/button';
import {
  UiDescriptionList, UiTimeline, UiCodeBlock, UiTree, UiTreeNodeEnd, UiTreeTable,
  type UiTreeNode, type UiTreeMove, type UiTreeRename, type UiTreeTableRow, type UiTreeTableColumn, type UiTimelineItem, type UiDescriptionItem,
} from '@zouriel/ui/data';
import { UiChatBubble } from '@zouriel/ui/chat-bubble';
import { UiChatActions, UiChatComposer, UiChatPanel, UiChatSource, UiChatTyping, UiChatWidget, type UiChatAction, type UiChatLauncher } from '@zouriel/ui/chat-widget';
import FavouriteIcon from '@hugeicons/core-free-icons/FavouriteIcon';
import { UiCoverCard, UiCoverGrid } from '@zouriel/ui/card';
import { UiCommentThread, type UiComment } from '@zouriel/ui/data';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';

interface Row extends Record<string, unknown> { name: string; role: string; score: number | null; email: string | null; }
const STATUS = "'neutral' | 'primary' | 'success' | 'warning' | 'danger'";

@Component({
  selector: 'page-data',
  imports: [UiCoverCard, UiCoverGrid, UiCommentThread, HugeiconsIconComponent, UiButton, UiIconTile, UiTaskCard, UiTaskGrid, UiFigure, UiFigureRow, UiFigureBand, UiPhotoCard, UiPhotoGrid, UiHelpBand, UiLeaderBlock, UiProjectCard, UiGoalList, UiGoal, UiNewsCard,
    UiText, UiLtr, UiDatePipe, UiTable, UiCell, UiContactChannels, UiMessengerButton, UiList, UiListItem, UiLinkRow, UiLinkRows, UiMetaLine, UiDeadlineList, UiDeadlineRow, UiTopicFilter, UiFacts, UiThemeProvider, UiDateTile, UiContactList, UiPersonCard, UiStepCards, UiStepCard, UiAccordion, UiAccordionItem, UiAccordionLinks, UiBadge, UiChip, UiAvatar, UiAvatarGroup, UiStoreBadge,
    UiCard, UiCardActions, UiStatCard, UiFeatureCard, UiGlassBackdrop, UiInput, UiSegmented, UiDescriptionList, UiTimeline, UiCodeBlock, UiTree, UiTreeNodeEnd, UiTreeTable, UiIconButton, UiChatBubble, UiChatPanel, UiChatWidget, UiChatComposer, UiChatTyping, UiChatActions, UiChatSource, DocPage, DocSection, DocDemo,
  ],
  template: `
    <doc-page eyebrow="Components" title="Data display"
      lead="Present data: table, list, tree, tree-table, accordion, cards, badges, chips, avatars, stats, description-list, timeline, code-block.">

      <doc-section name="Table" selector="ui-table" [api]="tableApi" [outputs]="tableOut"
        summary="Generic over the row type. Sortable headers are buttons; each click goes ascending, descending, then back to the original order, and the header carries aria-sort. Sorting reads the raw value (not the formatted text): numbers compare as numbers, text compares case-insensitively with numbers inside it in numeric order, and empty values go last. selectable adds a checkbox per row and a select-all box; selectionChange emits the selected rows by reference, and a row that leaves data stops counting as selected. actions adds a trailing column of real buttons, each of which can be disabled for one row. With no rows, emptyText spans the whole table. On a narrow screen the table scrolls sideways inside its border.">
        <doc-demo lang="ts + html" code="<ui-table [columns]=&quot;cols&quot; [data]=&quot;rows&quot; [selectable]=&quot;true&quot; [actions]=&quot;actions&quot;
  (selectionChange)=&quot;onSelect($event)&quot; />

cols: UiColumn<Row>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'score', header: 'Score', sortable: true, align: 'right', format: (v) => v == null ? '—' : String(v) },
];
actions: UiRowAction<Row>[] = [
  { label: 'Email', run: (row) => this.email(row), disabled: (row) => !row.email, ariaLabel: (row) => 'Email ' + row.name },
];">
          <ui-table [columns]="cols" [data]="rows" [selectable]="true" [actions]="actions" (selectionChange)="sel.set($event.length)" />
          <p class="hint">Rows that open something (0.87.0): click a row, or Tab to its first cell and press Enter.</p>
          <ui-table [columns]="cols" [data]="rows" [activatable]="true" [rowLabel]="openLabel" (rowActivate)="openedRow.set($any($event).name)" />
          <p class="hint">Opened: {{ openedRow() ?? 'nothing yet' }}</p>
          <ui-text variant="caption">{{ sel() }} selected · {{ lastAction() }}</ui-text>
        </doc-demo>
        <doc-demo code="<ui-table [columns]=&quot;cols&quot; [data]=&quot;[]&quot; emptyText=&quot;No people match this filter&quot; />">
          <ui-table [columns]="cols" [data]="[]" emptyText="No people match this filter" />
        </doc-demo>
        <doc-demo lang="ts + html" code="import { UiCell, UiTable } from '@zouriel/ui/table';

<!-- A custom cell: an ng-template naming the column key, inside the table. It wins over format;
     sorting still reads the raw value. Context: the row (let-row) and the value (let-value=&quot;value&quot;). -->
<ui-table [columns]=&quot;guestCols&quot; [data]=&quot;guests&quot;>
  <ng-template uiCell=&quot;rsvp&quot; let-value=&quot;value&quot;>
    <ui-badge [tone]=&quot;value === 'yes' ? 'success' : 'neutral'&quot;>{{ '{{' }} value {{ '}}' }}</ui-badge>
  </ng-template>
  <ng-template uiCell=&quot;whatsapp&quot; let-row>
    <ui-messenger-button app=&quot;whatsapp&quot; [compact]=&quot;true&quot; [ariaLabel]=&quot;'Send to ' + row.name + ' on WhatsApp'&quot; (pressed)=&quot;send(row)&quot; />
  </ng-template>
</ui-table>">
          <ui-table [columns]="guestCols" [data]="guests()">
            <ng-template uiCell="rsvp" let-value="value">
              <ui-badge [tone]="value === 'yes' ? 'success' : 'neutral'">{{ value }}</ui-badge>
            </ng-template>
            <ng-template uiCell="whatsapp" let-row>
              <ui-messenger-button app="whatsapp" [compact]="true" [ticked]="!!row.sent" [tickLabel]="row.sent"
                [ariaLabel]="'Send to ' + row.name + ' on WhatsApp'" (pressed)="sendGuest(row)" />
            </ng-template>
          </ui-table>
        </doc-demo>
        <doc-demo lang="ts + html" code="// Many columns in a box too narrow for them all: long headings wrap, the status stays on one
// line (nowrap), and names keep at least 9rem (minWidth). On a phone the table scrolls instead.
crowdedCols: UiColumn<Row>[] = [
  { key: 'name', header: 'Guest', minWidth: '9rem' },
  { key: 'status', header: 'Status', nowrap: true },
  { key: 'rsvp', header: 'RSVP', nowrap: true },
  { key: 'count', header: 'How many guests? (including you)' },
  { key: 'meal', header: 'Meal preference' },
  { key: 'arrival', header: 'Arrival time' },
  { key: 'note', header: 'A note for the host' },
];

<ui-table [columns]=&quot;crowdedCols&quot; [data]=&quot;crowded&quot; [selectable]=&quot;true&quot; />">
          <ui-table [columns]="crowdedCols" [data]="crowded" [selectable]="true" />
        </doc-demo>
      </doc-section>

      <doc-section name="Contact channels" anchor="contact-channels" selector="ui-contact-channels" [api]="contactApi" [outputs]="contactOut"
        shapes="// from @zouriel/ui/messenger
type UiSendStatus = 'none' | 'skipped' | 'sent' | 'delivered' | 'failed' | 'bounced';
type UiEmailStatus = UiSendStatus; // its older name
interface UiMessengerChannel { app: UiMessengerApp; ticked?: boolean; tickLabel?: string; ariaLabel?: string; hidden?: boolean }"
        summary="One person's ways to be reached, in columns that line up: an Email row (label, address, status), a Number row, and under the number a row of ui-messenger-buttons. Every row shares three columns: labels (at least 64px), values (the rest; long values end in an ellipsis with the full text as the title) and status (at least 44px, content at the end), so ticks line up from card to card. The email's status: a success tick when sent or delivered (emailTickLabel is its tooltip and name), Retry with the error under the row when it failed or bounced, Send when not sent, a spinner while emailBusy. The messenger buttons start at the value column's edge: small 28px squares like the library's small icon buttons (44px to tap), the official logos alone, 8px apart and never stretched, each ticked on its own with the time in its tooltip (long-press on touch) and its name. The component reports presses; the app sends and sets the ticks. Rows without a value are left out. layout='compact' (for a phone card) drops the label column: one line per contact with a small mail or phone icon, the value, and its state immediately after it (tick, Send/Retry), the messenger buttons at the end of the number line, wrapping under the number only when the width really doesn't fit (measured); 8px gaps, 28px lines, no padding of its own. sms (0.114.0, with a phone) adds an SMS row for a text the server sends: label 'SMS', value 'Text message' (smsLabel, smsValue), under the messenger buttons on the same three columns so its status lines up with the email's, and it works exactly like the email's status (smsStatus, smsTickLabel, smsError under the row, smsBusy; smsSend, smsRetry). In compact it is one more line after the number's, with a message icon. smsDisabled (0.115.0) keeps the SMS row on screen but unusable, e.g. for a number the app can't text: no Send, Retry, tick or spinner whatever smsStatus is, the value in the muted text colour, and smsSend/smsRetry never emit; smsDisabledReason is a muted line under the row in the error's place and the row's description (the row is aria-disabled). The row keeps its columns, so nothing shifts. The Flutter twin is UiContactChannels.">
        <doc-demo lang="ts + html" code="import { UiContactChannels } from '@zouriel/ui/messenger';

<ui-contact-channels [email]=&quot;guest.email&quot; emailStatus=&quot;sent&quot; emailTickLabel=&quot;Emailed 4 Nov, 7:02 pm&quot;
  [phone]=&quot;guest.phoneDisplay&quot; [messengers]=&quot;channels()&quot;
  (emailRetry)=&quot;resend()&quot; (messengerPress)=&quot;open($event)&quot;
  [sms]=&quot;true&quot; [smsStatus]=&quot;guest.smsStatus&quot; [smsTickLabel]=&quot;guest.textedAt&quot; [smsError]=&quot;guest.smsError&quot;
  (smsSend)=&quot;text()&quot; (smsRetry)=&quot;text()&quot; />

channels = computed<UiMessengerChannel[]>(() => [
  { app: 'whatsapp', ticked: !!this.opened().whatsapp, tickLabel: this.opened().whatsapp, ariaLabel: 'Send to Aisha on WhatsApp' },
  { app: 'viber', ariaLabel: 'Send to Aisha on Viber' },
  { app: 'telegram', ariaLabel: 'Send to Aisha on Telegram' },
]);">
          <div class="cc-demos">
            <ui-card>
              <ui-text variant="label">Aisha Ibrahim</ui-text>
              <ui-contact-channels email="aisha.ibrahim.longaddress@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                phone="+960 777 1234" [messengers]="guestChannels()" (messengerPress)="openChannel($event)" />
            </ui-card>
            <ui-card>
              <ui-text variant="label">Hassan Ali</ui-text>
              <ui-contact-channels email="hassan@example" [emailStatus]="hassanStatus()" [emailBusy]="hassanBusy()"
                emailError="The address doesn't exist (bounced)." emailTickLabel="Emailed just now"
                phone="+44 7700 900123" [messengers]="hassanChannels" (emailRetry)="retryHassan()" (messengerPress)="openChannel($event)" />
            </ui-card>
            <ui-text variant="label">layout="compact": a guest card on a phone</ui-text>
            <div class="cc-phone">
              <ui-card class="cc-compact" padding="sm" data-demo="compact-sent">
                <ui-text variant="label">Chloe Both</ui-text>
                <ui-contact-channels layout="compact" email="chloe@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                  phone="+1 202 555 0123" [messengers]="guestChannels()" (messengerPress)="openChannel($event)" />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="compact-failed">
                <ui-text variant="label">Hassan Ali</ui-text>
                <ui-contact-channels layout="compact" email="hassan@example" emailStatus="bounced" emailError="The address doesn't exist (bounced)."
                  phone="+44 7700 900123" [messengers]="hassanChannels" />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="compact-send">
                <ui-text variant="label">Aisha Ibrahim (not sent yet)</ui-text>
                <ui-contact-channels layout="compact" email="aisha.ibrahim.longaddress@example.com" emailStatus="none" phone="+960 777 1234" [messengers]="guestChannels()" />
              </ui-card>
              <div class="cc-tiny">
                <ui-card class="cc-compact" padding="sm" data-demo="compact-wrap">
                  <ui-text variant="label">At 220px: the buttons wrap under the number</ui-text>
                  <ui-contact-channels layout="compact" phone="+960 777 1234" [messengers]="guestChannels()" />
                </ui-card>
              </div>
            </div>
            <ui-text variant="label">sms: an SMS row under the buttons, its status lined up with the email's</ui-text>
            <ui-card data-demo="sms-delivered">
              <ui-text variant="label">Aisha Ibrahim (SMS delivered)</ui-text>
              <ui-contact-channels email="aisha@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                phone="+960 777 1234" [messengers]="guestChannels()" (messengerPress)="openChannel($event)"
                [sms]="true" smsStatus="delivered" smsTickLabel="Texted 4 Nov, 7:03 pm" />
            </ui-card>
            <ui-card data-demo="sms-failed">
              <ui-text variant="label">Hassan Ali (SMS failed: Retry sends it)</ui-text>
              <ui-contact-channels email="hassan@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                phone="+44 7700 900123" [messengers]="hassanChannels"
                [sms]="true" [smsStatus]="hassanSms()" [smsBusy]="hassanSmsBusy()" smsError="The number couldn't be reached." smsTickLabel="Texted just now"
                (smsRetry)="retryHassanSms()" />
            </ui-card>
            <ui-card data-demo="sms-send">
              <ui-text variant="label">Mariyam Saeed (not texted yet: Send)</ui-text>
              <ui-contact-channels email="mariyam@example.com" emailStatus="none" phone="+960 999 4321" [messengers]="guestChannels()"
                [sms]="true" smsStatus="none" />
            </ui-card>
            <ui-card data-demo="sms-busy">
              <ui-text variant="label">Ibrahim Naseem (texting now)</ui-text>
              <ui-contact-channels email="ibrahim@example.com" emailStatus="delivered" phone="+960 788 0011" [messengers]="guestChannels()"
                [sms]="true" smsStatus="none" [smsBusy]="true" />
            </ui-card>
            <ui-text variant="label">smsDisabled: the row stays, muted, with the reason under it and no Send</ui-text>
            <ui-card data-demo="sms-disabled">
              <ui-text variant="label">Sarah Collins (a UK number: can't be texted)</ui-text>
              <ui-contact-channels email="sarah@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                phone="+44 7700 900456" [messengers]="hassanChannels"
                [sms]="true" smsStatus="none" [smsDisabled]="true" smsDisabledReason="SMS: Maldives numbers only" />
            </ui-card>
            <ui-text variant="label">sms in layout="compact"</ui-text>
            <div class="cc-phone">
              <ui-card class="cc-compact" padding="sm" data-demo="sms-compact-delivered">
                <ui-text variant="label">Aisha Ibrahim</ui-text>
                <ui-contact-channels layout="compact" email="aisha@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                  phone="+960 777 1234" [messengers]="guestChannels()" [sms]="true" smsStatus="delivered" smsTickLabel="Texted 4 Nov, 7:03 pm" />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="sms-compact-failed">
                <ui-text variant="label">Hassan Ali</ui-text>
                <ui-contact-channels layout="compact" email="hassan@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                  phone="+44 7700 900123" [messengers]="hassanChannels" [sms]="true" smsStatus="failed" smsError="The number couldn't be reached." />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="sms-compact-send">
                <ui-text variant="label">Mariyam Saeed</ui-text>
                <ui-contact-channels layout="compact" email="mariyam@example.com" emailStatus="none" phone="+960 999 4321" [messengers]="guestChannels()"
                  [sms]="true" smsStatus="none" />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="sms-compact-busy">
                <ui-text variant="label">Ibrahim Naseem</ui-text>
                <ui-contact-channels layout="compact" email="ibrahim@example.com" emailStatus="delivered" phone="+960 788 0011" [messengers]="guestChannels()"
                  [sms]="true" [smsBusy]="true" />
              </ui-card>
              <ui-card class="cc-compact" padding="sm" data-demo="sms-compact-disabled">
                <ui-text variant="label">Sarah Collins</ui-text>
                <ui-contact-channels layout="compact" email="sarah@example.com" emailStatus="sent" emailTickLabel="Emailed 4 Nov, 7:02 pm"
                  phone="+44 7700 900456" [messengers]="hassanChannels" [sms]="true" [smsDisabled]="true" smsDisabledReason="SMS: Maldives numbers only" />
              </ui-card>
            </div>
            <div class="cc-narrow">
              <ui-card>
                <ui-text variant="label">At 320px</ui-text>
                <ui-contact-channels email="aisha@example.com" emailStatus="none" phone="+960 777 1234" [messengers]="guestChannels()" (messengerPress)="openChannel($event)" />
              </ui-card>
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="List" selector="ui-list · ui-list-item" [api]="listApi" [outputs]="listOut"
        summary="Semantic list (role=list, each item role=listitem). An interactive item renders as a button, so it is focusable and works with Enter and Space; it grows to a 44px touch target on touch screens. selected and disabled only apply to interactive items. Slots: [item-leading] and [item-trailing]; empty slots collapse.">
        <doc-demo code="<ui-list [bordered]=&quot;true&quot;>
  <ui-list-item [interactive]=&quot;true&quot; [selected]=&quot;current === 'edit'&quot; (activate)=&quot;current = 'edit'&quot;>
    <hugeicons-icon item-leading [icon]=&quot;PencilEdit02Icon&quot; [size]=&quot;16&quot; />
    Edited tokens
    <span item-trailing>2m</span>
  </ui-list-item>
</ui-list>">
          <ui-list [bordered]="true">
            @for (a of activity; track a.id) {
              <ui-list-item [interactive]="true" [selected]="current() === a.id" [disabled]="a.disabled" (activate)="current.set(a.id)">
                <hugeicons-icon item-leading aria-hidden="true" [icon]="a.icon" [size]="16" [strokeWidth]="1.8" />{{ a.title }}<span item-trailing>{{ a.time }}</span>
              </ui-list-item>
            }
          </ui-list>
          <ui-text variant="caption">Selected: {{ current() }}</ui-text>
        </doc-demo>
        <doc-demo code="<ui-list [bordered]=&quot;true&quot;>
  <ui-list-item [interactive]=&quot;true&quot; title=&quot;Feed photos&quot; hint=&quot;3 of 6 selected for the album feed&quot;>
    <hugeicons-icon item-leading [icon]=&quot;Image01Icon&quot; [size]=&quot;18&quot; />
  </ui-list-item>
</ui-list>">
          <ui-list [bordered]="true">
            <ui-list-item [interactive]="true" title="Feed photos" hint="3 of 6 selected for the album feed">
              <hugeicons-icon item-leading aria-hidden="true" [icon]="imageIcon" [size]="18" [strokeWidth]="1.8" />
            </ui-list-item>
            <ui-list-item [interactive]="true" title="Colours" hint="Reply pages & QR table card — long hints ellipsize cleanly on one line">
              <hugeicons-icon item-leading aria-hidden="true" [icon]="settingsIcon" [size]="18" [strokeWidth]="1.8" />
            </ui-list-item>
            <ui-list-item title="Your photos by Studio Reef" [hintWrap]="true" hint="A cover thumbnail in the leading slot: ui-avatar with square and dimension. 312 photos, no account needed.">
              <ui-avatar item-leading [square]="true" [dimension]="72" name="Studio Reef" alt="" [src]="widePhotos[0]" />
            </ui-list-item>
            <ui-list-item title="Owner's letter" [hintWrap]="true" hint="hintWrap: the whole hint on as many lines as it needs, for hints that must be read in full, such as a checklist's conditions." />
          </ui-list>
        </doc-demo>
        <doc-demo code='<ui-list [ruled]="true">
  <ui-list-item title="Harbour works begin" hint="12 March · Works" />
</ui-list>'>
          <ui-list [ruled]="true">
            <ui-list-item title="Harbour works begin" hint="12 March · Works" />
            <ui-list-item title="New bus timetable from Monday" hint="9 March · Transport" />
            <ui-list-item title="Library opens late on Thursdays" hint="2 March · Community" />
          </ui-list>
        </doc-demo>
      </doc-section>

      <doc-section name="Tree" selector="ui-tree" [api]="treeApi" [outputs]="treeOut"
        summary="Expandable hierarchy following the WAI-ARIA tree view pattern. The container is role=tree (named by label); each node is a role=treeitem with aria-level, aria-setsize, aria-posinset and aria-selected, parents also carry aria-expanded, and open children sit in a role=group inside their parent. The tree is a single tab stop: Tab lands on the last focused item, else the selected one, else the first. Arrow Up and Down move through visible items, Home and End jump to the first and last. Arrow Right opens a closed parent or moves to the first child of an open one; Arrow Left closes an open parent or moves to the parent. Enter or Space selects, typing a letter jumps to the next item starting with it, and * opens every sibling of the focused item. Clicking a row selects it; clicking its chevron only opens or closes it. Node icons take a HugeIcons icon or a short string. Each value must be unique. expanded is a two-way list of open nodes, so an app can open the ancestors of a node it selects. For a layers panel: muted draws a node's label dimmed (a hidden layer); multiple makes selectedValues the selection (click selects one, Ctrl or Cmd-click toggles, Shift-click selects the visible range from the last click, Space toggles; selected follows the last click; the tree gets aria-multiselectable); an ng-template uiTreeNodeEnd draws controls at the end of every row, and clicks, double clicks and keys inside it never select, open or drag the row; reorderable lets a mouse or pen drag rows (after a 4px move, so clicks still select) with a line where the row will land, or an outline when it will go into a node that has children or is a container, and never into itself or its own descendants; Alt+Up and Alt+Down move the focused node among its siblings. The tree doesn't change nodes itself: nodeMove says to move value to child number index of parent (null for the top level), counted after taking it out. Double-clicking a label or pressing F2 always emits nodeActivate; with renamable it also opens an in-place editor and nodeRename reports a committed changed label. Drag on touch screens isn't supported; the list keeps scrolling there."
        [shapes]="TREENODE">
        <doc-demo lang="ts + html" code="<ui-tree label=&quot;Project files&quot; [nodes]=&quot;nodes&quot; [(selected)]=&quot;selected&quot; (nodeSelect)=&quot;open($event)&quot; />

import Folder01Icon from '@hugeicons/core-free-icons/Folder01Icon';
nodes: UiTreeNode[] = [
  { label: 'src', value: 'src', icon: Folder01Icon, children: [
    { label: 'main.ts', value: 'main', icon: FileScriptIcon },
  ] },
];">
          <ui-tree label="Project files" [nodes]="treeNodes" [(selected)]="treeSel" />
          <ui-text variant="caption">Selected: {{ treeSel() ?? 'none' }}</ui-text>
        </doc-demo>
        <doc-demo lang="ts + html" code="<ui-tree label=&quot;Layers&quot; [nodes]=&quot;layers()&quot; [multiple]=&quot;true&quot; [reorderable]=&quot;true&quot; [renamable]=&quot;true&quot;
         [(selectedValues)]=&quot;selection&quot; [(expanded)]=&quot;open&quot;
         (nodeMove)=&quot;move($event)&quot; (nodeRename)=&quot;rename($event)&quot;>
  <ng-template uiTreeNodeEnd let-node>
    <ui-icon-button size=&quot;sm&quot; [label]=&quot;(hidden(node) ? 'Show ' : 'Hide ') + node.label&quot; (click)=&quot;toggleHidden(node)&quot;>
      <hugeicons-icon [icon]=&quot;hidden(node) ? ViewOffSlashIcon : ViewIcon&quot; [size]=&quot;14&quot; />
    </ui-icon-button>
    <ui-icon-button size=&quot;sm&quot; [label]=&quot;(locked(node) ? 'Unlock ' : 'Lock ') + node.label&quot; (click)=&quot;toggleLocked(node)&quot;>…</ui-icon-button>
  </ng-template>
</ui-tree>

// A hidden layer: { label: 'Background', value: 'bg', muted: true }
// An empty group that can take children: { label: 'Group', value: 'g2', container: true, children: [] }
move(m: UiTreeMove) { /* take m.value out, insert it at m.index under m.parent */ }">
          <div class="layers-demo">
            <ui-tree label="Layers" [nodes]="layerNodes()" [multiple]="true" [reorderable]="true" [renamable]="true"
                     [(selectedValues)]="layerSel" [(expanded)]="layerOpen" [(selected)]="layerLast"
                     (nodeMove)="moveLayer($event)" (nodeActivate)="layerActivated.set($event.label)" (nodeRename)="renameLayer($event)">
              <ng-template uiTreeNodeEnd let-node>
                <ui-icon-button size="sm" [label]="(isHidden(node) ? 'Show ' : 'Hide ') + node.label" (click)="toggleLayer(hiddenLayers, node)">
                  <hugeicons-icon [icon]="isHidden(node) ? ViewOffSlashIcon : ViewIcon" [size]="14" [strokeWidth]="1.8" />
                </ui-icon-button>
                <ui-icon-button size="sm" [label]="(isLocked(node) ? 'Unlock ' : 'Lock ') + node.label" (click)="toggleLayer(lockedLayers, node)">
                  <hugeicons-icon [icon]="isLocked(node) ? SquareLock02Icon : SquareUnlock02Icon" [size]="14" [strokeWidth]="1.8" />
                </ui-icon-button>
              </ng-template>
            </ui-tree>
          </div>
          <ui-text variant="caption">Selected: {{ layerSel().join(', ') || 'none' }} · last moved: {{ lastMove() }} · activated: {{ layerActivated() ?? 'none' }}</ui-text>
        </doc-demo>
      </doc-section>

      <doc-section name="Tree table" selector="ui-tree-table" [api]="treeTableApi"
        summary="Hierarchical table; the first column is an expandable tree and shows row.label. Other columns read row.data[key]. Rows with children get a chevron button with a 24px target (aria-expanded, labelled Expand or Collapse plus the row label). Rows are tracked by value, so each value must be unique. Scrolls sideways on narrow screens."
        [shapes]="TREEROW">
        <doc-demo code="<ui-tree-table [rows]=&quot;rows&quot; [columns]=&quot;cols&quot; firstHeader=&quot;Path&quot; />">
          <ui-tree-table [rows]="treeRows" [columns]="treeCols" firstHeader="Path" />
        </doc-demo>
      </doc-section>

      <doc-section name="Accordion" selector="ui-accordion · ui-accordion-item" [api]="accApi"
        summary="Collapsible panels; single-open unless multiple is set. Each item needs a title; project its body. The header is a button inside an h3 with aria-expanded and aria-controls, and the panel is a labelled region. A closed panel is inert, so its content is out of the tab order and hidden from screen readers. An item used outside ui-accordion toggles on its own.">
        <doc-demo code="<ui-accordion [multiple]=&quot;false&quot;>
  <ui-accordion-item title=&quot;Section&quot;>Body…</ui-accordion-item>
</ui-accordion>">
          <ui-accordion>
            <ui-accordion-item title="What is this?">A reusable Angular component library.</ui-accordion-item>
            <ui-accordion-item title="Can I open two at once?">Not here. Set [multiple]="true" on ui-accordion to allow it.</ui-accordion-item>
            <ui-accordion-item title="Is a closed panel reachable by keyboard?">No. Closed panels are inert until opened.</ui-accordion-item>
          </ui-accordion>
        </doc-demo>
        <doc-demo code='<ui-accordion>
  <ui-accordion-item title="Housing and land" subtitle="Plots, leases and building permits">
    <ui-icon-tile accordion-lead [icon]="homeIcon" />
    <ui-accordion-links [indent]="true" [links]="housingLinks" />
  </ui-accordion-item>
</ui-accordion>'>
          <ui-accordion>
            <ui-accordion-item title="Housing and land" subtitle="Plots, leases and building permits">
              <ui-icon-tile accordion-lead [icon]="accHomeIcon" />
              <ui-accordion-links [indent]="true" [links]="accHousingLinks" />
            </ui-accordion-item>
            <ui-accordion-item title="Business and trade" subtitle="Licences, markets and signs">
              <ui-icon-tile accordion-lead [icon]="accShopIcon" />
              <ui-accordion-links [indent]="true" [links]="accBusinessLinks" />
            </ui-accordion-item>
          </ui-accordion>
        </doc-demo>
      </doc-section>

      <doc-section name="Task cards, icon tiles & figures" selector="ui-task-card · ui-task-grid · ui-icon-tile · ui-figure-row" [api]="taskApi"
        summary="ui-task-card: one task as a single link (named by its title, described by its description) with an ui-icon-tile and an arrow that points the reading way. layout=row for a ruled list (ui-task-grid variant=ruled, 2 columns from 768px with columns=2 or 3 from 1100px with columns=3); layout=tile for small cards (variant=cards, 2/3/6 columns) that lift on hover unless motion is reduced; layout=card for a row on its own card with the icon on its tone's soft fill (variant=card-rows, 1/2/3 columns), e.g. a task panel over a hero. ui-icon-tile: a 30/38/44px square with one icon, outline, soft or plain, tone primary/success/warning/danger/info/neutral/portal (--ui-portal-color). ui-figure-row: key figures between two hairlines, 3 then 6 to a row; each number is isolated left-to-right so it never flips in Dhivehi. ui-button shape=pill: a fully rounded button whatever the theme's radius.">
        <doc-demo code='<ui-task-grid variant="cards" label="Popular tasks">
  <ui-task-card layout="tile" href="/pay" [icon]="payIcon" title="Pay a bill" />
</ui-task-grid>
<ui-task-grid variant="card-rows" label="Quick tasks">
  <ui-task-card layout="card" href="/track" [icon]="trackIcon" title="Track an application" />
</ui-task-grid>
<ui-task-grid label="More tasks">
  <ui-task-card href="/report" [icon]="alertIcon" tone="danger" title="Report a problem" description="Street lights, roads, waste" />
</ui-task-grid>
<ui-figure-row label="At a glance">
  <ui-figure [icon]="peopleIcon" value="1,200" label="Requests a month" />
</ui-figure-row>
<ui-button variant="outline" shape="pill" href="/about">About us</ui-button>'>
          <div class="task-demo">
            <ui-task-grid variant="cards" label="Popular tasks">
              <ui-task-card layout="tile" href="/data" [icon]="bell" title="Pay a bill" />
              <ui-task-card layout="tile" href="/data" [icon]="bell" title="Apply for a permit" />
              <ui-task-card layout="tile" href="/data" [icon]="bell" tone="danger" title="Report a problem" />
              <ui-task-card layout="tile" href="/data" [icon]="bell" tone="success" title="Book a hall" />
              <ui-task-card layout="tile" href="/data" [icon]="bell" title="Track an application" />
              <ui-task-card layout="tile" href="/data" [icon]="bell" title="Verify a document" />
            </ui-task-grid>
            <ui-task-grid variant="card-rows" label="Quick tasks">
              <ui-task-card layout="card" href="/data" [icon]="bell" title="Track an application" />
              <ui-task-card layout="card" href="/data" [icon]="bell" tone="danger" title="Report a problem" />
              <ui-task-card layout="card" href="/data" [icon]="bell" tone="success" title="Check a document" />
            </ui-task-grid>
            <ui-task-grid label="Start from one of these" [columns]="2">
              <ui-task-card href="/data" [icon]="bell" tone="danger" title="Report a problem" description="Street lights, roads, waste" />
              <ui-task-card href="/data" [icon]="bell" title="Pay a bill" description="Rent, fees and fines" />
              <ui-task-card href="/data" [icon]="bell" title="Apply for a permit" description="Documents and fees first" />
              <ui-task-card href="/data" [icon]="bell" tone="success" title="Track an application" description="Use your reference" />
            </ui-task-grid>
            <ui-task-grid label="More tasks" [columns]="3">
              <ui-task-card href="/data" [icon]="bell" title="Pay a bill" description="Rent, fees and fines" />
              <ui-task-card href="/data" [icon]="bell" tone="danger" title="Report a problem" description="Street lights, roads, waste" />
              <ui-task-card href="/data" [icon]="bell" tone="success" title="Book a hall" description="Halls and grounds" />
            </ui-task-grid>
            <ui-figure-row label="At a glance">
              <ui-figure [icon]="bell" value="1,200" label="Requests a month" [countUp]="true" />
              <ui-figure [icon]="bell" value="86%" label="Answered in a week" [countUp]="true" />
              <ui-figure [icon]="bell" tone="success" value="42" label="Services online" />
              <ui-figure [icon]="bell" value="6" label="Offices" />
              <ui-figure [icon]="bell" tone="danger" value="24/7" label="Emergency line" />
              <ui-figure [icon]="bell" value="2" label="Languages" />
            </ui-figure-row>
            <div class="pill-row">
              <ui-icon-tile [icon]="bell" /><ui-icon-tile [icon]="bell" appearance="soft" tone="danger" /><ui-icon-tile [icon]="bell" appearance="plain" tone="success" size="lg" />
              <ui-button variant="outline" shape="pill" size="sm" href="/data">About us</ui-button>
              <ui-button variant="outline" shape="pill" size="sm" href="/data">Meetings</ui-button>
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Photo cards, help band, leader & projects" selector="ui-photo-card · ui-photo-grid · ui-help-band · ui-leader-block · ui-project-card" [api]="photoApi"
        summary="ui-photo-card: one link over a photo (lazy, decorative unless alt) with white text on the bottom scrim and a slight zoom on hover (not under reduced motion). size=wide is one big card across the page, 3:2 and 21:9 from 40rem of its own width, with a badge, a scrim that starts above the words, a plain band without a picture and a pending shimmer; without href a card is a button with (activate). ui-photo-grid: row (a snapping swipe row on phones, its cards itemWidth wide, 3 columns from 48rem; a card reached with the keyboard comes fully into view), bento (2 then 6 columns; sm spans 2, md 3, lg 4, xl 6), columns (columns=2|3|4) or mosaic (a tall feature, two tiles and a wide fourth, e.g. a map preview, on two rows from 900px). ui-help-band: a photo callout named by its h2, the start scrim mirrored in RTL; bridge paints the band half page, half --ui-help-band-under so it straddles the footer; layout=split is a light bordered card with the photo beside the copy (on top on phones), for a feature in the page. ui-leader-block: portrait or placeholder, quote, name and role, and [leader-links]. ui-project-card: picture, tag (a chip on the photo; a coloured line without one), title (a link with href), stage and a progress bar with its percentage isolated left-to-right.">
        <doc-demo code='<ui-photo-card size="wide" [src]="album.cover" [position]="album.focus" title="Our wedding"
  description="by Studio Reef · 312 photos" badge="Not shown to guests" (activate)="open(album)" />
<ui-photo-card size="wide" title="" [pending]="true" pendingLabel="Loading the album" />'>
          <div class="task-demo">
            <ui-photo-card size="wide" [src]="widePhotos[0]" title="Our wedding" description="by Studio Reef · 312 photos" badge="Not shown to guests" (activate)="cardHits.set(cardHits() + 1)" />
            <ui-photo-grid variant="columns" [columns]="2" label="Albums">
              <ui-photo-card size="wide" [src]="widePhotos[1]" kicker="New" title="A white photo with a rather long name that runs onto a second line and then stops" description="by Studio Reef · 40 photos" (activate)="cardHits.set(cardHits() + 1)" />
              <ui-photo-card size="wide" [src]="widePhotos[2]" title="A busy photo" description="by Studio Reef · 8 photos" badge="New" badgeTone="primary" (activate)="cardHits.set(cardHits() + 1)" />
            </ui-photo-grid>
            <ui-photo-card size="wide" title="No picture yet" description="by Studio Reef" badge="Not shown to guests" (activate)="cardHits.set(cardHits() + 1)" />
            <ui-photo-card size="wide" title="" [pending]="true" pendingLabel="Loading the album" />
          </div>
        </doc-demo>
        <doc-demo code='<ui-photo-grid variant="columns" [columns]="3" itemWidth="44%" label="Beach weddings">
  <ui-photo-card size="tall" [src]="design.cover" [title]="design.name" (activate)="open(design)" />
</ui-photo-grid>'>
          <div class="task-demo" style="--ui-page-gutter: var(--ui-space-4)">
            <ui-segmented size="sm" label="Card width on phones" [options]="gridWidths" [value]="gridWidth()" (valueChange)="gridWidth.set($any($event))" />
            <ui-photo-grid variant="columns" [columns]="3" [itemWidth]="gridWidth()" label="Beach weddings">
              <ui-photo-card size="tall" [src]="portraits[0]" title="Sea glass" (activate)="cardHits.set(cardHits() + 1)" />
              <ui-photo-card size="tall" [src]="portraits[1]" title="Lagoon at dusk" (activate)="cardHits.set(cardHits() + 1)" />
              <ui-photo-card size="tall" [src]="portraits[2]" title="White sand" (activate)="cardHits.set(cardHits() + 1)" />
            </ui-photo-grid>
            <ui-photo-grid variant="columns" [columns]="3" [itemWidth]="gridWidth()" label="Garden weddings">
              <ui-photo-card size="tall" [src]="portraits[0]" title="Sea glass" (activate)="cardHits.set(cardHits() + 1)" />
            </ui-photo-grid>
          </div>
        </doc-demo>
        <doc-demo code='<ui-photo-grid variant="bento" label="Explore">
  <ui-photo-card size="xl" href="/nature" src="/img/reef.jpg" title="Nature" description="Reefs, wetlands and walks" />
  <ui-photo-card size="md" href="/heritage" src="/img/old.jpg" title="Heritage" />
</ui-photo-grid>
<ui-photo-grid variant="mosaic" label="Explore">
  <ui-photo-card href="/nature" src="/img/reef.jpg" title="Nature" description="Reefs, wetlands and walks" />
  <ui-photo-card href="/diving" title="Diving" />
  <ui-photo-card href="/heritage" title="Heritage" />
  <div class="map">…a map preview…</div>
</ui-photo-grid>
<ui-help-band heading="Need help?" text="Call us or visit an office." src="/img/office.jpg" [bridge]="true">
  <ui-button help-actions href="/contact">Contact us</ui-button>
</ui-help-band>
<ui-help-band layout="split" eyebrow="Open consultation" heading="Next year&#39;s budget" text="What should we spend on?" src="/img/beach.jpg">
  <ui-button help-actions href="/say">Have your say</ui-button>
  <ui-button help-actions variant="outline" href="/draft">Read the draft</ui-button>
</ui-help-band>
<ui-leader-block quote="…" name="A. Name" role="Mayor" portraitLabel="Photo to come">
  <div leader-links><ui-button variant="outline" shape="pill" href="/council">The council</ui-button></div>
</ui-leader-block>
<ui-leader-block size="compact" eyebrow="Our vision" heading="eyebrow" quote="…" name="A. Name" role="Mayor" />
<ui-leader-block eyebrow="Mayor of the city" heading="name" quote="…" name="A. Name">
  <p>The mayor chairs council meetings.</p>
  <div leader-links><ui-button href="/contact">Contact the mayor&#39;s office</ui-button></div>
</ui-leader-block>
<ui-leader-block size="small" eyebrow="Mayor of the city" heading="name" [headingLevel]="3" quote="…" name="A. Name"><p>Office: City hall</p></ui-leader-block>
<ui-photo-grid variant="columns" [columns]="4" label="Areas">
  <ui-photo-card layout="stacked" href="/north" src="/img/north.jpg" title="North ward" description="The harbour and the market." linkLabel="North ward office" />
</ui-photo-grid>
<ui-photo-grid variant="columns" [columns]="4">
  <ui-project-card title="Harbour works" tag="North ward" stage="Building" [progress]="45" progressText="complete" src="/img/harbour.jpg" />
</ui-photo-grid>'>
          <div class="task-demo">
            <ui-photo-card size="lg" href="/data" [src]="widePhotos[1]" kicker="Kicker on a white photo" title="The kicker keeps its own scrim" description="A band of scrim at the top, over the bottom one." />
            <ui-photo-grid variant="row" label="Entry cards">
              <ui-photo-card href="/data" title="Services" description="Permits, payments and certificates" />
              <ui-photo-card href="/data" title="Explore" description="Nature, heritage and the map" />
              <ui-photo-card href="/data" title="Your council" description="Members, decisions and budgets" />
            </ui-photo-grid>
            <ui-photo-grid variant="bento" label="Explore">
              <ui-photo-card size="xl" href="/data" kicker="Nature" title="Reefs, wetlands and walks" description="The places to see first." />
              <ui-photo-card size="md" href="/data" title="Heritage" />
              <ui-photo-card size="md" href="/data" title="Diving" />
              <ui-photo-card size="sm" href="/data" title="Beaches" />
              <ui-photo-card size="sm" href="/data" title="Cycling" />
              <ui-photo-card size="sm" href="/data" title="Getting around" />
            </ui-photo-grid>
            <ui-photo-grid variant="mosaic" label="Explore the area">
              <ui-photo-card href="/data" kicker="Nature" title="Reefs, wetlands and walks" description="The places to see first." />
              <ui-photo-card href="/data" title="Diving" />
              <ui-photo-card href="/data" title="Heritage" />
              <ui-card padding="md"><ui-text variant="body">A map preview goes here.</ui-text></ui-card>
            </ui-photo-grid>
            <ui-leader-block quote="A city that works for everyone who lives here." name="A. Name" role="Mayor" portraitLabel="Photo to come">
              <div leader-links><ui-button variant="outline" shape="pill" size="sm" href="/data">The council</ui-button><ui-button variant="outline" shape="pill" size="sm" href="/data">Decisions</ui-button></div>
            </ui-leader-block>
            <ui-leader-block size="compact" eyebrow="Our vision" heading="eyebrow" quote="A city that works for everyone who lives here." name="A. Name" role="Mayor" portraitLabel="Photo to come">
              <div leader-links><a href="/data">Meet the council</a></div>
            </ui-leader-block>
            <ui-leader-block eyebrow="Mayor of the city" heading="name" quote="A city that works for everyone who lives here." name="A. Name" portraitLabel="Photo to come">
              <p>The mayor chairs council meetings and leads the city's staff.</p>
              <div leader-links><ui-button variant="primary" href="/data">Contact the mayor's office</ui-button><ui-button variant="secondary" href="/data">Our goals</ui-button></div>
            </ui-leader-block>
            <ui-leader-block size="small" eyebrow="Mayor of the city" heading="name" [headingLevel]="3" quote="A city that works for everyone who lives here." name="A. Name" portraitLabel="Photo to come">
              <p>Office: City hall</p>
            </ui-leader-block>
            <ui-photo-grid variant="columns" [columns]="3" label="Areas">
              <ui-photo-card layout="stacked" href="/data" title="North ward" description="The harbour, the market and the main school." linkLabel="North ward office" />
              <ui-photo-card layout="stacked" href="/data" title="South ward" description="Quiet lanes along the coast road." linkLabel="South ward office" />
              <ui-photo-card layout="stacked" href="/data" title="East ward" description="Sports grounds and the community centre." linkLabel="East ward office" />
            </ui-photo-grid>
            <ui-photo-grid variant="row" label="Places">
              <ui-photo-card size="tall" href="/data" kicker="Nature" title="Reefs and lagoons" description="Snorkel from the shore." />
              <ui-photo-card size="tall" href="/data" kicker="Heritage" title="The old town" description="Lanes, mosques and the market." />
              <ui-photo-card size="tall" href="/data" kicker="Getting around" title="Cycle the coast road" description="Flat, quiet and 14 km long." />
            </ui-photo-grid>
            <ui-photo-grid variant="columns" [columns]="4" label="Projects">
              <ui-project-card title="Harbour works" href="/data" tag="North ward" stage="Building" [progress]="45" progressText="complete" />
              <ui-project-card title="New road" href="/data" tag="South ward" stage="Design" [progress]="10" progressText="complete" />
              <ui-project-card title="Sports ground" href="/data" tag="East ward" stage="Finishing" [progress]="85" progressText="complete" />
              <ui-project-card title="Library" href="/data" tag="West ward" stage="Planning" [progress]="5" progressText="complete" />
            </ui-photo-grid>
            <ui-help-band layout="split" eyebrow="Open consultation" heading="Next year's budget" text="What should we spend on?">
              <ui-button help-actions href="/data">Have your say</ui-button>
              <ui-button help-actions variant="outline" href="/data">Read the draft</ui-button>
            </ui-help-band>
            <ui-help-band eyebrow="Support" heading="Need help?" text="Call us or visit an office near you." [bridge]="true">
              <ui-button help-actions variant="secondary" href="/data">Contact us</ui-button>
            </ui-help-band>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Figure band" selector="ui-figure-band"
        summary="Key figures on a full-width photo band: an even scrim (--ui-scrim-band) keeps every figure white and readable wherever it sits on the photo; figures align to the start under a hairline; an optional source line goes in [band-note]. A region named by its heading.">
        <doc-demo code='<ui-figure-band heading="The district in numbers" src="/img/office.jpg">
  <ui-figure-row><ui-figure value="14 km" label="Main road" /></ui-figure-row>
  <p band-note>Source: census.</p>
</ui-figure-band>'>
          <ui-figure-band heading="The district in numbers" src="/img/office.jpg">
            <ui-figure-row label="The district in numbers">
              <ui-figure value="4" label="Districts" /><ui-figure value="14 km" label="Main road" /><ui-figure value="2011" label="Became a city" />
            </ui-figure-row>
            <p band-note>Source: census.</p>
          </ui-figure-band>
        </doc-demo>
      </doc-section>

      <doc-section name="Goal list" selector="ui-goal-list · ui-goal"
        summary="A responsive list of numbered goals with an optional heading, description and icon tile. columns=2|3|4 (default 4) sets the row on wide screens; ruled=false drops the hairline above, for a few numbered points inside running text. layout=inline (0.129.1) puts each number beside its goal on one line with a hairline above every row.">
        <doc-demo code='<ui-goal-list heading="Eight goals for the city">
  <ui-goal [number]="1" title="Clean energy" />
  <ui-goal [number]="2" title="Good schools" />
</ui-goal-list>'>
          <ui-goal-list heading="Eight goals for the city">
            <ui-goal [number]="1" title="Clean energy" />
            <ui-goal [number]="2" title="Good schools" />
          </ui-goal-list>
        </doc-demo>
        <doc-demo code='<ui-goal-list [columns]="3" [ruled]="false">
  <ui-goal [number]="1" title="Everyday services" description="Permits and certificates" />
</ui-goal-list>'>
          <ui-goal-list [columns]="3" [ruled]="false">
            <ui-goal [number]="1" title="Everyday services" description="Permits and certificates" />
            <ui-goal [number]="2" title="A city that works" description="Roads, drainage and lighting" />
            <ui-goal [number]="3" title="A voice for everyone" description="Meetings and published decisions" />
          </ui-goal-list>
        </doc-demo>
        <doc-demo code='<ui-goal-list heading="Eight goals for the city" [columns]="2" layout="inline">
  <ui-goal [number]="1" title="Employment for all" />
</ui-goal-list>'>
          <ui-goal-list heading="Eight goals for the city" [columns]="2" layout="inline">
            <ui-goal [number]="1" title="Employment for all" />
            <ui-goal [number]="2" title="Clean energy" />
            <ui-goal [number]="3" title="Good schools" />
            <ui-goal [number]="4" title="Safe streets" />
          </ui-goal-list>
        </doc-demo>
      </doc-section>

      <doc-section name="News card" selector="ui-news-card"
        summary="A compact news link with an optional lazy thumbnail and kicker.">
        <doc-demo code='<ui-news-card href="/data" title="Harbour works begin" kicker="12 March · Works" src="/img/office.jpg" />'>
          <ui-news-card href="/data" title="Harbour works begin" kicker="12 March · Works" src="/img/office.jpg" />
        </doc-demo>
      </doc-section>

      <doc-section name="Card & stat-card" selector="ui-card · ui-stat-card" [api]="cardApi"
        summary="ui-card: surface with [card-header] and [card-footer] slots; empty slots collapse, and the body stretches so footers line up across a grid of cards. Use ui-card-actions in the footer for wrapping, aligned action buttons. Set interactive for a hover lift when the card itself is a link. ui-stat-card: KPI tile with a label, value, optional delta and an [stat-icon] slot; the delta arrow follows trend and screen readers hear Up or Down before it.">
        <doc-demo code="<ui-card padding=&quot;md&quot;>
  <span card-header>Title</span>
  Body
  <div card-footer>Footer</div>
</ui-card>
<ui-stat-card label=&quot;Revenue&quot; value=&quot;$48.2k&quot; delta=&quot;12%&quot; trend=&quot;up&quot;>
  <hugeicons-icon stat-icon [icon]=&quot;Money03Icon&quot; [size]=&quot;16&quot; />
</ui-stat-card>">
          <div class="cols3">
            <ui-card>
              <ui-text variant="label" card-header>Card</ui-text>
              <ui-text variant="body">Header, body and footer.</ui-text>
              <ui-text variant="caption" card-footer>Updated 2m ago</ui-text>
            </ui-card>
            <ui-card tone="subtle">
              <ui-text variant="label" card-header>How it works (tone="subtle")</ui-text>
              <ui-text variant="body">A tinted box without a border.</ui-text>
            </ui-card>
            <ui-stat-card label="Revenue" value="$48.2k" delta="12%" trend="up">
              <hugeicons-icon stat-icon aria-hidden="true" [icon]="icons.money" [size]="16" [strokeWidth]="1.8" />
            </ui-stat-card>
            <ui-stat-card label="Active users" value="1,204" delta="3%" trend="down">
              <hugeicons-icon stat-icon aria-hidden="true" [icon]="icons.users" [size]="16" [strokeWidth]="1.8" />
            </ui-stat-card>
            <ui-stat-card label="Breaching in 48 hours" value="4" tone="danger" />
          </div>
        </doc-demo>
        <doc-demo code="Card grid with ui-card-actions: put buttons inside ui-card-actions in each ui-card.">
          <div class="cols3">
            <ui-card><ui-text variant="label">Short card</ui-text><ui-text variant="body">A compact description.</ui-text><ui-card-actions align="stretch"><ui-button size="sm">View</ui-button><ui-button size="sm" variant="outline">Edit</ui-button></ui-card-actions></ui-card>
            <ui-card padding="lg"><ui-text variant="label">padding="lg"</ui-text><ui-text variant="body">Actions follow the body with one gap, at every padding.</ui-text><ui-card-actions><ui-button size="sm">View</ui-button></ui-card-actions></ui-card>
            <ui-card><ui-text variant="label">Longer card</ui-text><ui-text variant="body">More text makes this card taller, but its actions remain aligned with the other cards.</ui-text><ui-card-actions align="stretch"><ui-button size="sm">View</ui-button><ui-button size="sm" variant="outline">Edit</ui-button></ui-card-actions></ui-card>
            <ui-card><ui-text variant="label">Another card</ui-text><ui-text variant="body">Three cards can share a grid row.</ui-text><ui-card-actions align="stretch"><ui-button size="sm">View</ui-button></ui-card-actions></ui-card>
          </div>
          <p class="hint">On a padded card (padding="sm" or "lg") the actions follow the text at the same spacing as any other line of the body; set divided on ui-card-actions for a footer band.</p>
          <div class="cols3">
            <ui-card padding="lg"><ui-text variant="label">The full report</ui-text><ui-text variant="body">Every line, for all six areas.</ui-text><ui-card-actions><ui-button variant="outline">Download the PDF</ui-button></ui-card-actions></ui-card>
          </div>
        </doc-demo>
        <doc-demo code="<ui-card padding=&quot;sm&quot;>…<ui-card-actions>…</ui-card-actions></ui-card>
<ui-card padding=&quot;lg&quot;>…<ui-card-actions>…</ui-card-actions></ui-card>">
          <!-- Actions follow the body one padding apart whatever the card's padding (they used to sit a second padding lower on sm and lg). -->
          <div class="cols3">
            <ui-card padding="sm"><ui-text variant="label">Small padding</ui-text><ui-text variant="body">Actions one small padding below.</ui-text><ui-card-actions><ui-button size="sm">Open</ui-button></ui-card-actions></ui-card>
            <ui-card><ui-text variant="label">Default padding</ui-text><ui-text variant="body">Actions one padding below.</ui-text><ui-card-actions><ui-button size="sm">Open</ui-button></ui-card-actions></ui-card>
            <ui-card padding="lg"><ui-text variant="label">Large padding</ui-text><ui-text variant="body">Actions one large padding below.</ui-text><ui-card-actions><ui-button size="sm">Open</ui-button></ui-card-actions></ui-card>
          </div>
        </doc-demo>
        <doc-demo code="<ui-card href=&quot;/categories/design&quot; ariaLabel=&quot;Design, 12 items&quot;>
  <ui-text variant=&quot;label&quot;>Design</ui-text>
  <ui-text variant=&quot;caption&quot;>12 items</ui-text>
</ui-card>">
          <div class="cols3">
            <ui-card href="/categories/design" [interactive]="true" ariaLabel="Design, 12 items"><ui-text variant="label">Design</ui-text><ui-text variant="caption">12 items <span aria-hidden="true">→</span></ui-text></ui-card>
            <ui-card href="/categories/engineering" [interactive]="true" ariaLabel="Engineering, 8 items"><ui-text variant="label">Engineering</ui-text><ui-text variant="caption">8 items <span aria-hidden="true">→</span></ui-text></ui-card>
            <ui-card href="/categories/research" [interactive]="true" ariaLabel="Research, 5 items"><ui-text variant="label">Research</ui-text><ui-text variant="caption">5 items <span aria-hidden="true">→</span></ui-text></ui-card>
          </div>
          <p class="hint">Link cards are one real anchor. Do not put buttons, links, or ui-card-actions inside them.</p>
        </doc-demo>
        <doc-demo code="<ui-card padding=&quot;sm&quot; [gap]=&quot;1&quot; align=&quot;center&quot; [pressable]=&quot;true&quot; ariaLabel=&quot;Aisha, 24 photos&quot; (activate)=&quot;open('aisha')&quot;>
  <ui-avatar name=&quot;Aisha Ibrahim&quot; [dimension]=&quot;64&quot; />
  <ui-text variant=&quot;label&quot; [truncate]=&quot;true&quot;>Aisha Ibrahim</ui-text>
  <ui-text variant=&quot;caption&quot;>24 photos</ui-text>
</ui-card>">
          <div class="cols3">
            <ui-card padding="sm" [gap]="1" align="center" [pressable]="true" ariaLabel="Aisha Ibrahim, 24 photos" (activate)="cardHits.set(cardHits() + 1)">
              <ui-avatar name="Aisha Ibrahim" [dimension]="64" />
              <ui-text variant="label" [truncate]="true">Aisha Ibrahim</ui-text>
              <ui-text variant="caption">24 photos</ui-text>
            </ui-card>
            <ui-card padding="sm" [gap]="1" align="center" [pressable]="true" [disabled]="true" ariaLabel="Ali Zahir, 8 photos" (activate)="cardHits.set(cardHits() + 1)">
              <ui-avatar name="Ali Zahir" [dimension]="64" />
              <ui-text variant="label" [truncate]="true">Ali Zahir</ui-text>
              <ui-text variant="caption">8 photos</ui-text>
            </ui-card>
          </div>
          <ui-text variant="caption">Activated {{ cardHits() }} times</ui-text>
        </doc-demo>
      </doc-section>

      <doc-section name="Static glass backdrop" selector="ui-glass-backdrop" [api]="glassBackdropApi"
        summary="Pre-blurs one still image for every glass ui-card inside it. Cards paint an aligned slice of that copy, so scrolling, relayout and animation do not run a live backdrop filter for each card. With image unset, cards keep their tint and rim without a blur layer. Liquid refraction is intentionally skipped in this mode; the rim, sheen and tint remain.">
        <doc-demo code="&lt;ui-glass-backdrop [image]=&quot;wallpaper&quot; [transition]=&quot;320&quot; [dim]=&quot;0.18&quot;&gt;
  &lt;div class=&quot;glass-grid&quot;&gt;&lt;ui-card [glass]=&quot;true&quot; glassStrength=&quot;liquid&quot;&gt;One pre-blurred backdrop&lt;/ui-card&gt;
    &lt;ui-card [glass]=&quot;true&quot; glassStrength=&quot;clear&quot;&gt;Safe to scroll&lt;/ui-card&gt;&lt;/div&gt;
&lt;/ui-glass-backdrop&gt;">
          <ui-glass-backdrop class="glass-backdrop-demo" [image]="glassWallpaper()" [transition]="320" [dim]="0.18">
            <div class="glass-grid">
              <ui-card [glass]="true" glassStrength="liquid"><ui-text variant="label">One copy</ui-text><ui-text variant="body">The background blur is shared.</ui-text></ui-card>
              <ui-card [glass]="true" glassStrength="clear"><ui-text variant="label">Still aligned</ui-text><ui-text variant="body">Scroll or resize this demo.</ui-text></ui-card>
            </div>
          </ui-glass-backdrop>
          <ui-button size="sm" variant="outline" (click)="cycleGlassWallpaper()">Cycle wallpaper</ui-button>
          <p class="hint">The cards keep their own tint, border and sheen; only the expensive live backdrop filter is removed. Each change waits for its blur, then cross-fades the background and slices together.</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Feature card" selector="ui-feature-card" [api]="featureApi"
        summary="A product or service card for a landing page: an icon in a tinted badge, an optional eyebrow, a title, a description and an action. With actionLabel (or href) the whole card is the target: the action is one real button (or link) whose hit area covers the card, so a click anywhere activates it and screen readers hear one control, named by the title and the action and described by the description. tone sets the badge and a faint wash over the surface (brand puts the theme's brand gradient on the edge and around the badge); layout puts the badge above or beside the text; the action sits at the bottom so a row of cards lines up. The title is a heading (headingLevel). The arrow follows the reading direction.">
        <doc-demo code="<ui-feature-card title=&quot;Find a doctor&quot; eyebrow=&quot;Clinics&quot;
  description=&quot;Book a visit at a clinic near you.&quot;
  actionLabel=&quot;Book now&quot; tone=&quot;primary&quot; (action)=&quot;open('doctors')&quot;>
  <hugeicons-icon feature-icon [icon]=&quot;StethoscopeIcon&quot; />
</ui-feature-card>">
          <div class="row fc-controls">
            <ui-segmented size="sm" label="Layout" [options]="fcLayouts" [value]="fcLayout()" (valueChange)="fcLayout.set($any($event))" />
            <ui-segmented size="sm" label="Size" [options]="fcSizes" [value]="fcSize()" (valueChange)="fcSize.set($any($event))" />
          </div>
          <div class="fc-grid" [class.wide]="fcLayout() === 'horizontal'">
            <ui-feature-card title="Find a doctor" eyebrow="Clinics" description="Book a visit at a clinic near you, today or later this week."
              actionLabel="Book now" tone="primary" [layout]="fcLayout()" [size]="fcSize()" (action)="fcLast.set('Find a doctor')">
              <hugeicons-icon feature-icon [icon]="icons.doctor" [strokeWidth]="1.8" />
            </ui-feature-card>
            <ui-feature-card title="Nurse at home" eyebrow="New" description="A nurse comes to you for injections, dressings and checks."
              actionLabel="Request a visit" tone="accent" [layout]="fcLayout()" [size]="fcSize()" (action)="fcLast.set('Nurse at home')">
              <hugeicons-icon feature-icon [icon]="icons.ambulance" [strokeWidth]="1.8" />
            </ui-feature-card>
            <ui-feature-card title="Pharmacy" description="Order prescriptions and have them delivered."
              actionLabel="Order" tone="brand" [layout]="fcLayout()" [size]="fcSize()" (action)="fcLast.set('Pharmacy')">
              <hugeicons-icon feature-icon [icon]="icons.medicine" [strokeWidth]="1.8" />
            </ui-feature-card>
            <ui-feature-card title="Appointments" description="See and change your bookings."
              actionLabel="Coming soon" tone="neutral" disabled [layout]="fcLayout()" [size]="fcSize()">
              <hugeicons-icon feature-icon [icon]="icons.calendar" [strokeWidth]="1.8" />
            </ui-feature-card>
          </div>
          <p class="fc-last" aria-live="polite">{{ fcLast() ? 'Opened: ' + fcLast() : 'Click a card.' }}</p>
        </doc-demo>
      </doc-section>

      <doc-section name="Feature card: compact tinted" selector="ui-feature-card"
        summary="The start-screen tile: two cards side by side under a text field, together exactly its width and equal in height (a two-column grid). size sm, surface tinted (a soft wash in the tone instead of a bordered card), radius control (the field's corners), trailingArrow (the whole card is one button named by its title and description, with an arrow that points the reading way) and descriptionLines 2. They lift and cast a shadow on hover, scale a little on press, show the focus ring, and keep still with reduced motion. On hover, focus or press the badge icon lifts a little and the arrow nudges towards the end. The second demo gives the cards an app's own colours (colors: Dhirumi's nursing mint and prescription blue with a #4B8791 accent; switch to a dark theme to see the derived pair), a staggered entrance (enter, enterDelay), and badges in another tone than the card (badgeTone).">
        <doc-demo id="fc-compact" code="<ui-input placeholder=&quot;Describe how you feel&quot; ariaLabel=&quot;Ask&quot; />
<div class=&quot;pair&quot;> <!-- grid-template-columns: 1fr 1fr; gap: var(--ui-space-3) -->
  <ui-feature-card size=&quot;sm&quot; surface=&quot;tinted&quot; radius=&quot;control&quot; trailingArrow [descriptionLines]=&quot;2&quot;
    tone=&quot;primary&quot; title=&quot;Find a doctor&quot; description=&quot;Book a clinic visit near you.&quot; (action)=&quot;open('doctors')&quot;>
    <hugeicons-icon feature-icon [icon]=&quot;StethoscopeIcon&quot; />
  </ui-feature-card>
  <ui-feature-card size=&quot;sm&quot; surface=&quot;tinted&quot; radius=&quot;control&quot; trailingArrow [descriptionLines]=&quot;2&quot;
    tone=&quot;accent&quot; title=&quot;Nurse at home&quot; description=&quot;A nurse comes to you.&quot; (action)=&quot;open('nurse')&quot;>
    <hugeicons-icon feature-icon [icon]=&quot;AmbulanceIcon&quot; />
  </ui-feature-card>
</div>">
          <div class="row fc-controls">
            <ui-segmented size="sm" label="Direction" [options]="fcDirs" [value]="fcDir()" (valueChange)="fcDir.set($any($event))" />
          </div>
          <div class="fc-start" [attr.dir]="fcDir()">
            <ui-input placeholder="Describe how you feel" ariaLabel="Ask" />
            <div class="fc-pair">
              <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" tone="primary"
                [title]="fcDir() === 'rtl' ? 'ޑޮކްޓަރެއް ހޯދާ' : 'Find a doctor'"
                [description]="fcDir() === 'rtl' ? 'ކައިރީގައި ހުންނަ ކްލިނިކެއްގައި ވަގުތު ހައްދަވާ.' : 'Book a clinic visit near you.'"
                (action)="fcLast.set('Find a doctor')">
                <hugeicons-icon feature-icon [icon]="icons.doctor" [strokeWidth]="1.8" />
              </ui-feature-card>
              <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" tone="accent"
                [title]="fcDir() === 'rtl' ? 'ގެއަށް ނަރުހެއް' : 'Nurse at home'"
                [description]="fcDir() === 'rtl' ? 'ނަރުހަކު ގެއަށް އަންނާނެ.' : 'A nurse comes to you.'"
                (action)="fcLast.set('Nurse at home')">
                <hugeicons-icon feature-icon [icon]="icons.ambulance" [strokeWidth]="1.8" />
              </ui-feature-card>
            </div>
          </div>
        </doc-demo>
        <doc-demo id="fc-colors" code="<!-- An app's own colours (light; the dark pair is derived), a staggered entrance, a badge in another tone -->
<ui-feature-card size=&quot;sm&quot; surface=&quot;tinted&quot; radius=&quot;control&quot; trailingArrow [descriptionLines]=&quot;2&quot;
  [colors]=&quot;{ surface: '#E1F4EF', accent: '#4B8791' }&quot; enter [enterDelay]=&quot;0&quot;
  title=&quot;Nurse at home&quot; description=&quot;A nurse comes to you.&quot;>…</ui-feature-card>
<ui-feature-card … [colors]=&quot;{ surface: '#E5F0FA', accent: '#4B8791' }&quot; enter [enterDelay]=&quot;90&quot;
  title=&quot;Prescriptions&quot; description=&quot;Order and refill your medicines.&quot;>…</ui-feature-card>
<ui-feature-card … tone=&quot;accent&quot; badgeTone=&quot;primary&quot; title=&quot;Book a clinic&quot; …>…</ui-feature-card>">
          <div class="row fc-controls">
            <ui-button size="sm" variant="outline" (click)="fcRun.set(fcRun() + 1)">Replay the entrance</ui-button>
          </div>
          @for (run of [fcRun()]; track run) {
            <div class="fc-start" [attr.dir]="fcDir()">
              <div class="fc-pair">
                <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" [colors]="fcMint" enter [enterDelay]="0"
                  [title]="fcDir() === 'rtl' ? 'ގެއަށް ނަރުހެއް' : 'Nurse at home'"
                  [description]="fcDir() === 'rtl' ? 'ނަރުހަކު ގެއަށް އަންނާނެ.' : 'A nurse comes to you.'"
                  (action)="fcLast.set('Nurse at home')">
                  <hugeicons-icon feature-icon [icon]="icons.ambulance" [strokeWidth]="1.8" />
                </ui-feature-card>
                <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" [colors]="fcBlue" enter [enterDelay]="90"
                  [title]="fcDir() === 'rtl' ? 'ބޭސް' : 'Prescriptions'"
                  [description]="fcDir() === 'rtl' ? 'ބޭސް އޯޑަރ ކުރައްވާ.' : 'Order and refill your medicines.'"
                  (action)="fcLast.set('Prescriptions')">
                  <hugeicons-icon feature-icon [icon]="icons.medicine" [strokeWidth]="1.8" />
                </ui-feature-card>
              </div>
              <div class="fc-pair">
                <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" tone="accent" badgeTone="primary" enter [enterDelay]="180"
                  title="Book a clinic" description="An accent card with a primary badge." (action)="fcLast.set('Book a clinic')">
                  <hugeicons-icon feature-icon [icon]="icons.doctor" [strokeWidth]="1.8" />
                </ui-feature-card>
                <ui-feature-card size="sm" surface="tinted" radius="control" trailingArrow [descriptionLines]="2" tone="primary" badgeTone="accent" enter [enterDelay]="270"
                  title="Appointments" description="A primary card with an accent badge." (action)="fcLast.set('Appointments')">
                  <hugeicons-icon feature-icon [icon]="icons.calendar" [strokeWidth]="1.8" />
                </ui-feature-card>
              </div>
            </div>
          }
        </doc-demo>
      </doc-section>

      <doc-section name="Badge, chip, avatar" selector="ui-badge · ui-chip · ui-avatar · ui-avatar-group" [api]="badgeApi" [outputs]="chipOut"
        summary="Status, token and identity primitives. ui-badge holds a short label or count, or a bare dot; tier makes it a plan tier's metal, gold, platinum or premium, the same in every theme. In Dhivehi (lang=&quot;dv&quot;) or a right-to-left page a badge grows to fit Thaana marks below the line. A theme sizes the pill with --ui-badge-font-size, --ui-badge-height and --ui-badge-pad-inline (11px on 20 by default; atoll draws status pills Figtree 13 on 24). ui-chip can show a remove button; it only emits remove, so the host removes the chip. ui-avatar shows src, or initials from name when there is no image or it fails to load; tone puts the initials on the accent or primary fill (a resident, a staff member); sizes sm to xl (26 to 56px), or dimension for any pixel size (a profile photo). crop shows one box of the image, given as fractions (x, y, w, h, each 0 to 1), filling the circle, so a face from a photo needs no cropped file; cropPadding adds room around the box (0.25 of its size per side) and the box is kept inside the image. ui-avatar-group overlaps its avatars by --ui-avatar-overlap and rings them in --ui-avatar-ring.">
        <doc-demo code="<ui-badge tone=&quot;success&quot;>live</ui-badge>
<ui-badge tone=&quot;danger&quot; [dot]=&quot;true&quot; role=&quot;img&quot; aria-label=&quot;Offline&quot; />
<ui-badge tier=&quot;gold&quot;>Gold pass</ui-badge>
<ui-badge tier=&quot;platinum&quot;>Platinum pass</ui-badge>
<ui-badge tier=&quot;premium&quot;>Premium</ui-badge>
<ui-chip tone=&quot;primary&quot; [removable]=&quot;true&quot; label=&quot;angular&quot; (remove)=&quot;drop('angular')&quot;>angular</ui-chip>
<ui-avatar-group style=&quot;--ui-avatar-ring: var(--ui-color-surface)&quot;>
  <ui-avatar name=&quot;Ada Lovelace&quot; />
  <ui-avatar name=&quot;Grace Hopper&quot; src=&quot;/grace.jpg&quot; alt=&quot;Grace Hopper&quot; />
</ui-avatar-group>
<ui-avatar src=&quot;/photo.jpg&quot; alt=&quot;Aminath&quot; [crop]=&quot;{ x: 0.42, y: 0.18, w: 0.12, h: 0.2 }&quot; [dimension]=&quot;96&quot; />">
          <div class="row">
            <ui-badge>neutral</ui-badge><ui-badge tone="primary">primary</ui-badge><ui-badge tone="success">success</ui-badge>
            <ui-badge tone="warning">3</ui-badge><ui-badge tone="danger" [dot]="true" role="img" aria-label="Offline" />
            <ui-badge tone="media"><hugeicons-icon [icon]="playIcon" [size]="12" [strokeWidth]="2" />0:24</ui-badge>
          </div>
          <div class="row">
            <ui-badge appearance="soft">neutral soft</ui-badge>
            <ui-badge appearance="soft" tone="primary">primary soft</ui-badge>
            <ui-badge appearance="soft" tone="success">success soft</ui-badge>
            <ui-badge appearance="soft" tone="warning">warning soft</ui-badge>
            <ui-badge appearance="soft" tone="danger">danger soft</ui-badge>
          </div>
          <!-- 0.47.8: premium tiers, the same metal in every theme. -->
          <div class="row">
            <ui-badge tier="gold">Gold pass</ui-badge><ui-badge tier="platinum">Platinum pass</ui-badge><ui-badge tier="premium">Premium</ui-badge>
            <ui-badge tier="gold" [dot]="true" role="img" aria-label="Gold" /><ui-badge tier="platinum" [dot]="true" role="img" aria-label="Platinum" />
          </div>
          <!-- 0.46.1: Thaana's marks below the line stay inside the pill (lang="dv" or a right-to-left page). -->
          <div class="row thaana-pills" lang="dv" dir="rtl">
            <ui-badge tone="success">މިހާރު ހުޅުވާލާފައި</ui-badge><ui-badge tone="warning">ދުވަސް ޓީއްގައި ކުރީ</ui-badge><ui-badge>ބުރާސްފަތި</ui-badge>
            <ui-chip tone="primary">ޑޮކްޓަރު</ui-chip><ui-chip>ފާމަސީ ހުޅުވިފައި</ui-chip>
          </div>
          <div class="row">
            @for (t of tags(); track t) {
              <ui-chip tone="primary" [removable]="true" [label]="t" (remove)="dropTag(t)">{{ t }}</ui-chip>
            } @empty {
              <ui-text variant="caption">All chips removed. <button type="button" class="linkish" (click)="resetTags()">Reset</button></ui-text>
            }
            <ui-chip>neutral</ui-chip><ui-chip tone="success">success</ui-chip><ui-chip tone="warning">warning</ui-chip><ui-chip tone="danger">danger</ui-chip>
          </div>
          <div class="row">
            <ui-avatar name="Ada Lovelace" size="sm" /><ui-avatar name="Ada Lovelace" /><ui-avatar name="Ada Lovelace" size="lg" />
            <ui-avatar name="Ada Lovelace" size="xl" /><ui-avatar name="Aminath Hassan" [dimension]="96" />
            <ui-avatar name="Square Team" [square]="true" />
            <ui-avatar src="demo/sunset.jpg" alt="Whole photo" [dimension]="64" />
            <ui-avatar src="demo/sunset.jpg" alt="Cropped to a box" [crop]="cropBox" [dimension]="64" />
            <ui-avatar src="demo/sunset.jpg" alt="Cropped, no padding" [crop]="cropBox" [cropPadding]="0" [dimension]="64" />
            <ui-avatar name="Sara Hussain" tone="accent" />
            <ui-avatar name="Musa Rasheed" tone="primary" />
            <ui-avatar src="demo/sunset.jpg" alt="Cropped" [crop]="cropBox" size="sm" />
            <ui-avatar src="demo/sunset.jpg" alt="Cropped" [crop]="cropBox" size="xl" />
            <ui-avatar-group class="on-surface"><ui-avatar name="Ada Lovelace" /><ui-avatar name="Grace Hopper" /><ui-avatar name="Alan Turing" /></ui-avatar-group>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Store badge" anchor="store-badge" selector="ui-store-badge" [api]="storeBadgeApi"
        summary="Apple's official Download on the App Store badge as a link, artwork unaltered: black on light surfaces, white on dark ones. scheme auto follows the surrounding colour scheme. Apple asks for at least 40px height and clear space around it. There is no Play badge: Google Play isn't public for our apps yet.">
        <doc-demo code="<ui-store-badge href=&quot;https://apps.apple.com/us/app/invites-blog/id6829749209&quot; />
<ui-store-badge href=&quot;...&quot; scheme=&quot;dark&quot; [height]=&quot;56&quot; />">
          <div class="row">
            <ui-store-badge href="https://apps.apple.com/us/app/invites-blog/id6829749209" />
            <ui-store-badge href="https://apps.apple.com/us/app/invites-blog/id6829749209" [height]="56" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Description list" selector="ui-description-list" [api]="dlApi"
        summary="Term and detail pairs in a semantic dl. row puts each term beside its detail; stacked puts the term above, each pair a step apart, an ltr detail kept to the start of the line (the right in RTL). detailAlign=end puts a row's detail at the end so amounts line up (a fee table). total on an item draws it as the sum of the rows above: term and detail in bold over a heavier rule."
        [shapes]="'interface UiDescriptionItem { term: string; detail: string; ltr?: boolean; action?: { label?: string; href?: string }; total?: boolean; }'">
        <doc-demo code="<ui-description-list [items]=&quot;items&quot; layout=&quot;row&quot; />
<ui-description-list [items]=&quot;items&quot; layout=&quot;stacked&quot; />
<ui-description-list [items]=&quot;fees&quot; [ruled]=&quot;true&quot; detailAlign=&quot;end&quot; />">
          <div class="cols2">
            <ui-description-list [items]="details" />
            <ui-description-list [items]="details" layout="stacked" />
          </div>
          <ui-description-list [items]="feeRows" [ruled]="true" detailAlign="end" />
        </doc-demo>
      </doc-section>

      <doc-section name="Check your answers, LTR and dates" selector="ui-description-list (action, ruled) · [uiLtr] · uiDate" [api]="checkApi"
        summary="A ruled description list whose rows end in a Change action (a link with href, else a button that emits (action)); its accessible name adds the term. ltr on an item isolates references and amounts. The uiLtr directive does the same anywhere in RTL text; the uiDate pipe writes a date with the library month names (Dhivehi included) and follows a language switch.">
        <doc-demo code='<ui-description-list [ruled]="true" [items]="answers" (action)="goBack($event)" />
<p>Reference <span uiLtr>LR-2026-0042</span>, due {{ "2026-12-31" | uiDate }}</p>'>
          <div class="demo-stack">
            <ui-description-list [ruled]="true" [items]="checkAnswers" (action)="checkChanged.set($event.term)" />
            <p>Last change asked for: {{ checkChanged() || 'none' }}</p>
            <p dir="rtl">ރިފަރެންސް <span uiLtr>LR-2026-0042</span> · {{ '2026-12-31' | uiDate }}</p>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="People, steps, dates and numbers" selector="ui-person-card · ui-step-cards · ui-step-card · ui-date-tile · ui-contact-list · ui-figure-row variant=inline" [api]="civicApi"
        summary='Pieces of a public body&apos;s pages. ui-person-card: a member (portrait or a placeholder until a photo exists, role in small capitals, name as the heading, office line) with [person-actions] at the bottom, lined up across a row. ui-step-cards: an ordered row of ui-step-card (number in a filled circle, a tag naming who handles the step, title, text, [step-actions] at the bottom), 1 / 2 / 3 / columns across at 0 / 600 / 900 / 1100px. ui-date-tile: a date as a month over a large day (decorative unless label is given). ui-contact-list: key numbers as left-to-right tel: links; inside a dark ui-theme-provider it is the dark "In an emergency" box. ui-figure-row variant="inline": a few figures side by side from the start edge, without hairlines; valueTone="portal" colours a number with --ui-portal-color.'>
        <doc-demo code='<ui-person-card role="Councillor · North ward" name="A. Name" place="North ward office">
  <ui-link person-actions href="/contact">Get in touch</ui-link>
</ui-person-card>
<ui-person-card layout="row" role="Councillor · North ward" name="A. Name" place="North ward office" />
<ui-step-cards><ui-step-card [number]="1" title="Find a plot" tag="City council">…</ui-step-card></ui-step-cards>
<ui-date-tile date="2026-12-20" />
<ui-contact-list heading="In an emergency" [items]="numbers" />
<ui-figure-row variant="inline"><ui-figure value="12" label="days left" valueTone="portal" /></ui-figure-row>'>
          <div class="demo-stack">
            <div class="people-grid">
              <ui-person-card role="Deputy mayor · City-wide" name="Name to be added" place="City hall"><a person-actions href="/data">Get in touch</a></ui-person-card>
              <ui-person-card role="Councillor · North ward" name="Name to be added" place="North ward office"><a person-actions href="/data">Get in touch</a></ui-person-card>
              <ui-person-card role="Councillor · Harbour and old town" name="Name to be added" place="Harbour ward office, beside the market"><a person-actions href="/data">Get in touch</a></ui-person-card>
            </div>
            <div class="people-grid">
              <ui-person-card layout="row" role="Deputy mayor · City-wide" name="Name to be added" place="City hall" />
              <ui-person-card layout="row" role="Councillor · North ward" name="Name to be added" place="North ward office" />
            </div>
            <ui-step-cards label="Open a guesthouse" [columns]="4">
              <ui-step-card [number]="1" title="Find a plot" tag="City council"><p>Your land must be marked for a guesthouse in the land use plan.</p><a step-actions href="/data">See the plots</a></ui-step-card>
              <ui-step-card [number]="2" title="Get the land-use letter" tag="City council"><p>We confirm the plot is marked for a guesthouse.</p><a step-actions href="/data">Request the letter</a></ui-step-card>
              <ui-step-card [number]="3" title="Register the business" tag="Ministry" tagTone="info"><p>Apply for an operating licence on the national portal.</p></ui-step-card>
              <ui-step-card [number]="4" title="Register for tax" tag="Tax office" tagTone="success"><p>Register from the date of your licence.</p></ui-step-card>
            </ui-step-cards>
            <div class="civic-row">
              <div class="meeting"><ui-date-tile date="2026-12-20" /><div><b>Next public meeting</b><p>Sunday 20 December 2026, 10:00, City hall</p></div></div>
              <ui-theme-provider theme="dark"><ui-card><ui-contact-list heading="In an emergency" [items]="emergencyNumbers" /></ui-card></ui-theme-provider>
              <ui-figure-row variant="inline" label="This consultation">
                <ui-figure value="12" label="days left" valueTone="primary" />
                <ui-figure value="1,284" label="responses so far" />
              </ui-figure-row>
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Deadline list" selector="ui-deadline-list · ui-deadline-row" [api]="deadlineApi"
        summary='Notices with a closing date (vacancies, tenders, calls for bids): a type label in its tone, the title, a meta line, the date it was published, an amount, and the closing date with the days left, worked out from closes and today ("2 days left", "1 day left", "Closes today", "Closed"). Within soonDays the countdown turns the danger colour; closed rows are muted. Dates and words follow the language (Dhivehi month names included). layout="expand" opens a row in place (a native disclosure; [(open)] to open one from the address) to show its details and actions; layout="link" makes each row one link, in columns from 768px, for a short list on a home page.'>
        <doc-demo code='<ui-deadline-list label="Open notices">
  <ui-deadline-row type="Job" title="Civil engineer" meta="Planning section · JOB-2026-41"
    closes="2026-12-22" published="2026-12-03" amount="18,500 a month">
    <p>What the job is…</p>
    <ui-button href="/jobs/41/apply">Apply online</ui-button>
  </ui-deadline-row>
</ui-deadline-list>'>
          <div class="demo-stack">
            <ui-deadline-list label="Open notices">
              <ui-deadline-row type="Job" title="Civil engineer" meta="Planning section · JOB-2026-41" closes="2026-12-22" published="2026-12-03"
                amount="18,500 a month" today="2026-12-20" [open]="true">
                <p class="deadline-body">Designs and supervises roads, drainage and coastal works. A degree in civil engineering and three years of site work.</p>
                <ui-button size="sm" href="/data">Apply online</ui-button>
              </ui-deadline-row>
              <ui-deadline-row type="Tender" typeTone="warning" title="Supply of streetlight fittings" meta="Goods contract · TDR-2026-121" closes="2027-01-08"
                published="2026-12-09" today="2026-12-20">
                <p class="deadline-body">420 LED fittings with poles and brackets. Sealed bids by the closing date.</p>
              </ui-deadline-row>
              <ui-deadline-row type="Lease" typeTone="success" title="Kiosk spaces in the beach park" meta="4 kiosks · IFB-2026-11" closes="2026-12-01"
                published="2026-11-10" today="2026-12-20" />
            </ui-deadline-list>
            <ui-deadline-list label="Latest notices">
              <ui-deadline-row layout="link" href="/data" type="Job" title="Customer service officer" meta="Town office" amountLabel="Salary" amount="9,800 a month"
                closes="2026-12-28" published="2026-12-06" today="2026-12-20" />
              <ui-deadline-row layout="link" href="/data" type="Tender" typeTone="warning" title="Road resurfacing" meta="Works contract · 3.2 km" amountLabel="Bid security" amount="8,000"
                closes="2026-12-20" published="2026-12-01" today="2026-12-20" />
            </ui-deadline-list>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Directory: link rows, topic filter & facts" selector="ui-link-rows · ui-link-row · ui-meta-line · ui-topic-filter · ui-facts" [api]="dirApi"
        summary="ui-link-row: one directory entry as a single link (title, summary, meta items with a portal dot or icon, LTR-isolated fee) with a chevron that points the reading way; rows sit in ui-link-rows (role list). ui-topic-filter: one topic choice shown as swipeable chips on phones and a side list with counts from 1024px; the hidden look is display none, so it is never in the tab order twice. ui-facts: a description list of key facts, stacked on phones and 4 (or 2) across from 768px. ui-meta-line: the row's meta line on its own (e.g. the portal under a service page's lead).">
        <doc-demo code='<ui-topic-filter [topics]="topics" [total]="18" allLabel="All services" [(value)]="topic" />
<ui-link-rows label="Services">
  <ui-link-row title="Building permit" summary="Permission to build or extend." href="/permit"
    [meta]="[{ label: &quot;Harbourside Connect&quot;, dot: &quot;var(--ui-color-primary)&quot; }, { label: &quot;MVR 250&quot;, ltr: true }]" />
</ui-link-rows>
<ui-facts [items]="facts" />'>
          <div class="demo-stack">
            <ui-topic-filter [topics]="dirTopics" [total]="18" allLabel="All services" [(value)]="dirTopic" />
            <p>Chosen topic: {{ dirTopic() || 'all' }}</p>
            <ui-link-rows label="Services">
              @for (row of dirRows; track row.title) {
                <ui-link-row [title]="row.title" [summary]="row.summary" href="#" [meta]="row.meta" />
              }
            </ui-link-rows>
            <ui-facts [items]="dirFacts" />
            <ui-facts [items]="dirFacts" [columns]="2" />
          </div>
        </doc-demo>
        <doc-demo code='<ui-meta-line [items]="[{ label: &apos;ConnectAddu&apos;, dot: &apos;var(--ui-color-primary)&apos; }, { label: &apos;MVR 150&apos;, ltr: true }]" />'>
          <ui-meta-line [items]="metaLine" />
        </doc-demo>
      </doc-section>

      <doc-section name="Chat bubble" anchor="chat-bubble" selector="ui-chat-bubble" [api]="bubbleApi"
        summary="From @zouriel/ui/chat-bubble. One message in a conversation. Your own (mine) sit at the inline end in the primary colour, the other side's at the inline start on the raised surface; in RTL they swap, unless mineSide is right (0.46.3), which keeps yours on the right in both directions. meta is a small line under the text (the time, read status). The corner nearest the speaker is tucked in. Put them in a column and they align themselves: each takes the whole row whatever the column aligns (start, end, center, stretch), so text wraps at 80% of it, between words; a long URL breaks only where it would overflow.">
        <doc-demo code="<ui-chat-bubble meta=&quot;09:40&quot;>Hello, I'm on my way to you.</ui-chat-bubble>
<ui-chat-bubble [mine]=&quot;true&quot; meta=&quot;09:41 · Read&quot;>Thank you! The gate code is 2468.</ui-chat-bubble>">
          <div class="chat">
            <ui-chat-bubble meta="09:40">Hello, I'm on my way to you.</ui-chat-bubble>
            <ui-chat-bubble [mine]="true" meta="09:41 · Read">Thank you! The gate code is 2468.</ui-chat-bubble>
            <ui-chat-bubble meta="09:43">Arriving in about ten minutes. Is there parking nearby?</ui-chat-bubble>
          </div>
          <div class="chat" dir="rtl">
            <ui-chat-bubble meta="09:40">އައްސަލާމު ޢަލައިކުމް</ui-chat-bubble>
            <ui-chat-bubble [mine]="true" meta="09:41">ޝުކުރިއްޔާ</ui-chat-bubble>
          </div>
        </doc-demo>
        <doc-demo code="<ui-chat-bubble [mine]=&quot;true&quot; mineSide=&quot;right&quot; meta=&quot;09:41&quot;>ޝުކުރިއްޔާ</ui-chat-bubble>

// or once for the app
provideUiConfig({ chatMineSide: 'right' })">
          <div class="row fc-controls">
            <ui-segmented size="sm" label="Your messages" [options]="bubbleSides" [value]="bubbleSide()" (valueChange)="bubbleSide.set($any($event))" />
            <ui-segmented size="sm" label="Direction" [options]="fcDirs" [value]="bubbleDir()" (valueChange)="bubbleDir.set($any($event))" />
          </div>
          <div class="chat chat-side" [attr.dir]="bubbleDir()">
            <ui-chat-bubble [mineSide]="bubbleSide()" meta="09:40">އައްސަލާމު ޢަލައިކުމް، ދަނޑިވަޅެއް ބޭނުންތަ؟</ui-chat-bubble>
            <ui-chat-bubble [mine]="true" [mineSide]="bubbleSide()" meta="09:41">ޝުކުރިއްޔާ، މެންދުރު ފަހުން</ui-chat-bubble>
            <ui-chat-bubble [mine]="true" [mineSide]="bubbleSide()" meta="09:41">Is 3 pm okay?</ui-chat-bubble>
            <ui-chat-bubble [mineSide]="bubbleSide()" meta="09:42">Yes, see you at 3.</ui-chat-bubble>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Chat widget" anchor="chat-widget" selector="ui-chat-widget" [api]="chatWidgetApi" [outputs]="chatWidgetOut"
        summary="From @zouriel/ui/chat-widget. Corner launcher (floating, hover pill, or draggable head) that opens a chat panel with header, optional notice line, auto-scrolling message log, quick-actions slot (ui-chat-actions), typing indicator (ui-chat-typing), citation chips (ui-chat-source), and multiline composer (ui-chat-composer). While the launcher shows it sets --ui-chat-clearance on the page root: pad the page's main content and footer with padding-block-end: var(--ui-chat-clearance) so nothing ends up under it; bottom toast stacks already sit above it. The log fades at an edge with more messages past it and follows a long reply to its end. The draggable head measures the window again whenever the page changes size, so a phone page that was laid out wider at first never leaves it off screen. Its resting side is logical: position end rests it on the left in a right-to-left page (Dhivehi, Arabic). On phones it slides off its side while the page scrolls down and comes back on scrolling up or at the end, like the floating bubble.">
        <doc-demo code="<ui-chat-widget [(open)]=&quot;open&quot; title=&quot;City Assistant&quot; notice=&quot;Answers come from an AI and cite their source.&quot;>
  <ui-chat-bubble>Hello! <ui-chat-source label=&quot;Guide&quot; href=&quot;#&quot; /></ui-chat-bubble>
  <div chat-quick-actions><ui-chat-actions [actions]=&quot;actions&quot; (pick)=&quot;onPick($event)&quot; /></div>
  <div chat-footer><ui-chat-composer (send)=&quot;onSend($event)&quot; /></div>
</ui-chat-widget>

<!-- More tabs beside the chat (0.145.0) -->
<ui-chat-widget [(open)]=&quot;open&quot; [(tab)]=&quot;tab&quot; chatLabel=&quot;Chat&quot;>
  …the chat, as above…
  <ui-chat-panel value=&quot;pictures&quot; label=&quot;Pictures&quot; [badge]=&quot;2&quot; badgeLabel=&quot;2 new&quot; [busy]=&quot;drawing()&quot;>
    Anything, scrolling by itself
    <div panel-footer>Stays below it</div>
  </ui-chat-panel>
</ui-chat-widget>

<!-- The last message beside the closed bubble, then the badge -->
<ui-chat-widget [unread]=&quot;unread()&quot; [preview]=&quot;last()?.text ?? null&quot; [previewId]=&quot;last()?.id ?? null&quot; />">
          <div class="row fc-controls">
            <ui-segmented size="sm" label="Launcher mode" [options]="launcherModes" [value]="widgetLauncher()" (valueChange)="widgetLauncher.set($any($event))" />
            <ui-button size="sm" variant="outline" (click)="widgetOpen.set(!widgetOpen())">{{ widgetOpen() ? 'Close' : 'Open' }} widget</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetBusy.set(!widgetBusy())">{{ widgetBusy() ? 'Stop working' : 'Show it working' }}</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetPictures.set(!widgetPictures())">{{ widgetPictures() ? 'Take the tab out' : 'Add a Pictures tab' }}</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetSmall.set(!widgetSmall())">{{ widgetSmall() ? 'Usual size and place' : 'Small, 96px up' }}</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetAtStart.set(!widgetAtStart())">{{ widgetAtStart() ? 'Dock at the end' : 'Dock at the start' }}</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetMessage(false)">A new message</ui-button>
            <ui-button size="sm" variant="outline" (click)="widgetMessage(true)">A long message</ui-button>
          </div>
          <div class="chat">
            <ui-chat-bubble>
              You can apply online before 1 December 2026.
              <div><ui-chat-source label="HR-REQ-2026-0014" href="#chat-widget" /> <ui-chat-source label="Application guide" /></div>
            </ui-chat-bubble>
            <ui-chat-actions [actions]="widgetActions" (pick)="widgetLastAction.set($event)" />
            <ui-chat-typing />
            <ui-chat-composer [attach]="true" (send)="widgetLastAction.set($event)" />
          </div>
          <ui-chat-widget
            [(open)]="widgetOpen"
            [(tab)]="widgetTab"
            [launcher]="widgetLauncher()"
            [busy]="widgetBusy()"
            [size]="widgetSmall() ? 'sm' : 'md'"
            [insets]="widgetSmall() ? widgetRaised : widgetUsual"
            [unread]="widgetUnread()"
            [position]="widgetAtStart() ? 'start' : 'end'"
            [preview]="widgetPreview()"
            [previewId]="widgetPreviewId()"
            title="City Assistant"
            subtitle="AI · Usually replies instantly"
            notice="Answers come from an AI and cite their source."
            teaser="Hi! Ask me about Council services."
          >
            <ui-chat-bubble>Hello! How can I help today?</ui-chat-bubble>
            <div chat-quick-actions><ui-chat-actions [actions]="widgetActions" (pick)="widgetLastAction.set($event)" /></div>
            <div chat-footer><ui-chat-composer [attach]="true" (send)="widgetLastAction.set($event)" /></div>
            @if (widgetPictures()) {
              <ui-chat-panel value="pictures" label="Pictures" [badge]="2" badgeLabel="2 new" [busy]="widgetBusy()">
                <ui-list>
                  @for (photo of widgetPhotos; track photo) {
                    <ui-list-item>{{ photo }}</ui-list-item>
                  }
                </ui-list>
                <div panel-footer><ui-input placeholder="Describe a picture" ariaLabel="Describe a picture" /></div>
              </ui-chat-panel>
            }
          </ui-chat-widget>
        </doc-demo>
      </doc-section>

      <doc-section name="Timeline" selector="ui-timeline" [api]="timelineApi"
        summary="Vertical sequence of events in an ordered list, joined by a connector line. Each event shows a tone-coloured dot, or a marker holding its icon when icon is set (a HugeIcons icon or a short string such as a step number). Markers are decorative; the title and description carry the meaning. eyebrow puts a short line such as a year above the title (primary colour, kept left-to-right). In a flow, give items a state: done (as without one), current (aria-current=&quot;step&quot; and a halo) or upcoming (muted, with a hollow dot). size=lg is for a few big numbered steps that carry a page section."
        [shapes]="TIMELINE">
        <doc-demo code="<ui-timeline [items]=&quot;events&quot; />

events: UiTimelineItem[] = [
  { title: 'Created', meta: 'Mon', icon: Flag01Icon },
  { title: 'Shipped', meta: 'Wed', tone: 'success', icon: CheckmarkCircle02Icon },
];">
          <div class="cols2">
            <ui-timeline [items]="timeline" />
            <ui-timeline [items]="timelineIcons" />
            <ui-timeline [items]="timelineFlow" />
            <ui-timeline [items]="timelineHistory" />
          </div>
        </doc-demo>
        <doc-demo code="<ui-timeline size=&quot;lg&quot; [items]=&quot;steps&quot; />">
          <ui-timeline size="lg" [items]="timelineSteps" />
        </doc-demo>
      </doc-section>

      <doc-section name="Code block" selector="ui-code-block" [api]="codeApi"
        summary="Monospace code panel with a language label and a copy button. The button says Copied when the clipboard took the text and Copy failed when the browser refused (for example on a page not served over HTTPS), announced politely to screen readers. Long lines scroll sideways.">
        <doc-demo code="<ui-code-block language=&quot;ts&quot; [code]=&quot;source&quot; />">
          <ui-code-block language="ts" [code]="sample" />
        </doc-demo>
      </doc-section>

      <doc-section name="Cover cards" anchor="cover-cards" selector="ui-cover-card · ui-cover-grid" [api]="coverApi" [outputs]="coverOut"
        summary="An upright cover with words under it (0.149.0): a story, a book, a print. The cover and title are one link and the creator a second; a [cover-action] button sits on the cover and never opens the card. The title stops at two lines. With no picture, or one that fails, the cover is a gradient of its colors. ui-cover-grid lays them out in columns of at least min pixels, and always two on a phone.">
        <doc-demo lang="html" [code]="COVER_CODE">
          <ui-cover-grid>
            @for (s of stories; track s.title) {
              <ui-cover-card [title]="s.title" [src]="s.src" [alt]="s.alt" href="data#cover-cards" [creator]="s.creator" creatorHref="data#cover-cards"
                [meta]="s.meta" [badge]="s.badge" [progress]="s.progress" [colors]="s.colors">
                <ui-icon-button cover-action variant="secondary" size="sm" [label]="(saved().has(s.title) ? 'Unsave ' : 'Save ') + s.title" (click)="toggleSaved(s.title)">
                  <hugeicons-icon [icon]="saveIcon" [size]="16" [strokeWidth]="saved().has(s.title) ? 2.6 : 1.8" />
                </ui-icon-button>
              </ui-cover-card>
            }
            <ui-cover-card title="Loading" loading />
          </ui-cover-grid>
        </doc-demo>
      </doc-section>

      <doc-section name="Comment thread" anchor="comment-thread" selector="ui-comment-thread" [api]="commentApi" [outputs]="commentOut" [shapes]="commentShapes"
        summary="Comments with one level of replies and a box to write one (0.149.0). Text is plain text with line breaks kept; times arrive formatted. The app saves on (post) and then calls clear(), so nothing typed is lost when saving fails. With canWrite false the box and Reply give way to the [thread-signed-out] slot. Ctrl or Cmd + Enter posts.">
        <doc-demo lang="html" [code]="COMMENT_CODE">
          <div class="block-host"><ui-button variant="outline" size="sm" (click)="signedIn.set(!signedIn())">{{ signedIn() ? 'Show signed out' : 'Show signed in' }}</ui-button></div>
          <ui-comment-thread #thread [comments]="comments()" [canWrite]="signedIn()" [me]="{ name: 'Sam Rivers' }" [hasMore]="true"
            (post)="addComment($event); thread.clear()" (like)="likeComment($event)">
            <p thread-signed-out class="note">Sign in to join in.</p>
          </ui-comment-thread>
        </doc-demo>
      </doc-section>
    </doc-page>
  `,
  styles: `
    .people-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: var(--ui-space-3); }
    .civic-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--ui-space-5); align-items: start; }
    .meeting { display: flex; gap: var(--ui-space-3); align-items: center; }
    .meeting p { margin: var(--ui-space-1) 0 0; color: var(--ui-color-text-secondary); }
    .deadline-body { margin: 0 0 var(--ui-space-3); color: var(--ui-color-text-secondary); }
    .demo-stack { display: flex; flex-direction: column; gap: var(--ui-space-6); }
    .task-demo { display: grid; gap: var(--ui-space-5); }
    .pill-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-3); }
    .layers-demo { max-width: 320px; padding: var(--ui-space-2); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); margin-bottom: var(--ui-space-2); }
    .chat { display: flex; flex-direction: column; gap: var(--ui-space-2); max-width: 420px; margin-bottom: var(--ui-space-4); }
    .row { display: flex; flex-wrap: wrap; gap: var(--ui-space-3); align-items: center; }
    .cc-demos { display: grid; gap: var(--ui-space-4); max-width: 560px; }
    .cc-demos ui-card ui-text { display: block; margin-bottom: var(--ui-space-2); }
    .cc-narrow { max-width: 320px; }
    .cc-phone { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ui-space-2); max-width: 350px; }
    .cc-tiny { max-width: 220px; }
    .cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ui-space-6); }
    .cols3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--ui-space-3); }
    .glass-backdrop-demo { min-height: 250px; padding: var(--ui-space-6); border-radius: var(--ui-radius-lg); margin-bottom: var(--ui-space-3); }
    .glass-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ui-space-4); max-width: 560px; margin: auto; }
    @media (max-width: 640px) { .glass-backdrop-demo { padding: var(--ui-space-3); } .glass-grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .cols2 { grid-template-columns: 1fr; }
      /* Phones: the card takes the full row and the two stat tiles share the next one. */
      .cols3 { grid-template-columns: 1fr 1fr; } .cols3 > ui-card { grid-column: 1 / -1; } }
    /* The demo sits on a surface, so ring the stacked avatars in that colour. */
    .on-surface { --ui-avatar-ring: var(--ui-color-surface); }
    .fc-controls { margin-bottom: var(--ui-space-3); }
    .fc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--ui-space-4); }
    .fc-grid.wide { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
    @media (max-width: 640px) { .fc-grid, .fc-grid.wide { grid-template-columns: 1fr; } }
    /* The start-screen pair: two tiles exactly the field's width, equal heights. */
    .fc-start { display: flex; flex-direction: column; gap: var(--ui-space-3); max-width: 640px; }
    .fc-pair { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ui-space-3); }
    .fc-last { margin: var(--ui-space-3) 0 0; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .linkish { background: none; border: none; padding: 0; font: inherit; color: var(--ui-color-primary); text-decoration: underline; cursor: pointer; border-radius: var(--ui-radius-xs); }
    .linkish:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
  `,
})
export class DataPage {
  protected readonly saveIcon = FavouriteIcon;
  protected readonly saved = signal(new Set<string>());
  protected toggleSaved(title: string): void {
    this.saved.update((s) => { const next = new Set(s); if (!next.delete(title)) next.add(title); return next; });
  }
  protected readonly stories = [
    { title: 'The Tide Keeper', src: 'demo/sunset.jpg', alt: 'A sunset over water', creator: 'Mira Sol', meta: ['12 chapters', '3.4K reads'], badge: 'New', progress: 40, colors: ['#3a1d8f', '#ff4f8b'] },
    { title: 'A very long title about a lighthouse, a ferry and everything that happened between them', src: null, alt: '', creator: 'Ana Reyes', meta: ['1 chapter'], badge: null, progress: null, colors: ['#24124f', '#7a3cff'] },
    { title: 'Paper Moon', src: null, alt: '', creator: null, meta: [], badge: 'Finished', progress: 100, colors: ['#ff4f8b', '#ffb21c'] },
  ];
  protected readonly COVER_CODE = `<ui-cover-grid [min]="160">
  <ui-cover-card title="The Tide Keeper" [src]="cover" href="/s/tide-keeper" creator="Mira Sol" creatorHref="/u/mira"
    [meta]="['12 chapters', '3.4K reads']" badge="New" [progress]="40" [colors]="['#3a1d8f', '#ff4f8b']">
    <ui-icon-button cover-action label="Save">…</ui-icon-button>
  </ui-cover-card>
</ui-cover-grid>`;
  protected readonly coverApi: ApiRow[] = [
    { name: 'title', type: 'string (required)', default: '—', desc: 'Stops at two lines.' },
    { name: 'src / alt', type: 'string | null / string', default: "null / ''", desc: 'The cover picture.' },
    { name: 'href / target', type: 'string | null', default: 'null', desc: 'Makes the cover and title one link; internal links go through UI_LINK_NAVIGATOR.' },
    { name: 'ratio', type: 'number', default: '2/3', desc: 'Width over height of the cover.' },
    { name: 'creator / creatorHref / creatorAvatar', type: 'string | null', default: 'null', desc: 'The second line, with a link of its own.' },
    { name: 'meta', type: 'string[]', default: '[]', desc: 'Short facts, joined by a dot.' },
    { name: 'badge / badgeTone', type: 'string | null / UiBadgeTone', default: "null / 'media'", desc: 'A word on the cover.' },
    { name: 'progress', type: 'number | null', default: 'null', desc: '0 to 100: a thin bar at the foot of the cover.' },
    { name: 'colors', type: 'string[] | null', default: 'null', desc: 'The gradient when there is no picture.' },
    { name: 'loading', type: 'boolean', default: 'false', desc: 'A skeleton.' },
    { name: 'ui-cover-grid: min / gap', type: 'number / space step', default: '160 / 4', desc: 'Narrowest column in pixels (never fewer than two columns) and the gap.' },
  ];
  protected readonly coverOut: ApiRow[] = [{ name: 'activate', type: 'void', default: '—', desc: 'Without an href, the card was pressed.' }];

  protected readonly signedIn = signal(true);
  protected readonly comments = signal<UiComment[]>([
    { id: 'c1', author: 'Mira Sol', badge: 'Author', text: 'Thank you for reading.\nThe next chapter is out on Friday.', time: '2h', likes: 12,
      replies: [{ id: 'r1', author: 'Ana Reyes', text: 'Cannot wait!', time: '1h', likes: 2, liked: true }], moreReplies: 3 },
    { id: 'c2', author: 'Tom Baker', text: 'The ferry scene was my favourite.', time: '5h', mine: true, actions: [{ id: 'edit', label: 'Edit' }, { id: 'delete', label: 'Delete', danger: true }] },
  ]);
  private posted = 0;
  protected addComment(p: { text: string; replyTo: string | null }): void {
    const comment: UiComment = { id: `new-${++this.posted}`, author: 'Sam Rivers', text: p.text, time: 'now', mine: true };
    this.comments.update((list) => p.replyTo === null ? [comment, ...list] : list.map((c) => c.id === p.replyTo ? { ...c, replies: [...(c.replies ?? []), comment] } : c));
  }
  protected likeComment(id: string): void {
    const flip = (c: UiComment): UiComment => c.id === id ? { ...c, liked: !c.liked, likes: (c.likes ?? 0) + (c.liked ? -1 : 1) } : { ...c, replies: c.replies?.map(flip) };
    this.comments.update((list) => list.map(flip));
  }
  protected readonly COMMENT_CODE = `<ui-comment-thread #thread [comments]="comments" [canWrite]="signedIn" [me]="me" [busy]="saving" [hasMore]="more"
  (post)="save($event).then(() => thread.clear())" (like)="like($event)" (action)="run($event)" (more)="next()" (moreReplies)="open($event)">
  <p thread-signed-out>Sign in to join in.</p>
</ui-comment-thread>`;
  protected readonly commentShapes = `interface UiComment {
  id: string; author: string; authorHref?: string; avatar?: string; text: string; time: string;
  likes?: number; liked?: boolean; mine?: boolean; badge?: string;
  actions?: { id: string; label: string; danger?: boolean }[];
  replies?: UiComment[]; moreReplies?: number;
}`;
  protected readonly commentApi: ApiRow[] = [
    { name: 'comments', type: 'UiComment[]', default: '[]', desc: 'Top-level comments, each with one level of replies.' },
    { name: 'canWrite', type: 'boolean', default: 'true', desc: 'False swaps the box for [thread-signed-out] and hides Reply.' },
    { name: 'me', type: '{ name, avatar? } | null', default: 'null', desc: 'The avatar beside the box.' },
    { name: 'maxLength', type: 'number', default: '1000', desc: 'A count shows from 80%.' },
    { name: 'placeholder / emptyText', type: 'string | null', default: 'null', desc: 'Replace the default words.' },
    { name: 'busy / loading / hasMore', type: 'boolean', default: 'false', desc: 'Posting; loading comments; more to load.' },
  ];
  protected readonly commentOut: ApiRow[] = [
    { name: 'post', type: '{ text, replyTo: string | null }', default: '—', desc: 'Call clear() once it is saved.' },
    { name: 'like', type: 'string', default: '—', desc: 'The comment id.' },
    { name: 'action', type: '{ id, action }', default: '—', desc: 'A menu choice.' },
    { name: 'more / moreReplies', type: 'void / string', default: '—', desc: 'Load more comments, or a comment’s replies.' },
  ];
  protected readonly bell = Notification01Icon;
  protected readonly icons = { money: Money03Icon, users: UserGroupIcon, doctor: StethoscopeIcon, ambulance: AmbulanceIcon, medicine: Medicine01Icon, calendar: Calendar03Icon };
  protected readonly fcLayout = signal<UiFeatureLayout>('vertical');
  protected readonly fcSize = signal<UiFeatureSize>('md');
  protected readonly fcDir = signal<'ltr' | 'rtl'>('ltr');
  protected readonly fcDirs = [{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }];
  protected readonly bubbleSides = [{ value: 'end', label: 'Inline end' }, { value: 'right', label: 'Right' }];
  protected readonly bubbleSide = signal<'end' | 'right'>('right');
  protected readonly bubbleDir = signal<'ltr' | 'rtl'>('rtl');
  protected readonly fcLast = signal('');
  protected readonly fcMint = { surface: '#E1F4EF', accent: '#4B8791' };
  protected readonly fcBlue = { surface: '#E5F0FA', accent: '#4B8791' };
  protected readonly fcRun = signal(0);
  protected readonly fcLayouts = [{ value: 'vertical', label: 'Vertical' }, { value: 'horizontal', label: 'Horizontal' }];
  protected readonly fcSizes = [{ value: 'md', label: 'md' }, { value: 'lg', label: 'lg' }];
  protected readonly featureApi: ApiRow[] = [
    { name: 'title', type: 'string (required)', default: '—', desc: 'The heading.' },
    { name: 'description', type: 'string', default: "''", desc: 'Text under the title; also describes the action to screen readers.' },
    { name: 'eyebrow', type: 'string', default: "''", desc: 'A short tag above the title.' },
    { name: 'actionLabel', type: 'string', default: "''", desc: 'The action\'s words. With it (or href) the whole card is clickable.' },
    { name: 'href / target', type: 'string', default: '—', desc: 'Makes the action a link. With href and no actionLabel, the title is the link.' },
    { name: 'tone', type: "'primary' | 'accent' | 'brand' | 'neutral'", default: "'primary'", desc: 'Badge tint and surface treatment.' },
    { name: 'layout', type: "'vertical' | 'horizontal'", default: "'vertical'", desc: 'Badge above the text, or beside it at the start.' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", desc: 'Padding 16 / 24 / 32, badge 40 / 48 / 56. sm is the compact tile: 20px icon, body-strong title, small description, tighter gaps.' },
    { name: 'surface', type: "'default' | 'tinted'", default: "'default'", desc: 'tinted: a soft wash in the tone (8%), no border, shadow only on hover; muted and primary words deepened to stay AA on the wash. Ignores glass.' },
    { name: 'trailingArrow', type: 'boolean', default: 'false', desc: 'Without actionLabel, the whole card is one button (a link with href) named "title, description", with a small arrow that flips in RTL: at the end of the badge row in the vertical layout, at the end of the title row when horizontal or without an icon. Ignored when actionLabel is set.' },
    { name: 'descriptionLines', type: 'number', default: '0', desc: 'Clamp the description to this many lines with an ellipsis; 0 shows it all.' },
    { name: 'disabled', type: 'boolean', default: 'false', desc: 'Dimmed; the action does nothing and (action) is not emitted.' },
    { name: 'headingLevel', type: 'number', default: '3', desc: 'The title\'s aria-level.' },
    { name: 'glass', type: 'boolean', default: 'UiConfig', desc: 'Translucent surface.' },
    { name: 'radius', type: "boolean | 'control'", default: 'UiConfig', desc: "Corners: true the card radius (--ui-radius-lg), false square, 'control' an input's radius (--ui-radius), so a tile matches the field above it; square when UiConfig.radius is off, like the input." },
    { name: 'badgeTone', type: "'primary' | 'accent' | 'brand' | 'neutral'", default: 'tone', desc: 'The badge\'s own tone (its tint and icon colour), e.g. an accent card with a primary badge. Icon 3:1 on its badge in every theme.' },
    { name: 'colors', type: 'UiFeatureCardColors | null', default: 'null', desc: "The app's own { surface, accent, surfaceDark?, accentDark? } (hex or rgb strings). surface is the card's background (no border at rest); accent is the badge tint (14%), icon, arrow and hover/focus border; action words and eyebrow use the accent deepened to 4.5:1. Title and description keep the theme's text colours. On a dark theme, left-out dark colours are derived: the accent 18% into the theme surface, and the accent lightened until 4.5:1. Invalid strings fall back to the tone (with a dev-mode warning). Wins over tone and badgeTone. Dark or light follows the theme in effect at the card from the first frame, including a stylesheet that loads late, a class or style theme and prefers-color-scheme (0.40.2)." },
    { name: 'enter / enterDelay', type: 'boolean / number (ms)', default: 'false / 0', desc: 'A short entrance (fade and an 8px rise, --ui-motion-slow, decelerate) once, when the card first appears, after enterDelay ms (stagger cards with it). Off under reduced motion.' },
    { name: '(action)', type: 'MouseEvent', default: '—', desc: 'The card was activated.' },
    { name: '[feature-icon]', type: 'slot', default: '—', desc: 'The icon, shown in the badge (decorative). [icon] works too, except on hugeicons-icon.' },
  ];
  protected readonly COLUMN = `interface UiColumn<T = Record<string, unknown>> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  /** Cell text; receives the raw value and the row. Sorting still uses the raw value. */
  format?: (value: unknown, row: T) => string;
  /** Keep this column's cells on one line (a short label such as a status). */
  nowrap?: boolean;
  /** A CSS length the column never gets narrower than, e.g. '9rem' for names. */
  minWidth?: string;
}

interface UiRowAction<T = Record<string, unknown>> {
  label: string;
  run: (row: T) => void;
  disabled?: (row: T) => boolean;
  ariaLabel?: (row: T) => string;
}`;
  protected readonly TREENODE = `interface UiTreeNode {
  label: string;
  value: string;                   // unique across the tree
  icon?: string | IconSvgObject;   // HugeIcons icon or a short string
  children?: UiTreeNode[];
  muted?: boolean;                 // label dimmed (a hidden layer)
  container?: boolean;             // takes dropped children even with none yet
}
interface UiTreeMove { value: string; parent: string | null; index: number; }
interface UiTreeRename { value: string; label: string; }
// index counts parent's children after value has been taken out`;
  protected readonly TREEROW = `interface UiTreeTableRow {
  label: string;                   // shown in the tree column
  value: string;                   // unique; tracks expansion
  data?: Record<string, unknown>;  // read by the other columns
  children?: UiTreeTableRow[];
}
interface UiTreeTableColumn { key: string; header: string; align?: 'left' | 'right' | 'center'; }`;
  protected readonly TIMELINE = `interface UiTimelineItem {
  title: string;
  description?: string;
  meta?: string;                   // e.g. a date, shown beside the title
  eyebrow?: string;                // e.g. a year, shown above the title
  tone?: ${STATUS};   // default 'primary'
  icon?: string | IconSvgObject;   // replaces the dot with a marker
  state?: 'done' | 'current' | 'upcoming'; // a flow's steps
}`;

  protected readonly sel = signal(0);
  protected readonly lastAction = signal('no action yet');
  protected readonly cols: UiColumn<Row>[] = [
    { key: 'name', header: 'Name', sortable: true }, { key: 'role', header: 'Role', sortable: true },
    { key: 'score', header: 'Score', sortable: true, align: 'right', format: (v) => (v == null ? '—' : String(v)) },
  ];
  protected readonly rows: Row[] = [
    { name: 'Ada Lovelace', role: 'Engineer', score: 98, email: 'ada@example.com' },
    { name: 'grace Hopper', role: 'Engineer', score: 95, email: 'grace@example.com' },
    { name: 'Alan Turing', role: 'Researcher', score: null, email: null },
    { name: 'Katherine Johnson', role: 'Mathematician', score: 100, email: 'katherine@example.com' },
  ];
  protected readonly actions: UiRowAction<Row>[] = [
    {
      label: 'Email', run: (row) => this.lastAction.set(`emailed ${row.name}`),
      disabled: (row) => !row.email, ariaLabel: (row) => `Email ${row.name}`,
    },
  ];
  protected readonly current = signal('edit');
  protected readonly activity = [
    { id: 'edit', icon: PencilEdit02Icon, title: 'Edited tokens', time: '2m', disabled: false },
    { id: 'deploy', icon: Rocket01Icon, title: 'Deployed', time: '1h', disabled: false },
    { id: 'settings', icon: Settings01Icon, title: 'Settings (disabled)', time: '—', disabled: true },
  ];
  protected readonly treeSel = signal<string | null>(null);

  // Layers demo
  protected readonly ViewIcon = ViewIcon;
  protected readonly ViewOffSlashIcon = ViewOffSlashIcon;
  protected readonly SquareLock02Icon = SquareLock02Icon;
  protected readonly SquareUnlock02Icon = SquareUnlock02Icon;
  private readonly layerTree = signal<UiTreeNode[]>([
    { label: 'Names', value: 'names', icon: TextIcon },
    { label: 'Photo group', value: 'photos', icon: Layers01Icon, children: [
      { label: 'Couple photo', value: 'photo', icon: Image01Icon },
      { label: 'Frame', value: 'frame', icon: SquareIcon },
    ] },
    { label: 'Empty group', value: 'empty', icon: Layers01Icon, container: true },
    { label: 'Background', value: 'bg', icon: SquareIcon },
  ]);
  protected readonly hiddenLayers = signal<Set<string>>(new Set(['bg']));
  protected readonly lockedLayers = signal<Set<string>>(new Set(['bg']));
  protected readonly layerSel = signal<string[]>(['names']);
  protected readonly layerLast = signal<string | null>('names');
  protected readonly layerOpen = signal<string[]>(['photos']);
  protected readonly layerActivated = signal<string | null>(null);
  protected readonly lastMove = signal('none');
  protected readonly layerNodes = computed(() => {
    const hidden = this.hiddenLayers();
    const mark = (list: UiTreeNode[]): UiTreeNode[] =>
      list.map((n) => ({ ...n, muted: hidden.has(n.value), children: n.children ? mark(n.children) : undefined }));
    return mark(this.layerTree());
  });
  protected isHidden(n: UiTreeNode): boolean { return this.hiddenLayers().has(n.value); }
  protected isLocked(n: UiTreeNode): boolean { return this.lockedLayers().has(n.value); }
  protected toggleLayer(set: typeof this.hiddenLayers, n: UiTreeNode): void {
    const next = new Set(set());
    next.has(n.value) ? next.delete(n.value) : next.add(n.value);
    set.set(next);
  }
  protected moveLayer(m: UiTreeMove): void {
    let taken: UiTreeNode | undefined;
    const without = (list: UiTreeNode[]): UiTreeNode[] =>
      list.filter((n) => (n.value === m.value ? ((taken = n), false) : true)).map((n) => (n.children ? { ...n, children: without(n.children) } : n));
    const rest = without(this.layerTree());
    if (!taken) return;
    const insert = (list: UiTreeNode[]): UiTreeNode[] => list.map((n) =>
      n.value === m.parent ? { ...n, children: [...(n.children ?? []).slice(0, m.index), taken!, ...(n.children ?? []).slice(m.index)] } : n.children ? { ...n, children: insert(n.children) } : n);
    this.layerTree.set(m.parent === null ? [...rest.slice(0, m.index), taken, ...rest.slice(m.index)] : insert(rest));
    // Show where it went.
    if (m.parent !== null && !this.layerOpen().includes(m.parent)) this.layerOpen.update((o) => [...o, m.parent!]);
    this.lastMove.set(`${taken.label} to ${m.parent ?? 'top'} #${m.index}`);
  }
  protected renameLayer(rename: UiTreeRename): void {
    const update = (list: UiTreeNode[]): UiTreeNode[] => list.map((n) => ({
      ...n,
      label: n.value === rename.value ? rename.label : n.label,
      children: n.children ? update(n.children) : undefined,
    }));
    this.layerTree.set(update(this.layerTree()));
  }
  protected readonly treeNodes: UiTreeNode[] = [
    {
      label: 'src', value: 'src', icon: Folder01Icon, children: [
        { label: 'app', value: 'src/app', icon: Folder01Icon, children: [{ label: 'app.ts', value: 'src/app/app.ts', icon: FileScriptIcon }] },
        { label: 'main.ts', value: 'src/main.ts', icon: FileScriptIcon },
      ],
    },
    { label: 'package.json', value: 'package.json', icon: Package01Icon },
    { label: 'README.md', value: 'README.md', icon: File01Icon },
  ];
  protected readonly treeCols: UiTreeTableColumn[] = [
    { key: 'type', header: 'Type' },
    { key: 'size', header: 'Size', align: 'right' },
  ];
  protected readonly treeRows: UiTreeTableRow[] = [
    {
      label: 'src', value: 'src', data: { type: 'Folder', size: '—' }, children: [
        { label: 'app.ts', value: 'src/app.ts', data: { type: 'TypeScript', size: '12 KB' } },
        { label: 'main.ts', value: 'src/main.ts', data: { type: 'TypeScript', size: '1 KB' } },
      ],
    },
    { label: 'package.json', value: 'package.json', data: { type: 'JSON', size: '1 KB' } },
  ];
  protected readonly tags = signal(['angular', 'signals', 'tokens']);
  protected dropTag(t: string): void { this.tags.update((list) => list.filter((x) => x !== t)); }
  protected resetTags(): void { this.tags.set(['angular', 'signals', 'tokens']); }
  protected readonly details: UiDescriptionItem[] = [
    { term: 'Framework', detail: 'Angular v22' }, { term: 'Styling', detail: 'CSS tokens' }, { term: 'Change detection', detail: 'Zoneless, signals' },
  ];
  protected readonly timeline: UiTimelineItem[] = [
    { title: 'Created', meta: 'Mon', description: 'Draft opened.' },
    { title: 'Review', meta: 'Tue', tone: 'warning', description: 'Two comments to address.' },
    { title: 'Shipped', meta: 'Wed', tone: 'success' },
  ];
  protected readonly timelineHistory: UiTimelineItem[] = [
    { eyebrow: '1941', title: 'The airfield opens', description: 'Built during the war.' },
    { eyebrow: '2011', title: 'One city council', description: 'The districts elect one council.' },
  ];
  protected readonly timelineFlow = [
    { title: 'Request sent', meta: '09:12', state: 'done' as const },
    { title: 'Nurse assigned', meta: '09:20', description: 'Aminath Hassan, RN', state: 'done' as const },
    { title: 'On the way', meta: 'Now', state: 'current' as const },
    { title: 'Visit', state: 'upcoming' as const },
    { title: 'Payment', state: 'upcoming' as const },
  ];
  protected readonly timelineSteps = [
    { title: 'You answer', description: 'It takes a few minutes.', icon: '1', tone: 'success' as const },
    { title: 'The office decides', description: 'It reads every answer and gives its reasons.', icon: '2', tone: 'neutral' as const },
    { title: 'You see the result', description: 'It is published here within 30 days.', icon: '3', tone: 'neutral' as const },
  ];
  protected readonly timelineIcons = [
    { title: 'Created', meta: 'Mon', icon: Flag01Icon },
    { title: 'Edited', meta: 'Tue', icon: PencilEdit02Icon, tone: 'neutral' as const },
    { title: 'Shipped', meta: 'Wed', tone: 'success' as const, icon: CheckmarkCircle02Icon },
    { title: 'Step 4', meta: 'Next', tone: 'neutral' as const, icon: '4' },
  ];
  protected readonly sample = `import { UiTable, type UiColumn } from '@zouriel/ui/table';

const cols: UiColumn[] = [{ key: 'name', header: 'Name', sortable: true }];`;

  protected readonly tableApi: ApiRow[] = [
    { name: 'activatable', type: 'boolean', default: 'false', desc: 'Rows open something (0.87.0): the first cell becomes a real button (keyboard, screen readers) and a click anywhere else in the row activates it too; row actions and links in cells keep working. Use with (rowActivate).' },
    { name: 'rowLabel', type: '((row: T) => string) | null', default: 'null', desc: "The row button's accessible name ('Open HR-REQ-12'); null: its cell text." },
    { name: 'columns', type: 'UiColumn<T>[]', default: '[]', desc: 'Column definitions (see Data shapes).' },
    { name: 'data', type: 'T[]', default: '[]', desc: 'Row objects. Selection is tracked by object reference.' },
    { name: 'selectable', type: 'boolean', default: 'false', desc: 'Show a checkbox per row and a select-all box.' },
    { name: 'actions', type: 'UiRowAction<T>[]', default: '[]', desc: 'Per-row buttons in a trailing column, space-2 apart at the row end; an empty list renders no column.' },
    { name: 'ui-row-actions', type: "component: align 'start' | 'end' = 'end'", default: '—', desc: 'For a table you build yourself: wrap a row\'s buttons in it and they keep space-2 apart, at the end, wrapping when the cell is narrow.' },
    { name: 'emptyText', type: 'string', default: "'No data'", desc: 'Shown across the table when data is empty.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
  ];
  protected readonly crowdedCols: UiColumn<Record<string, unknown>>[] = [
    { key: 'name', header: 'Guest', minWidth: '9rem' },
    { key: 'status', header: 'Status', nowrap: true },
    { key: 'rsvp', header: 'RSVP', nowrap: true },
    { key: 'count', header: 'How many guests? (including you)' },
    { key: 'meal', header: 'Meal preference' },
    { key: 'arrival', header: 'Arrival time' },
    { key: 'note', header: 'A note for the host' },
  ];
  protected readonly crowded: Record<string, unknown>[] = [
    { name: 'Hassan Ibrahim', status: 'Not sent yet', rsvp: 'No reply yet', count: '—', meal: '—', arrival: '—', note: '—' },
    { name: 'Mariyam Naseer Abdulla Didi', status: 'Opened', rsvp: 'Coming', count: '3', meal: 'Fish', arrival: '7:30 pm', note: 'Running a little late' },
    { name: 'Aminath Shareef', status: 'Sent', rsvp: 'Maybe', count: '2', meal: 'Vegetarian', arrival: '—', note: '—' },
  ];
  protected readonly guestCols: UiColumn<{ name: string; rsvp: string; sent?: string }>[] = [
    { key: 'name', header: 'Guest', sortable: true },
    { key: 'rsvp', header: 'RSVP', sortable: true },
    { key: 'whatsapp', header: 'WhatsApp' },
  ];
  protected readonly guests = signal<{ name: string; rsvp: string; sent?: string }[]>([
    { name: 'Aisha Ibrahim', rsvp: 'yes', sent: 'Opened in WhatsApp · 3:14 pm' },
    { name: 'Hassan Ali', rsvp: 'no' },
    { name: 'Mariyam Saeed', rsvp: 'yes' },
  ]);
  protected sendGuest(row: { name: string }): void {
    const time = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
    this.guests.update((g) => g.map((x) => (x.name === row.name ? { ...x, sent: `Opened in WhatsApp · ${time}` } : x)));
  }
  private readonly opened = signal<Partial<Record<UiMessengerApp, string>>>({ whatsapp: 'Opened in WhatsApp · 3:14 pm' });
  protected readonly guestChannels = signal<UiMessengerChannel[]>(this.channelsFor({ whatsapp: 'Opened in WhatsApp · 3:14 pm' }));
  private channelsFor(o: Partial<Record<UiMessengerApp, string>>): UiMessengerChannel[] {
    const names: Record<UiMessengerApp, string> = { whatsapp: 'WhatsApp', viber: 'Viber', telegram: 'Telegram' };
    return (['whatsapp', 'viber', 'telegram'] as const).map((app) => ({ app, ticked: !!o[app], tickLabel: o[app], ariaLabel: `Send to Aisha on ${names[app]}` }));
  }
  protected openChannel(app: UiMessengerApp): void {
    const names: Record<UiMessengerApp, string> = { whatsapp: 'WhatsApp', viber: 'Viber', telegram: 'Telegram' };
    const time = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
    this.opened.update((o) => ({ ...o, [app]: `Opened in ${names[app]} · ${time}` }));
    this.guestChannels.set(this.channelsFor(this.opened()));
  }
  protected readonly hassanChannels: UiMessengerChannel[] = [
    { app: 'whatsapp', ariaLabel: 'Send to Hassan on WhatsApp' },
    { app: 'viber', ariaLabel: 'Send to Hassan on Viber', hidden: true },
    { app: 'telegram', ariaLabel: 'Send to Hassan on Telegram' },
  ];
  protected readonly hassanStatus = signal<UiEmailStatus>('bounced');
  protected readonly hassanBusy = signal(false);
  protected readonly hassanSms = signal<UiSendStatus>('failed');
  protected readonly hassanSmsBusy = signal(false);
  protected retryHassanSms(): void {
    this.hassanSmsBusy.set(true);
    setTimeout(() => {
      this.hassanSmsBusy.set(false);
      this.hassanSms.set('sent');
    }, 1200);
  }
  protected retryHassan(): void {
    this.hassanBusy.set(true);
    setTimeout(() => {
      this.hassanBusy.set(false);
      this.hassanStatus.set('sent');
    }, 1200);
  }
  protected readonly contactApi: ApiRow[] = [
    { name: 'email', type: 'string | null', default: '—', desc: 'The address; no Email row without one.' },
    { name: 'emailStatus', type: 'UiEmailStatus', default: "'none'", desc: "'sent' / 'delivered': tick. 'failed' / 'bounced': Retry and the error. 'none' / 'skipped': Send." },
    { name: 'emailTickLabel', type: 'string', default: "'Sent'", desc: "The tick's tooltip and name ('Emailed 4 Nov, 7:02 pm')." },
    { name: 'emailError', type: 'string', default: '—', desc: 'Why it failed, shown under the row in danger text; Retry is described by it.' },
    { name: 'emailBusy', type: 'boolean', default: 'false', desc: 'A spinner in the status cell.' },
    { name: 'phone', type: 'string | null', default: '—', desc: 'The number as the app formats it; no Number row or buttons without one.' },
    { name: 'messengers', type: 'UiMessengerChannel[]', default: '[]', desc: 'The buttons under the number, in order; hidden ones are left out.' },
    { name: 'emailLabel · numberLabel', type: 'string', default: "'Email' · 'Number'", desc: 'Row labels (library strings by default); in compact, read to screen readers before the value.' },
    { name: 'sms', type: 'boolean', default: 'false', desc: 'Show the SMS row (0.114.0), only with a phone: under the messenger buttons in columns, a line after the number in compact.' },
    { name: 'smsStatus', type: 'UiSendStatus', default: "'none'", desc: "As emailStatus: 'sent' / 'delivered': tick. 'failed' / 'bounced': Retry and the error. 'none' / 'skipped': Send." },
    { name: 'smsTickLabel', type: 'string', default: "'Sent'", desc: "The SMS tick's tooltip and name ('Texted 4 Nov, 7:03 pm'); default the contactSmsSent string." },
    { name: 'smsError', type: 'string', default: '—', desc: 'Why the SMS failed, shown under its row in danger text; its Retry is described by it.' },
    { name: 'smsBusy', type: 'boolean', default: 'false', desc: 'A spinner in the SMS status cell.' },
    { name: 'smsDisabled', type: 'boolean', default: 'false', desc: "The SMS row stays visible but unusable (0.115.0): no Send, Retry, tick or spinner whatever smsStatus is, the value muted, the row aria-disabled; smsSend and smsRetry never emit. Same columns, so nothing shifts." },
    { name: 'smsDisabledReason', type: 'string', default: '—', desc: "Why it is disabled ('SMS: Maldives numbers only'): a muted line under the row, where the error goes, and the row's description (aria-describedby)." },
    { name: 'smsLabel · smsValue', type: 'string', default: "'SMS' · 'Text message'", desc: 'The SMS row label and value text (library strings contactSms, contactSmsValue). The number itself is on the Number row.' },
    { name: 'layout', type: "'columns' | 'compact'", default: "'columns'", desc: "'columns': label, value and status columns, buttons on their own row. 'compact' (for a phone card): one line per contact, a mail/phone icon instead of the label, the state right after the value, the messenger buttons at the end of the number line (under the number, from its text start, only when the line is too narrow)." },
  ];
  protected readonly contactOut: ApiRow[] = [
    { name: 'emailSend', type: 'void', default: '—', desc: 'Send pressed.' },
    { name: 'emailRetry', type: 'void', default: '—', desc: 'Retry pressed.' },
    { name: 'smsSend', type: 'void', default: '—', desc: 'SMS Send pressed (never while smsDisabled).' },
    { name: 'smsRetry', type: 'void', default: '—', desc: 'SMS Retry pressed (never while smsDisabled).' },
    { name: 'messengerPress', type: 'UiMessengerApp', default: '—', desc: 'A messenger button pressed.' },
  ];
  protected readonly tableOut: ApiRow[] = [
    { name: 'selectionChange', type: 'T[]', default: '—', desc: 'Selected rows (by reference), after each checkbox change.' },
    { name: 'rowActivate', type: 'T', default: '—', desc: 'A row was activated (with activatable): a click on it outside its buttons, links and fields and not while selecting text, or Enter/Space on its first-cell button (0.87.0).' },
  ];
  protected readonly openedRow = signal<string | null>(null);
  protected readonly openLabel = (r: Record<string, unknown>) => `Open ${r['name']}`;
  protected readonly listApi: ApiRow[] = [
    { name: 'list: bordered', type: 'boolean', default: 'false', desc: 'Outer border + row dividers.' },
    { name: 'list: ruled', type: 'boolean', default: 'false', desc: 'Hairlines above, between and under the rows, no box; rows flush with the text column (0.129.1). Ignored with bordered.' },
    { name: 'item: title', type: 'string | null', default: 'null', desc: 'Structured medium-weight row title.' },
    { name: 'item: hint', type: 'string | null', default: 'null', desc: 'Muted single-line ellipsized description below the title.' },
    { name: 'item: interactive', type: 'boolean', default: 'false', desc: 'Render the row as a button.' },
    { name: 'item: selected', type: 'boolean', default: 'false', desc: 'Selected styling (interactive items only).' },
    { name: 'item: disabled', type: 'boolean', default: 'false', desc: 'Disable the button (interactive items only).' },
    { name: 'item: [item-leading] / [item-hint] / [item-trailing]', type: 'slot', default: '—', desc: 'Content before, under, and after the main text.' },
  ];
  protected readonly listOut: ApiRow[] = [{ name: 'item: activate', type: 'void', default: '—', desc: 'Interactive item clicked, or activated with Enter or Space.' }];
  protected readonly treeApi: ApiRow[] = [
    { name: 'nodes', type: 'UiTreeNode[]', default: '[]', desc: 'Root nodes.' },
    { name: 'selected', type: 'string | null', default: 'null', desc: 'Two-way (`[(selected)]`). Value of the selected node.' },
    { name: 'label', type: 'string', default: "''", desc: 'Accessible name of the tree (aria-label on role=tree).' },
    { name: 'expanded', type: 'string[]', default: '[]', desc: 'Two-way (`[(expanded)]`). Values of the open nodes; unbound, the tree keeps its own.' },
    { name: 'multiple', type: 'boolean', default: 'false', desc: 'Select several nodes: click, Ctrl/Cmd-click toggles, Shift-click selects a range, Space toggles.' },
    { name: 'selectedValues', type: 'string[]', default: '[]', desc: 'Two-way. The selection when multiple is on, in tree order.' },
    { name: 'reorderable', type: 'boolean', default: 'false', desc: 'Drag rows with a mouse or pen, and Alt+Up/Down, to move nodes (emits nodeMove).' },
    { name: 'maxDepth', type: 'number | null', default: 'null', desc: 'The deepest level a dragged node (with its children) may land at; 1 is the top level, 2 a menu with one nesting level. Deeper drops are not offered.' },
    { name: 'renamable', type: 'boolean', default: 'false', desc: 'Edit a label in place after double click or F2.' },
    { name: 'ng-template uiTreeNodeEnd', type: 'let-node', default: '—', desc: 'Content at the end of every row (UiTreeNodeEnd). Its clicks and keys do not select the row.' },
  ];
  protected readonly treeOut: ApiRow[] = [
    { name: 'nodeSelect', type: 'UiTreeNode', default: '—', desc: 'Node chosen by click, Enter or Space.' },
    { name: 'nodeMove', type: 'UiTreeMove', default: '—', desc: 'Move value to child number index of parent (null = top level), counted after taking it out.' },
    { name: 'nodeActivate', type: 'UiTreeNode', default: '—', desc: 'Double click on a label, or F2 (e.g. to rename).' },
    { name: 'nodeRename', type: 'UiTreeRename', default: '—', desc: 'A non-empty changed label committed with Enter or blur.' },
  ];
  protected readonly treeTableApi: ApiRow[] = [
    { name: 'rows', type: 'UiTreeTableRow[]', default: '[]', desc: 'Hierarchical rows.' },
    { name: 'columns', type: 'UiTreeTableColumn[]', default: '[]', desc: 'Columns after the tree column.' },
    { name: 'firstHeader', type: 'string', default: "'Name'", desc: 'Header of the tree column.' },
  ];
  protected readonly accHomeIcon = Home01Icon;
  protected readonly accShopIcon = Store01Icon;
  protected readonly accHousingLinks: UiAccordionLink[] = [
    { label: 'Apply for a plot', href: '#' },
    { label: 'Building permit', href: '#' },
    { label: 'Pay land rent', href: '#' },
    { label: 'Transfer a lease', href: '#' },
    { label: 'All 12 housing services', href: '#', more: true },
  ];
  protected readonly accBusinessLinks: UiAccordionLink[] = [
    { label: 'Trade licence', href: '#' },
    { label: 'Market stall', href: '#' },
    { label: 'All 8 business services', href: '#', more: true },
  ];
  protected readonly accApi: ApiRow[] = [
    { name: 'accordion: multiple', type: 'boolean', default: 'false', desc: 'Allow more than one open item.' },
    { name: 'item: title', type: 'string (required)', default: '—', desc: 'Header label.' },
    { name: 'item: subtitle', type: 'string', default: "''", desc: 'One muted line under the title (what the group holds).' },
    { name: 'item: [accordion-lead]', type: 'slot', default: '—', desc: 'An icon tile (or similar) before the title, inside the trigger.' },
    { name: 'ui-accordion-links: links', type: 'UiAccordionLink[]', default: '[]', desc: 'A link-list body, one column then two from 700px; more: true marks the closing "see all" link (full line, arrow).' },
    { name: 'ui-accordion-links: indent', type: 'boolean', default: 'false', desc: 'Line the links up with the title when the item has a lead icon.' },
    { name: 'item: open', type: 'WritableSignal<boolean>', default: 'false', desc: 'Read or set from a template reference (#item) to open an item in code.' },
  ];
  protected readonly cardHits = signal(0);
  /** Pictures for the wide photo card: a scene, a white one and a QR-like one, the hard cases for the words. */
  protected readonly widePhotos = [
    '<linearGradient id="g" x2="0" y2="1"><stop stop-color="#f6c08a"/><stop offset="1" stop-color="#7c3b4c"/></linearGradient><rect width="900" height="600" fill="url(#g)"/><circle cx="640" cy="190" r="70" fill="#fff3d6"/><path d="M0 600 280 280 470 470 640 330 900 600Z" fill="#3b2742"/>',
    '<rect width="900" height="600" fill="#fff"/>',
    '<pattern id="p" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#fff"/><path d="M0 0h30v30H0zM30 30h30v30H30z"/></pattern><rect width="900" height="600" fill="url(#p)"/>',
  ].map((x) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">' + x + '</svg>'));
  protected readonly gridWidth = signal('44%');
  protected readonly gridWidths = [{ value: '44%', label: '44%' }, { value: '72%', label: '72%' }];
  /** Upright 390 x 844 pictures, the shape of a phone screen. */
  protected readonly portraits = [['#bfe3e0', '#1f5b66'], ['#f6c08a', '#7c3b4c'], ['#f7efe2', '#b08a5b']].map(([a, b]) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844"><linearGradient id="g" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect width="390" height="844" fill="url(#g)"/><circle cx="195" cy="300" r="90" fill="#fff" fill-opacity=".5"/><path d="M0 844V640q195-90 390 0v204Z" fill="${b}"/></svg>`));
  protected readonly photoApi: ApiRow[] = [
    { name: 'ui-photo-card title', type: 'string (required)', default: '—', desc: 'The name of the card.' },
    { name: 'ui-photo-card href / (activate)', type: 'string | null / MouseEvent', default: 'null', desc: 'With href the card is a link and (activate) gets its click first (preventDefault to route it yourself). Without href it is a button (0.140.0).' },
    { name: 'ui-photo-card badge / badgeTone', type: 'string / UiBadgeTone', default: "null / 'neutral'", desc: 'A short state beside the description (0.140.0).' },
    { name: 'ui-photo-card position', type: 'UiRepositionPosition', default: 'null', desc: 'The focal point as ui-reposition saves it; wins over focal (0.140.0).' },
    { name: 'ui-photo-card label', type: 'string', default: 'null', desc: "The accessible name, instead of the card's own words (0.140.0)." },
    { name: 'ui-photo-card pending / pendingLabel', type: 'boolean / string', default: "false / 'Loading'", desc: "A shimmer in the card's shape, with nothing to press (0.140.0)." },
    { name: 'ui-photo-card description / kicker', type: 'string', default: 'null', desc: 'A line under the title; a small line at the top.' },
    { name: 'ui-photo-card src / alt / focal', type: 'string', default: "null / '' / '50% 50%'", desc: 'Lazy picture; decorative unless alt.' },
    { name: 'ui-photo-card layout / linkLabel', type: "'overlay' | 'stacked' / string", default: "'overlay' / null", desc: 'overlay: text on the photo under a scrim. stacked: the photo on top of a bordered card, the text under it and a link line at the bottom.' },
    { name: 'ui-photo-card size', type: "'sm' | 'md' | 'lg' | 'xl' | 'tall' | 'wide'", default: "'md'", desc: 'Height; bento span 2 / 3 / 4 / 6. tall: a 4:5 portrait card, at least 360px, a larger title (0.129.1). wide: 3:2, and 21:9 up to 400px high from 40rem of its own width (0.140.0).' },
    { name: 'ui-photo-grid variant / columns / label', type: "'row'|'bento'|'columns'|'mosaic' / 2|3|4 / string", default: "'row' / 4 / —", desc: 'Layout of the cards; label names the list for a screen reader.' },
    { name: 'ui-photo-grid itemWidth', type: 'string', default: "'72%'", desc: 'row and columns on phones: how wide each card is, a percentage of the page content or a length (160px, 10rem), never wider than the content. Anything else is the default. The row starts and ends at --ui-page-gutter, so set that where a page has another side padding (0.143.0).' },
    { name: 'ui-help-band heading / text / src / alt / bridge', type: 'string / string / string / string / boolean', default: "— / null / null / '' / false", desc: 'The callout; [help-actions] slot.' },
    { name: 'ui-help-band layout', type: "'overlay' | 'split'", default: "'overlay'", desc: 'overlay: copy over the photo under a scrim. split: a light card, the photo beside the copy.' },
    { name: 'ui-help-band [help-brand]', type: 'slot', default: '—', desc: 'A logo or mark at the top of the copy, above the eyebrow and heading (0.129.2).' },
    { name: 'ui-leader-block quote / name / role / src / alt / portraitLabel', type: 'string', default: '—', desc: 'The message; [leader-links] slot; other projected content (a paragraph, an office line) follows the quote.' },
    { name: 'ui-leader-block eyebrow', type: 'string', default: 'null', desc: 'A small upper-case line at the top of the text column (0.129.1).' },
    { name: 'ui-leader-block heading / headingLevel', type: "'eyebrow' | 'name' | null / 2|3|4", default: 'null / 2', desc: 'Which line is the heading. name sets the name large above the quote (a profile) instead of under it (0.129.1).' },
    { name: 'ui-leader-block size', type: "'default' | 'compact' | 'small'", default: "'default'", desc: 'compact: a 190/220px portrait and a smaller quote for a card sharing its row; on phones a 132px portrait beside the eyebrow and the name, the quote under them. small: a member card, a 92/120/150px portrait beside the text at every width (0.129.1).' },
    { name: 'ui-project-card title / href / src / alt / tag / stage', type: 'string', default: '—', desc: 'The project; a link with href.' },
    { name: 'ui-project-card progress / progressText / progressLabel', type: 'number|null / string / string', default: "null / '' / title", desc: 'The bar, the word after the percentage, the bar name.' },
  ];
  protected readonly taskApi: ApiRow[] = [
    { name: 'ui-task-card title / href / icon', type: 'string / string / IconSvgObject (required)', default: '—', desc: 'The link: its name, where it goes, its icon.' },
    { name: 'ui-task-card description', type: 'string', default: 'null', desc: 'Row layout only: a muted line, linked as the description.' },
    { name: 'ui-task-card layout', type: "'row' | 'tile' | 'card'", default: "'row'", desc: 'A ruled row, a small card that lifts on hover, or a row on its own card (soft icon tile) that lifts on hover.' },
    { name: 'ui-task-card tone', type: 'UiIconTileTone', default: "'primary'", desc: 'The icon colour.' },
    { name: 'ui-task-card target / current', type: 'string / boolean', default: 'null / false', desc: 'Link target; aria-current="page".' },
    { name: 'ui-task-grid variant', type: "'ruled' | 'cards' | 'card-rows'", default: "'ruled'", desc: 'One ruled box, separate tiles (2/3/6 columns), or separate row cards (1/2/3 columns).' },
    { name: 'ui-task-grid columns', type: '1 | 2 | 3', default: '1', desc: 'Ruled: two columns from 768px, or three from 1100px.' },
    { name: 'ui-task-grid label', type: 'string', default: '—', desc: 'Accessible name of the list.' },
    { name: 'ui-icon-tile icon / size / tone / appearance', type: "IconSvgObject / 'sm'|'md'|'lg' / UiIconTileTone / 'outline'|'soft'|'plain'", default: "— / 'md' / 'primary' / 'outline'", desc: 'Decorative (aria-hidden).' },
    { name: 'ui-figure value / label / icon / tone', type: 'string|number / string / IconSvgObject / UiIconTileTone', default: '—', desc: 'One figure; the value is isolated left-to-right.' },
    { name: 'ui-figure-row label', type: 'string', default: '—', desc: 'Accessible name of the list of figures.' },
    { name: 'ui-button shape', type: "'default' | 'pill'", default: "'default'", desc: 'pill: fully rounded whatever --ui-button-radius.' },
  ];
  protected readonly cardApi: ApiRow[] = [
    { name: 'card: padding', type: "'sm' | 'md' | 'lg'", default: "'md'", desc: 'Padding of the header, body and footer.' },
    { name: 'card: tone', type: "'default' | 'subtle'", default: "'default'", desc: 'subtle: the subtle tint without a border, for a side note or a how-it-works box (0.129.2). Ignored with glass.' },
    { name: 'card: gap', type: '0 | 1 | 2 | 3 | 4 | 6 | 8 | null', default: 'null', desc: 'Vertical spacing step between body children (enables flex column).' },
    { name: 'card: align', type: "'stretch' | 'start' | 'center' | 'end' | null", default: 'null', desc: 'Cross-axis body alignment (and text-align).' },
    { name: 'card: glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Translucent, blurred surface.' },
    { name: 'card: glassStrength', type: "'frosted' | 'clear' | 'liquid'", default: "'frosted'", desc: "liquid (0.102.0): Apple-style liquid glass. At least 80% transparent (tint 16%), a 3px blur and saturate(1.5) with no squeeze, a bright top-left rim, a soft dark bottom-right inner edge, a luminous border and a sheen; in Chromium the rounded edges bend the backdrop (an SVG displacement map in backdrop-filter, rebuilt when the card resizes; UI_LIQUID_REFRACTION to force it), plain blur and sheen in Safari and Firefox. Text gets a halo in the page colour; the card's controls keep their own surfaces. It does not promise AA over any backdrop: use it over a scrimmed one (ui-backdrop-slideshow scrim). Frosted under reduced transparency or more contrast, solid without backdrop-filter. How see-through glass is (0.101.0). frosted: the glass panel as before. clear: a light tint (15%) over a strong blur (24px), the backdrop's colour lifted, then squeezed into the theme's --ui-glass-card-floor / -ceiling, so text, muted text, primary and status colours stay AA over any backdrop (a liquid backdrop, a ui-model-viewer, a photo). Solid without backdrop-filter or under reduced transparency / more contrast. See Motion & FX › Model viewer." },
    { name: 'card: radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: 'card: interactive', type: 'boolean', default: 'false', desc: 'Hover lift only, for a card wrapped in a link or button (the wrapper stays the button).' },
    { name: 'card: href', type: 'string | null', default: 'null', desc: 'Makes the whole card one anchor; internal plain clicks use the library link navigator.' },
    { name: 'card: target', type: 'string | null', default: 'null', desc: 'Anchor target; _blank gets rel="noopener noreferrer".' },
    { name: 'card: pressable', type: 'boolean', default: 'false', desc: 'The card itself is the button: role=button, focusable, hover lift, Enter/Space and click emit activate.' },
    { name: 'card: ariaLabel', type: 'string | null', default: 'null', desc: 'Accessible name for a pressable card.' },
    { name: 'card: disabled', type: 'boolean', default: 'false', desc: 'Disable an interactive or pressable card.' },
    { name: 'card: (activate)', type: 'output<void>', default: '—', desc: 'Emitted when an interactive card is clicked or activated with Enter/Space.' },
    { name: 'card: [card-header] / [card-footer]', type: 'slot', default: '—', desc: 'Header and footer; hidden when empty.' },
    { name: 'ui-card-actions: align', type: "'start' | 'center' | 'end' | 'stretch' | 'between'", default: "'start'", desc: 'Wrapping footer action row. stretch gives actions equal width, and a ui-button fills its share (not just its host); no accessibility role is added.' },
    { name: 'ui-card-actions: divided', type: 'boolean', default: 'false', desc: 'Keep the footer divider and top padding band; by default actions continue the card body.' },
    { name: 'stat: label', type: 'string', default: "''", desc: 'Caption above the value.' },
    { name: 'stat: value', type: 'string | number', default: "''", desc: 'The KPI value.' },
    { name: 'stat: delta', type: 'string | number', default: '—', desc: 'Change indicator; hidden when unset.' },
    { name: 'stat: trend', type: "'up' | 'down'", default: "'up'", desc: 'Delta colour and arrow.' },
    { name: 'stat: tone', type: "'default' | 'danger' | 'warning' | 'success' | 'info'", default: "'default'", desc: 'Status-tinted background and family border. Ignored when glass is true; value and label use the theme text colour for contrast.' },
    { name: 'stat: glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Translucent, blurred surface.' },
    { name: 'stat: radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: 'stat: [stat-icon]', type: 'slot', default: '—', desc: 'Icon beside the label.' },
  ];
  protected readonly glassWallpapers = [
    'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200&q=80',
    'https://images.unsplash.com/photo-1500534623283-312a0f6c86e8?w=1200&q=80',
    'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&q=80',
  ];
  protected readonly glassWallpaperIndex = signal(0);
  protected readonly glassWallpaper = computed(() => this.glassWallpapers[this.glassWallpaperIndex()]);
  protected cycleGlassWallpaper(): void {
    this.glassWallpaperIndex.update(i => (i + 1) % this.glassWallpapers.length);
  }
  protected readonly glassBackdropApi: ApiRow[] = [
    { name: 'image', type: 'string | null', default: 'null', desc: 'Static image URL. It is decoded and blurred once; when it changes, the ready background and every card slice cross-fade together.' },
    { name: 'dim', type: 'number', default: '0', desc: 'Black overlay opacity from 0 to 1; included in the pre-blurred copy.' },
    { name: 'color', type: 'string', default: 'transparent', desc: 'Background colour shown beneath the image.' },
    { name: 'transition', type: 'number (ms)', default: 'var(--ui-motion-slow)', desc: 'Cross-fade duration after the new image and blurred copy are ready. Zero is instant; reduced motion is always instant.' },
    { name: 'content', type: 'slot', default: '—', desc: 'Cards and other content. Glass ui-card descendants use the static copy; cards outside behave normally.' },
  ];
  protected readonly storeBadgeApi: ApiRow[] = [
    { name: 'href', type: 'string', default: 'required', desc: 'The App Store listing URL.' },
    { name: 'scheme', type: "'auto' | 'light' | 'dark'", default: "'auto'", desc: 'auto follows the surrounding colour scheme; light is the black badge, dark the white one.' },
    { name: 'height', type: 'number', default: '40', desc: 'Height in px. Apple asks for at least 40.' },
    { name: 'newTab', type: 'boolean', default: 'false', desc: 'Open the listing in a new tab.' },
  ];

  protected readonly playIcon = PlayIcon;
  protected readonly imageIcon = Image01Icon;
  protected readonly settingsIcon = Settings01Icon;
  protected readonly cropBox: UiAvatarCrop = { x: 0.55, y: 0.2, w: 0.2, h: 0.3 };
  protected readonly badgeApi: ApiRow[] = [
    { name: 'badge: tone', type: STATUS + " | 'media'", default: "'neutral'", desc: "Colour; 'media' draws a translucent dark scrim pill over photos/video." },
    { name: 'badge: appearance', type: "'solid' | 'soft'", default: "'solid'", desc: "Surface style: 'solid' uses the strong tone fill; 'soft' uses the subtle status tint (ignored for tier and 'media')." },
    { name: 'badge: tier', type: "'gold' | 'platinum' | 'premium' | null", default: 'null', desc: 'A plan tier: warm gold, cool platinum or violet premium, the same in every theme (AA in all of them; the edge keeps it visible on a white or dark page). Wins over tone. See Plans.' },
    { name: 'badge: dot', type: 'boolean', default: 'false', desc: 'Bare 8px status dot. It has no text, so give the host role="img" and an aria-label.' },
    { name: 'chip: tone', type: STATUS, default: "'neutral'", desc: 'Colour.' },
    { name: 'chip: removable', type: 'boolean', default: 'false', desc: 'Show a remove button.' },
    { name: 'chip: label', type: 'string', default: '—', desc: "Builds the remove button's accessible name (Remove <label>)." },
    { name: 'chip: radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Pill shape; false gives the standard radius.' },
    { name: 'avatar: src', type: 'string', default: '—', desc: 'Image URL. Initials show instead if it fails to load.' },
    { name: 'avatar: alt', type: 'string', default: '—', desc: 'Accessible name; falls back to name, then "avatar".' },
    { name: 'avatar: name', type: 'string', default: '—', desc: 'Initials (first and last word) and fallback accessible name.' },
    { name: 'avatar: size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", desc: 'Avatar size: 26, 30, 38 or 56px.' },
    { name: 'avatar: dimension', type: 'number | null', default: 'null', desc: 'Any pixel size (96, 128 for a profile photo); overrides size, and the initials scale with it.' },
    { name: 'avatar: crop', type: 'UiAvatarCrop | null', default: 'null', desc: 'A box of the image as fractions of its width and height ({ x, y, w, h }, each 0 to 1) that fills the avatar, centred; a box that is not square in pixels is covered by its larger side. Leave null for the whole image. The image is read on load to keep it undistorted and stays hidden until then.' },
    { name: 'avatar: tone', type: "'neutral' | 'accent' | 'primary'", default: "'neutral'", desc: 'The initials fill: raised surface, the accent with its contrast text, or primary with --ui-avatar-primary-color text.' },
    { name: 'avatar: cropPadding', type: 'number', default: '0.25', desc: 'Room added around the crop box on every side, as a fraction of its size, kept inside the image; 0 fits the box exactly.' },
    { name: 'avatar: position / repositionable', type: 'UiRepositionPosition / boolean', default: 'center / false', desc: 'Saved cover focal point and shared in-place editing state; save emits positionSave and cancel emits repositionCancel.' },
    { name: 'avatar: square', type: 'boolean', default: 'false', desc: 'Rounded square instead of a circle.' },
    { name: 'avatar-group: max', type: 'number', default: '—', desc: 'Informational only; trim the list yourself.' },
    { name: '--ui-avatar-overlap', type: 'CSS length', default: 'var(--ui-space-1)', desc: 'How far grouped avatars overlap.' },
    { name: '--ui-avatar-ring', type: 'CSS colour', default: 'var(--ui-color-bg)', desc: 'Ring around grouped avatars; set it to the colour behind them.' },
  ];
  protected readonly chipOut: ApiRow[] = [{ name: 'chip: remove', type: 'void', default: '—', desc: 'Remove button pressed.' }];
  protected readonly dirTopic = signal('');
  protected readonly dirTopics: UiTopicFilterItem[] = [
    { value: 'housing', label: 'Housing and land', count: 7 },
    { value: 'business', label: 'Business and trade', count: 5 },
    { value: 'waste', label: 'Waste and streets', count: 6 },
  ];
  protected readonly dirRows: { title: string; summary: string; meta: UiLinkRowMeta[] }[] = [
    { title: 'Building permit', summary: 'Permission to build, extend or demolish.', meta: [{ label: 'Harbourside Connect', dot: 'var(--ui-color-primary)' }, { label: 'Sign-in needed' }, { label: 'MVR 250', ltr: true }] },
    { title: 'Report a broken street light', summary: 'Tell us where it is; we fix most within a week.', meta: [{ label: 'Harbourside Connect', dot: 'var(--ui-color-primary)' }, { label: 'No sign-in' }] },
  ];
  protected readonly dirFacts: UiFact[] = [
    { label: 'Takes about', value: '10 minutes', icon: Clock02Icon },
    { label: 'Fee', value: 'MVR 250', icon: Money03Icon, ltr: true },
    { label: 'You need', value: 'A verified account', icon: UserCheck01Icon },
    { label: 'Where', value: 'Online or at a town office', icon: Location01Icon },
  ];
  protected readonly metaLine: UiLinkRowMeta[] = [{ label: 'ConnectAddu', dot: 'var(--ui-color-primary)' }, { label: 'MVR 150', ltr: true }];
  protected readonly dirApi: ApiRow[] = [
    { name: 'ui-link-rows: label', type: 'string', default: "''", desc: 'Accessible name of the list.' },
    { name: 'ui-link-row: title / href', type: 'string (required)', default: '—', desc: 'The row text and where it goes (internal links go through the app router).' },
    { name: 'ui-link-row: summary', type: 'string', default: "''", desc: 'One line under the title.' },
    { name: 'ui-link-row: meta', type: 'UiLinkRowMeta[]', default: '[]', desc: '{ label, icon?, dot? (a colour), ltr? } items under the summary.' },
    { name: 'ui-link-row: external', type: 'boolean', default: 'false', desc: 'Open in a new tab (noopener).' },
    { name: 'ui-topic-filter: topics', type: 'UiTopicFilterItem[]', default: '[]', desc: '{ value, label, count? }; "All" (value \'\') comes first.' },
    { name: 'ui-topic-filter: [(value)]', type: 'string', default: "''", desc: 'The chosen topic.' },
    { name: 'ui-topic-filter: allLabel / total / label', type: 'string / number | null / string', default: "'All' / null / 'Topics'", desc: 'The All option, its count and the groups\' accessible name.' },
    { name: 'ui-facts: items', type: 'UiFact[]', default: '[]', desc: '{ label, value, icon?, ltr? }.' },
    { name: 'ui-facts: columns', type: '2 | 4', default: '4', desc: 'Facts side by side from 768px.' },
  ];
  protected readonly checkChanged = signal('');
  protected readonly checkAnswers: UiDescriptionItem[] = [
    { term: 'Plot number', detail: 'HB-0412', ltr: true, action: {} },
    { term: 'Amount due', detail: 'MVR 1,578.00', ltr: true },
    { term: 'Pay by', detail: 'Bank card', action: { href: '#' } },
  ];
  protected readonly checkApi: ApiRow[] = [
    { name: 'item.action', type: '{ label?: string; href?: string }', default: '—', desc: 'A Change action at the end of the row (label defaults to the library word).' },
    { name: 'item.ltr', type: 'boolean', default: 'false', desc: 'Isolate the detail left-to-right.' },
    { name: 'ruled', type: 'boolean', default: 'false', desc: 'Hairlines between rows.' },
    { name: '(action)', type: 'UiDescriptionItem', default: '—', desc: 'A button action was pressed.' },
    { name: '[uiLtr]', type: 'directive', default: '—', desc: 'dir=ltr + unicode-bidi isolate on any element (@zouriel/ui/text).' },
    { name: 'uiDate', type: 'pipe (value, short = false)', default: '—', desc: 'ISO date, date-time or Date as words in the language in effect (@zouriel/ui/datepicker).' },
  ];
  protected readonly emergencyNumbers: UiContactItem[] = [
    { label: 'Police', value: '119' }, { label: 'Ambulance', value: '102' }, { label: 'Fire and rescue', value: '118' },
  ];
  protected readonly civicApi: ApiRow[] = [
    { name: 'ui-person-card: name · role · place', type: 'string', default: '—', desc: 'The heading, the role line in small capitals and the office line.' },
    { name: 'ui-person-card: src · alt', type: 'string', default: 'null', desc: 'A portrait; without it a placeholder with a person icon.' },
    { name: 'ui-person-card: [person-actions]', type: 'slot', default: '—', desc: 'Links or buttons at the bottom, lined up across a row.' },
    { name: 'ui-person-card: layout', type: "'card' | 'row'", default: "'card'", desc: 'row: a compact member row, a small round portrait beside the name, role and office (0.129.1).' },
    { name: 'ui-step-cards: columns · label', type: 'number · string', default: '5 · null', desc: 'Columns from 1100px; the list name.' },
    { name: 'ui-step-card: number · title', type: 'number | string · string (required)', default: '—', desc: 'The step number (also read before the title) and its title.' },
    { name: 'ui-step-card: tag · tagTone', type: 'string · UiStepCardTone', default: "null · 'primary'", desc: 'Who handles the step, and the tag colour.' },
    { name: 'ui-step-card: [step-actions]', type: 'slot', default: '—', desc: 'An action at the bottom of the card.' },
    { name: 'ui-date-tile: date · label', type: 'string (ISO) · string', default: '— · null', desc: 'The date; an accessible name (without it the tile is hidden from assistive technology).' },
    { name: 'ui-contact-list: items · heading', type: 'UiContactItem[] · string', default: '[] · null', desc: 'The numbers ({ label, value, href? }; href defaults to tel:) and a heading that names the list.' },
    { name: 'ui-figure-row: variant', type: "'strip' | 'inline'", default: "'strip'", desc: 'inline: figures side by side from the start edge, no hairlines.' },
    { name: 'ui-figure: valueTone', type: "'default' | 'primary' | 'portal'", default: "'default'", desc: 'The colour of the number.' },
    { name: 'ui-figure: countUp / countDuration', type: 'boolean / number', default: 'false / 1200', desc: 'Count the number up from zero when it first scrolls into view, keeping the text around it (0.130.0); screen readers get the final value; none with reduced motion.' },
  ];
  protected readonly deadlineApi: ApiRow[] = [
    { name: 'title', type: 'string (required)', default: '—', desc: 'The notice.' },
    { name: 'closes', type: 'string (required)', default: '—', desc: 'The closing date, ISO YYYY-MM-DD.' },
    { name: 'type', type: 'string', default: 'null', desc: 'The kind of notice ("Job"), above the title.' },
    { name: 'typeTone', type: "'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'", default: "'primary'", desc: 'The colour of the type label.' },
    { name: 'meta', type: 'string', default: 'null', desc: 'A line under the title: who it is for and its reference.' },
    { name: 'published', type: 'string', default: 'null', desc: 'The date it was published, ISO.' },
    { name: 'amount · amountLabel', type: 'string', default: 'null', desc: 'A money figure or terms, and its label (shown in the link layout).' },
    { name: 'layout', type: "'expand' | 'link'", default: "'expand'", desc: 'Opens in place (projected details), or one link per row (href).' },
    { name: 'href', type: 'string', default: 'null', desc: 'Where a link row goes (handed to the app link navigator).' },
    { name: 'open', type: 'model<boolean>', default: 'false', desc: 'Whether an expand row is open.' },
    { name: 'today', type: 'string', default: 'the device day', desc: 'Today, ISO; give the server day to match its idea of open.' },
    { name: 'soonDays', type: 'number', default: '7', desc: 'Days before closing that the countdown turns the danger colour.' },
    { name: 'label', type: 'string', default: 'null', desc: 'ui-deadline-list: the list name.' },
  ];
  protected readonly dlApi: ApiRow[] = [
    { name: 'items', type: 'UiDescriptionItem[]', default: '[]', desc: 'Term/detail pairs.' },
    { name: 'layout', type: "'stacked' | 'row'", default: "'row'", desc: 'Term beside (row) or above (stacked) its detail.' },
    { name: 'ruled', type: 'boolean', default: 'false', desc: 'Hairlines between the rows.' },
    { name: 'detailAlign', type: "'start' | 'end'", default: "'start'", desc: 'Row layout: the detail next to the term, or at the end of the row (amounts in a column).' },
  ];
  protected readonly feeRows: UiDescriptionItem[] = [
    { term: 'Base fee', detail: 'USD 75.00', ltr: true },
    { term: 'Floor area, 184 m²', detail: 'USD 82.80', ltr: true },
    { term: 'Total', detail: 'USD 157.80', ltr: true, total: true },
  ];
  protected readonly widgetOpen = signal(false);
  protected readonly widgetBusy = signal(false);
  protected readonly widgetSmall = signal(false);
  protected readonly widgetPictures = signal(false);
  protected readonly widgetTab = signal('chat');
  protected readonly widgetPhotos = ['Harbour at dawn', 'Link road', 'Reef edge', 'Town square', 'Fish market', 'Old mosque', 'Palm garden', 'Night ferry'];
  protected readonly widgetAtStart = signal(false);
  protected readonly widgetUnread = signal(1);
  protected readonly widgetPreview = signal<string | null>(null);
  protected readonly widgetPreviewId = signal(0);
  protected widgetMessage(long: boolean): void {
    this.widgetOpen.set(false);
    this.widgetUnread.update((n) => n + 1);
    this.widgetPreviewId.update((n) => n + 1);
    this.widgetPreview.set(
      long
        ? 'Your building permit was approved this morning. Bring the original site plan and your ID card to the counter on Hithadhoo before Thursday to collect it, or ask for it to be delivered.'
        : 'Your permit is ready to collect.',
    );
  }
  protected readonly widgetUsual = {};
  protected readonly widgetRaised = { bottom: 96, side: 16 };
  protected readonly widgetLauncher = signal<UiChatLauncher>('floating');
  protected readonly widgetLastAction = signal('');
  protected readonly launcherModes = [
    { value: 'floating', label: 'Floating' },
    { value: 'hover', label: 'Hover pill' },
    { value: 'draggable', label: 'Draggable' },
  ];
  protected readonly widgetActions: UiChatAction[] = [
    { id: 'fill', label: 'Fill It In for Me' },
    { id: 'open', label: 'Open the Vacancy' },
  ];
  protected readonly chatWidgetApi: ApiRow[] = [
    { name: 'open', type: 'boolean (model)', default: 'false', desc: 'Two-way open state of the chat panel.' },
    { name: 'tab', type: 'string (model)', default: "'chat'", desc: "The open tab: 'chat', or the value of a ui-chat-panel. Back to 'chat' when that panel is taken out. A pressed preview opens 'chat', the launcher the last tab." },
    { name: 'chatLabel', type: 'string', default: "'Chat'", desc: "The words on the chat's own tab. The strip shows once there is a ui-chat-panel." },
    { name: 'launcher', type: "'floating' | 'hover' | 'draggable'", default: "'floating'", desc: 'Launcher style: round corner button, expanding hover pill, or draggable head with edge snap and × drop zone.' },
    { name: 'position', type: "'start' | 'end'", default: "'end'", desc: 'Logical corner (mirrors in RTL).' },
    { name: 'unread', type: 'number', default: '0', desc: 'Unread count badge on the launcher. It waits while a message preview shows.' },
    { name: 'preview', type: 'string | null', default: 'null', desc: 'A new message: its text shows in a small bubble beside the closed launcher (on the side with room), then fades into the unread badge. Shows on each new non-empty text or new previewId; one that arrives while the chat is open is not shown later. Pressing it opens the chat; its close button and Escape dismiss it. Plain text, cut after three lines. Wins over the teaser; hidden while the bubble is dragged.' },
    { name: 'previewId', type: 'string | number | null', default: 'null', desc: 'The id of the message in preview. With it, the same words sent twice show twice (else set preview to null in between).' },
    { name: 'previewDuration', type: 'number (ms)', default: '6000', desc: 'How long the preview stays. Hovering or focusing it stops the clock; 0 keeps it until it is closed.' },
    { name: 'previewCloseLabel', type: 'string', default: "'Dismiss the message'", desc: 'Accessible name of the preview\'s close button.' },
    { name: 'insets', type: 'UiChatInsets: { top?, bottom?, side? }', default: '{}', desc: 'Pixels to keep free at the window edges, for an app with its own toolbar, sheet or timeline there. The panel shortens to fit, and the draggable bubble moves up when a sheet opens and back when it closes.' },
    { name: 'size', type: "'sm' | 'md'", default: "'md'", desc: 'The bubble: 52px, or 64px (52px docked on a phone).' },
    { name: 'closeOnBack', type: 'boolean', default: 'false', desc: 'The browser Back button closes the open chat instead of leaving the page. For anything else that covers the page, call uiCloseOnBack(open, close) from @zouriel/ui/behaviors.' },
    { name: 'busy / busyLabel', type: 'boolean / string', default: "false / 'Working'", desc: 'A ring turns around the closed bubble while the assistant works, and its accessible name says so.' },
    { name: 'title / subtitle / notice', type: 'string', default: "'Assistant' / '' / ''", desc: 'Header title, subtitle, and optional notice strip.' },
    { name: 'launcherLabel / closeLabel', type: 'string', default: "'Open the assistant' / 'Close the assistant'", desc: 'Accessible names for the launcher button and panel close button.' },
    { name: 'teaser / label / hint', type: 'string', default: "'' / 'Ask the Assistant' / …", desc: 'One-time teaser above floating launcher; two-line copy in hover pill.' },
    { name: 'ui-chat-panel', type: 'value, label, badge, badgeLabel, busy; slots: default, [panel-footer]', default: '—', desc: 'Another tab beside the chat, straight inside the widget (0.145.0); it may come and go with @if. The body scrolls by itself and opens at its top; the footer stays below it, above the phone keyboard. busy turns a small ring beside the label. Tabs keep their scroll place and what was typed.' },
    { name: 'ui-chat-composer', type: 'attach, accept, multiple, disabled, busy, placeholder, inputLabel, attachLabel, sendLabel', default: '—', desc: 'Multiline auto-growing input (Enter sends, Shift+Enter newline) and optional file picker; emits send and files.' },
    { name: 'ui-chat-typing / ui-chat-actions / ui-chat-source', type: 'label / actions, disabled / label, href', default: '—', desc: 'Typing indicator, quick-reply chips (pick), and citation chip/link.' },
  ];
  protected readonly chatWidgetOut: ApiRow[] = [
    { name: 'dismissed', type: 'void', default: '—', desc: 'Draggable launcher dropped onto the × dismiss zone.' },
    { name: 'previewClosed', type: "UiChatPreviewCloseReason: 'timeout' | 'dismissed' | 'opened'", default: '—', desc: 'The message preview went away: its time was up, it was dismissed, or the chat was opened. Not emitted when the app clears preview.' },
    { name: 'teaserDismissed', type: 'void', default: '—', desc: 'One-time teaser bubble dismissed.' },
    { name: 'positionChange', type: 'UiChatHeadPosition', default: '—', desc: 'Draggable launcher snapped to a new { x, y } position.' },
  ];
  protected readonly bubbleApi: ApiRow[] = [
    { name: 'mine', type: 'boolean', default: 'false', desc: 'Your own message: inline end (or right, see mineSide), primary colour.' },
    { name: 'mineSide', type: "UiChatBubbleSide: 'end' | 'right'", default: 'UiConfig.chatMineSide (end)', desc: "Where your own messages sit. 'end': the inline end, so the left in RTL. 'right': always the right, theirs always the left, in LTR and RTL; the tucked corners and meta line follow, laid out as in LTR, and the text takes its own direction (dir=auto: Thaana right to left, Latin left to right). Set it app-wide with provideUiConfig({ chatMineSide: 'right' })." },
    { name: 'meta', type: 'string', default: '—', desc: 'A small line under the text: the time, read status.' },
    { name: 'ariaLabel', type: 'string', default: '—', desc: 'Names the message (e.g. "You, 09:41") when the text alone does not say who sent it.' },
    { name: '(content)', type: 'slot', default: '—', desc: 'The message; line breaks are kept.' },
  ];
  protected readonly timelineApi: ApiRow[] = [
    { name: 'items', type: 'UiTimelineItem[]', default: '[]', desc: 'Events, top to bottom.' },
    { name: 'size', type: "'md' | 'lg'", default: "'md'", desc: 'lg (0.141.1): a short numbered process on a page (How it works): 36px markers, headline-font titles, body-size descriptions.' },
    { name: 'item.state', type: "UiTimelineState: 'done' | 'current' | 'upcoming'", default: '—', desc: 'Place in a flow. current is aria-current=&quot;step&quot; with a halo; upcoming is muted with a hollow dot; unset or done look as before.' },
    { name: '--ui-timeline-ring', type: 'CSS colour', default: 'var(--ui-color-surface)', desc: 'Ring around each marker; set it to the colour behind the timeline.' },
  ];
  protected readonly codeApi: ApiRow[] = [
    { name: 'code', type: 'string', default: "''", desc: 'Source text, shown as is.' },
    { name: 'language', type: 'string', default: "'text'", desc: 'Label in the top bar. No syntax highlighting.' },
    { name: 'radius', type: 'boolean', default: 'true', desc: 'Rounded corners.' },
  ];
}
