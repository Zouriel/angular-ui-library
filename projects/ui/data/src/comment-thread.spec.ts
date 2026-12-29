import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiCommentThread, type UiComment } from './comment-thread';

const COMMENTS: UiComment[] = [
  {
    id: 'c1', author: 'Mira Sol', authorHref: '/u/mira', badge: 'Author', text: 'First line\nsecond <b>line</b>', time: '2h', likes: 3, liked: true,
    actions: [{ id: 'delete', label: 'Delete', danger: true }],
    replies: [{ id: 'r1', author: 'Tom', text: 'A reply', time: '1h' }],
    moreReplies: 4,
  },
  { id: 'c2', author: 'Ana', text: 'Second', time: '3h' },
];

@Component({
  imports: [UiCommentThread],
  template: `
    <ui-comment-thread
      [comments]="comments()" [canWrite]="canWrite()" [busy]="busy()" [loading]="loading()" [hasMore]="hasMore()" [maxLength]="20"
      [me]="{ name: 'Me Myself' }"
      (post)="posts.push($event)" (like)="likes.push($event)" (action)="actions.push($event)" (more)="mores = mores + 1" (moreReplies)="replyMores.push($event)">
      <p thread-signed-out>Sign in to comment</p>
    </ui-comment-thread>
  `,
})
class Host {
  thread = viewChild.required(UiCommentThread);
  comments = signal<UiComment[]>(COMMENTS);
  canWrite = signal(true);
  busy = signal(false);
  loading = signal(false);
  hasMore = signal(false);
  posts: unknown[] = [];
  likes: string[] = [];
  actions: unknown[] = [];
  mores = 0;
  replyMores: string[] = [];
}

async function make() {
  const f = TestBed.createComponent(Host);
  const settle = async () => {
    f.detectChanges();
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    f.detectChanges();
  };
  await settle();
  const el = f.nativeElement as HTMLElement;
  const area = (key = '') => el.querySelector<HTMLTextAreaElement>(`[data-box="${key}"] textarea`)!;
  const type = async (text: string, key = '') => {
    area(key).value = text;
    area(key).dispatchEvent(new Event('input'));
    await settle();
  };
  const send = async (key = '') => {
    el.querySelector<HTMLButtonElement>(`[data-box="${key}"] button[type="submit"]`)!.click();
    await settle();
  };
  const comment = (id: string) => el.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
  return { f, el, host: f.componentInstance, settle, area, type, send, comment };
}

describe('UiCommentThread', () => {
  it('shows text as plain text with its line breaks, and names the controls', async () => {
    const { comment } = await make();
    const words = comment('c1').querySelector('.words')!;
    expect(words.textContent).toBe('First line\nsecond <b>line</b>');
    expect(words.querySelector('b')).toBeNull();
    expect(comment('c1').querySelector('a.author')!.getAttribute('href')).toBe('/u/mira');
    const like = comment('c1').querySelector('.like')!;
    expect(like.getAttribute('aria-pressed')).toBe('true');
    expect(like.getAttribute('aria-label')).toBe('Like the comment by Mira Sol (3)');
    expect(like.querySelector('svg path[stroke]')).not.toBeNull();
    expect(comment('c1').querySelector('.menu-button button')!.getAttribute('aria-label')).toBe('Actions for the comment by Mira Sol');
    expect(comment('c2').querySelector('.menu-button')).toBeNull();
  });

  it('posts the trimmed words and keeps them until clear()', async () => {
    const { host, type, send, area, settle, el } = await make();
    expect(el.querySelector<HTMLButtonElement>('[data-box=""] button[type="submit"]')!.disabled).toBe(true);
    await type('  hello  ');
    await send();
    expect(host.posts).toEqual([{ text: 'hello', replyTo: null }]);
    expect(area().value).toBe('  hello  ');
    host.thread().clear();
    await settle();
    expect(area().value).toBe('');
  });

  it('opens one reply box under the thread, posts to the top comment, and closes it on clear()', async () => {
    const { host, comment, type, send, area, settle, el } = await make();
    await type('a draft of my own');
    comment('r1').querySelector<HTMLButtonElement>('.reply')!.click();
    await settle();
    expect(area('c1')).not.toBeNull();
    expect(area('c1').getAttribute('aria-label')).toBe('Reply to Mira Sol');
    expect(document.activeElement).toBe(area('c1'));
    await type('same here', 'c1');
    await send('c1');
    expect(host.posts).toEqual([{ text: 'same here', replyTo: 'c1' }]);
    host.thread().clear();
    await settle();
    expect(el.querySelector('[data-box="c1"]')).toBeNull();
    // The other box keeps what was typed in it.
    expect(area().value).toBe('a draft of my own');
  });

  it('posts with Ctrl+Enter, not with Enter alone, and not twice while busy', async () => {
    const { host, type, area, settle } = await make();
    await type('hi');
    area().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(host.posts).toEqual([]);
    area().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
    expect(host.posts.length).toBe(1);
    host.busy.set(true);
    await settle();
    area().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
    expect(host.posts.length).toBe(1);
  });

  it('reports likes, actions, more replies and more comments', async () => {
    const { host, comment, el, settle } = await make();
    comment('c2').querySelector<HTMLButtonElement>('.like')!.click();
    expect(host.likes).toEqual(['c2']);
    comment('c1').querySelector<HTMLButtonElement>('.menu-button button')!.click();
    await settle();
    document.querySelector<HTMLButtonElement>('.ui-menu [role="menuitem"]')!.click();
    expect(host.actions).toEqual([{ id: 'c1', action: 'delete' }]);
    const more = el.querySelector<HTMLButtonElement>('.more-replies')!;
    expect(more.textContent!.trim()).toBe('Show 4 more replies');
    more.click();
    expect(host.replyMores).toEqual(['c1']);
    expect(el.querySelector('.more')).toBeNull();
    host.hasMore.set(true);
    await settle();
    el.querySelector<HTMLButtonElement>('.more button')!.click();
    expect(host.mores).toBe(1);
  });

  it('shows the signed-out slot instead of the box, and no Reply', async () => {
    const { host, el, settle } = await make();
    expect(el.querySelector('[thread-signed-out]')).toBeNull();
    host.canWrite.set(false);
    await settle();
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelector('.reply')).toBeNull();
    expect(el.querySelector('.signed-out')!.textContent).toContain('Sign in to comment');
  });

  it('counts only near the limit, and shows skeletons then the empty words', async () => {
    const { host, el, type, settle, area } = await make();
    expect(area().getAttribute('maxlength')).toBe('20');
    await type('short');
    expect(el.querySelector('.count')).toBeNull();
    await type('seventeen letters');
    expect(el.querySelector('.count')!.textContent).toBe('17 / 20');
    host.comments.set([]);
    host.loading.set(true);
    await settle();
    expect(el.querySelectorAll('ui-skeleton').length).toBeGreaterThan(0);
    host.loading.set(false);
    await settle();
    expect(el.querySelector('.empty')!.textContent).toBe('No comments yet');
  });
});
