import { Component, ElementRef, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import FavouriteIcon from '@hugeicons/core-free-icons/FavouriteIcon';
import MoreHorizontalIcon from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import { injectUiLinkNavigator, injectUiStrings, uiFollowLink, uiFormatString } from '@zouriel/ui';
import { UiAvatar, UiBadge } from '@zouriel/ui/badge';
import { UiButton, UiIconButton } from '@zouriel/ui/button';
import { UiTextarea } from '@zouriel/ui/form';
import { UiMenu, type UiMenuItem } from '@zouriel/ui/overlay';
import { UiSkeleton } from '@zouriel/ui/skeleton';

/** Something the menu on a comment offers ("Edit", "Delete", "Report"). */
export interface UiCommentAction {
  id: string;
  label: string;
  danger?: boolean;
}

export interface UiComment {
  id: string;
  author: string;
  authorHref?: string | null;
  avatar?: string | null;
  /** Plain text; line breaks are kept. */
  text: string;
  /** Already formatted ("2h", "12 Mar"). */
  time: string;
  likes?: number;
  liked?: boolean;
  mine?: boolean;
  /** A short word beside the name ("Author"). */
  badge?: string | null;
  actions?: UiCommentAction[];
  /** One level of replies; replies of a reply are not shown. */
  replies?: UiComment[];
  /** Replies not loaded yet: a button asks for them. */
  moreReplies?: number;
}

/** What a box sends: the words, and the top-level comment answered (null: a new comment). */
export interface UiCommentPost {
  text: string;
  replyTo: string | null;
}

/** The box's key for a new comment (ids are never empty). */
const NEW = '';

/**
 * `ui-comment-thread` (0.149.0): comments with one level of replies, and a box to write one. The app owns
 * the data: `post` asks it to save, and `clear()` empties that box once it has (the words are never lost on
 * a failure; `busy` holds the button while it saves). With `canWrite` false the box and Reply give way to the
 * `[thread-signed-out]` slot. Text is plain text, line breaks kept; times arrive formatted. Ctrl/Cmd+Enter
 * posts.
 */
@Component({
  selector: 'ui-comment-thread',
  imports: [NgTemplateOutlet, FormsModule, HugeiconsIconComponent, UiAvatar, UiBadge, UiButton, UiIconButton, UiTextarea, UiMenu, UiSkeleton],
  host: { '[attr.aria-busy]': 'loading() || null' },
  template: `
    @if (canWrite()) {
      <ng-container [ngTemplateOutlet]="box" [ngTemplateOutletContext]="{ key: '', label: placeholder() ?? strings.commentPlaceholder, author: null }" />
    } @else {
      <div class="signed-out"><ng-content select="[thread-signed-out]" /></div>
    }

    @if (loading() && !comments().length) {
      <div class="skeletons" role="status" [attr.aria-label]="strings.loading">
        @for (n of [1, 2, 3]; track n) {
          <div class="row"><ui-skeleton shape="circle" width="32px" height="32px" /><div class="lines"><ui-skeleton shape="text" width="30%" /><ui-skeleton shape="text" width="85%" /></div></div>
        }
      </div>
    } @else if (!comments().length) {
      <p class="empty">{{ emptyText() ?? strings.commentNone }}</p>
    } @else {
      <ul class="list" [attr.aria-label]="strings.comments">
        @for (c of comments(); track c.id) {
          <li>
            <ng-container [ngTemplateOutlet]="one" [ngTemplateOutletContext]="{ $implicit: c, root: c.id }" />
            @if (c.replies?.length || c.moreReplies || (replyingTo() === c.id && canWrite())) {
              <div class="replies">
                @if (c.replies?.length) {
                  <ul class="list">
                    @for (r of c.replies; track r.id) {
                      <li><ng-container [ngTemplateOutlet]="one" [ngTemplateOutletContext]="{ $implicit: r, root: c.id }" /></li>
                    }
                  </ul>
                }
                @if (c.moreReplies) {
                  <button type="button" class="text more-replies" (click)="moreReplies.emit(c.id)">{{ moreRepliesLabel(c.moreReplies) }}</button>
                }
                @if (replyingTo() === c.id && canWrite()) {
                  <ng-container [ngTemplateOutlet]="box" [ngTemplateOutletContext]="{ key: c.id, label: replyLabel(c.author), author: c.author }" />
                }
              </div>
            }
          </li>
        }
      </ul>
      @if (hasMore()) {
        <div class="more"><ui-button variant="outline" [loading]="loading()" (click)="more.emit()">{{ strings.commentLoadMore }}</ui-button></div>
      }
    }

    <ng-template #box let-key="key" let-label="label" let-author="author">
      <form class="box" [attr.data-box]="key" (submit)="submit($event, key)">
        @if (me(); as m) { <ui-avatar class="me" size="lg" alt="" aria-hidden="true" [src]="m.avatar ?? undefined" [name]="m.name" /> }
        <div class="field">
          <ui-textarea
            [ariaLabel]="label" [placeholder]="label" [rows]="1" [autosize]="true" dir="auto"
            [maxlength]="maxLength()" [ngModel]="draft(key)" (ngModelChange)="write(key, $event)"
            [ngModelOptions]="{ standalone: true }" (keydown)="keys($event, key)" />
          <div class="tools">
            @if (nearLimit(key)) { <span class="count" aria-live="polite">{{ draft(key).length }} / {{ maxLength() }}</span> }
            @if (author) { <button type="button" class="text" (click)="cancelReply()">{{ strings.cancel }}</button> }
            <ui-button type="submit" [disabled]="!draft(key).trim()" [loading]="busy() && posted() === key">{{ strings.commentPost }}</ui-button>
          </div>
        </div>
      </form>
    </ng-template>

    <ng-template #one let-c let-root="root">
      <article class="comment" [class.mine]="c.mine" [attr.data-id]="c.id">
        <ui-avatar class="face" alt="" aria-hidden="true" [src]="c.avatar ?? undefined" [name]="c.author" />
        <div class="body">
          <header>
            @if (c.authorHref) {
              <a class="author" [attr.href]="c.authorHref" (click)="follow($event, c.authorHref)" dir="auto">{{ c.author }}</a>
            } @else {
              <span class="author" dir="auto">{{ c.author }}</span>
            }
            @if (c.badge) { <ui-badge tone="primary" appearance="soft">{{ c.badge }}</ui-badge> }
            <span class="time">{{ c.time }}</span>
          </header>
          <p class="words" dir="auto">{{ c.text }}</p>
          <div class="acts">
            <button type="button" class="act like" [class.liked]="c.liked" [attr.aria-pressed]="!!c.liked" [attr.aria-label]="likeLabel(c)" (click)="like.emit(c.id)">
              <hugeicons-icon [icon]="heart" [size]="16" [strokeWidth]="2" />
              @if (c.likes) { <span aria-hidden="true">{{ c.likes }}</span> }
            </button>
            @if (canWrite()) {
              <button type="button" class="act reply" (click)="reply(root)">{{ strings.commentReply }}</button>
            }
          </div>
        </div>
        @if (c.actions?.length) {
          <ui-menu class="menu" [items]="menuItems(c.actions)" (select)="action.emit({ id: c.id, action: $event.value })">
            <ui-icon-button menu-trigger class="menu-button" [label]="actionsLabel(c.author)">
              <hugeicons-icon [icon]="dots" [size]="18" [strokeWidth]="2" />
            </ui-icon-button>
          </ui-menu>
        }
      </article>
    </ng-template>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--ui-space-4); min-width: 0; font-family: var(--ui-font-default);
      color: var(--ui-color-text); line-height: 1.45; }
    .signed-out:empty { display: none; }
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--ui-space-4); }
    li { min-width: 0; }
    .box, .comment, .row { display: flex; align-items: flex-start; gap: var(--ui-space-2); min-width: 0; }
    .field, .body, .lines { flex: 1 1 auto; min-width: 0; }
    .tools { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: var(--ui-space-2); margin-top: var(--ui-space-2); }
    .count { margin-inline-end: auto; font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); font-variant-numeric: tabular-nums; }
    header { display: flex; align-items: center; flex-wrap: wrap; column-gap: var(--ui-space-2); min-width: 0; }
    .author { font-weight: 600; font-size: var(--ui-font-size-sm); color: var(--ui-color-text); text-decoration: none; overflow-wrap: anywhere; min-width: 0; border-radius: var(--ui-radius-xs); }
    a.author:hover { text-decoration: underline; }
    a.author:focus-visible, .text:focus-visible, .act:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .time { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .words { margin: var(--ui-space-1) 0 0; font-size: var(--ui-font-size-md); white-space: pre-wrap; overflow-wrap: anywhere; }
    .acts { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-1); margin-top: var(--ui-space-1); }
    .act, .text { display: inline-flex; align-items: center; justify-content: center; gap: var(--ui-space-1); border: 0; background: transparent; cursor: pointer;
      font: inherit; font-size: var(--ui-font-size-sm); font-weight: 600; color: var(--ui-color-text-muted); padding: var(--ui-space-1) var(--ui-space-2); border-radius: var(--ui-radius-pill); }
    .act { min-height: var(--ui-size-sm); }
    .act:first-child { margin-inline-start: calc(-1 * var(--ui-space-2)); }
    .act:hover, .text:hover { color: var(--ui-color-text); background: var(--ui-color-surface-hover); }
    .like hugeicons-icon { color: inherit; }
    .like ::ng-deep svg path { fill: none; }
    .like.liked { color: var(--ui-color-accent-strong); }
    .like.liked ::ng-deep svg path { fill: currentColor; }
    .replies { display: flex; flex-direction: column; gap: var(--ui-space-3); align-items: stretch; margin-top: var(--ui-space-3);
      margin-inline-start: var(--ui-space-4); padding-inline-start: var(--ui-space-3); border-inline-start: 2px solid var(--ui-color-border-subtle); }
    .more-replies { align-self: flex-start; }
    .more { display: flex; justify-content: center; }
    .empty { margin: 0; padding: var(--ui-space-6) 0; text-align: center; color: var(--ui-color-text-muted); font-size: var(--ui-font-size-md); }
    .skeletons { display: flex; flex-direction: column; gap: var(--ui-space-4); }
    .lines { display: flex; flex-direction: column; gap: var(--ui-space-2); padding-top: var(--ui-space-1); }
    .menu { flex: none; }
    @media (pointer: coarse) {
      .act, .text { min-height: var(--ui-size-touch); min-width: var(--ui-size-touch); }
      .menu-button { min-width: var(--ui-size-touch); min-height: var(--ui-size-touch); justify-content: center; align-items: center; }
      .tools ui-button { --ui-size-md: var(--ui-size-touch); }
    }
    @media (max-width: 420px) { .box > .me { display: none; } .replies { margin-inline-start: var(--ui-space-1); padding-inline-start: var(--ui-space-2); } }
  `,
})
export class UiCommentThread {
  readonly comments = input<UiComment[]>([]);
  readonly canWrite = input(true, { transform: booleanAttribute });
  /** Who is writing, for the box's avatar. */
  readonly me = input<{ name: string; avatar?: string | null } | null>(null);
  readonly maxLength = input(1000);
  /** The new-comment box's words; default "Add a comment". */
  readonly placeholder = input<string | null>(null);
  /** A post is being saved: its button spins. */
  readonly busy = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly hasMore = input(false, { transform: booleanAttribute });
  readonly emptyText = input<string | null>(null);

  readonly post = output<UiCommentPost>();
  readonly like = output<string>();
  readonly action = output<{ id: string; action: string }>();
  readonly more = output<void>();
  readonly moreReplies = output<string>();

  protected readonly strings = injectUiStrings();
  protected readonly heart = FavouriteIcon;
  protected readonly dots = MoreHorizontalIcon;
  private readonly navigator = injectUiLinkNavigator();
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  /** What is typed in each box (the new one and each reply), kept until `clear()`. */
  private readonly drafts = signal<Record<string, string>>({});
  /** The top-level comment whose reply box is open. */
  protected readonly replyingTo = signal<string | null>(null);
  /** The box that last posted: the one `busy` and `clear()` mean. */
  protected readonly posted = signal<string>(NEW);
  private readonly menus = new WeakMap<UiCommentAction[], UiMenuItem[]>();

  /** Empties the box that last posted (and closes it, if a reply). Call it once the app has saved the words. */
  clear(): void {
    const key = this.posted();
    this.write(key, '');
    if (key !== NEW && this.replyingTo() === key) this.replyingTo.set(null);
  }

  protected draft(key: string): string {
    return this.drafts()[key] ?? '';
  }
  protected write(key: string, text: string): void {
    this.drafts.update((d) => ({ ...d, [key]: text }));
  }
  protected nearLimit(key: string): boolean {
    return this.draft(key).length >= this.maxLength() * 0.8;
  }
  protected reply(root: string): void {
    this.replyingTo.set(root);
    // Once the box is drawn. Matched by value, as ids may hold anything.
    setTimeout(() => Array.from(this.host.querySelectorAll<HTMLElement>('[data-box]')).find((f) => f.getAttribute('data-box') === root)?.querySelector('textarea')?.focus());
  }
  protected cancelReply(): void {
    this.replyingTo.set(null);
  }
  protected keys(e: KeyboardEvent, key: string): void {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) this.submit(e, key);
    else if (e.key === 'Escape' && key !== NEW) this.cancelReply();
  }
  protected submit(e: Event, key: string): void {
    e.preventDefault();
    const text = this.draft(key).trim();
    if (!text || this.busy()) return;
    this.posted.set(key);
    this.post.emit({ text, replyTo: key === NEW ? null : key });
  }

  protected menuItems(actions: UiCommentAction[]): UiMenuItem[] {
    let items = this.menus.get(actions);
    if (!items) this.menus.set(actions, (items = actions.map((a) => ({ label: a.label, value: a.id, danger: a.danger }))));
    return items;
  }
  protected follow(e: MouseEvent, href: string): void {
    uiFollowLink(this.navigator, href, e);
  }
  protected replyLabel(name: string): string {
    return uiFormatString(this.strings.commentReplyTo, { name });
  }
  protected likeLabel(c: UiComment): string {
    return uiFormatString(this.strings.commentLike, { name: c.author, n: c.likes ?? 0 });
  }
  protected actionsLabel(name: string): string {
    return uiFormatString(this.strings.commentActions, { name });
  }
  protected moreRepliesLabel(n: number): string {
    return uiFormatString(this.strings.commentMoreReplies, { n });
  }
}
