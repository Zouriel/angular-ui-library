import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { provideUiStrings } from '@zouriel/ui';
import { UiContactChannels, type UiEmailStatus, type UiMessengerChannel, type UiSendStatus } from './contact-channels';
import type { UiMessengerApp } from './messenger-brand';

/*
 * Behaviour and structure here; the real layout (columns lining up, the buttons fitting at 360px,
 * centring) is measured in Chromium by projects/showcase/audit/messenger.mjs (npm run audit:messenger).
 */

@Component({
  imports: [UiContactChannels],
  template: `
    <ui-contact-channels [email]="email()" [emailStatus]="status()" [emailTickLabel]="tick()" [emailError]="error()" [emailBusy]="busy()"
      [phone]="phone()" [messengers]="messengers()" (emailSend)="log.push('send')" (emailRetry)="log.push('retry')"
      (messengerPress)="log.push($event)" />`,
})
class Host {
  email = signal<string | null>('aisha.ibrahim@example.com');
  status = signal<UiEmailStatus>('sent');
  tick = signal<string | undefined>('Emailed 4 Nov, 7:02 pm');
  error = signal<string | undefined>(undefined);
  busy = signal(false);
  phone = signal<string | null>('+960 777 1234');
  messengers = signal<UiMessengerChannel[]>([
    { app: 'whatsapp', ticked: true, tickLabel: 'Opened in WhatsApp · 3:14 pm', ariaLabel: 'Send to Aisha on WhatsApp' },
    { app: 'viber', ariaLabel: 'Send to Aisha on Viber' },
    { app: 'telegram', ariaLabel: 'Send to Aisha on Telegram' },
  ]);
  log: (string | UiMessengerApp)[] = [];
}

function make() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return { f, h: f.componentInstance, el, q: (s: string) => el.querySelector(s) as HTMLElement | null, qa: (s: string) => [...el.querySelectorAll(s)] as HTMLElement[] };
}

/** The compiled styles as selector -> declarations. */
const rule = (() => {
  const css = ((UiContactChannels as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n');
  const map = new Map<string, string>();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/\[_nghost-[^\]]*\]/g, ':host').replace(/\[_ngcontent-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    map.set(sel, (map.get(sel) ?? '') + m[2].replace(/\s+/g, ' ').trim());
  }
  return (sel: string) => map.get(sel) ?? '';
})();

describe('ui-contact-channels', () => {
  it('lays every row on one three-column grid: label, value, status', () => {
    expect(rule('.cc')).toMatch(/display: grid/);
    expect(rule('.cc')).toMatch(/grid-template-columns: minmax\(64px, max-content\) minmax\(0, 1fr\) minmax\(var\(--ui-size-touch\), max-content\)/);
    expect(rule('.lbl')).toMatch(/grid-column: 1/);
    expect(rule('.val')).toMatch(/grid-column: 2/);
    expect(rule('.val')).toMatch(/text-overflow: ellipsis/);
    expect(rule('.status')).toMatch(/grid-column: 3/);
    // The number spans value + status; the buttons start at the value column.
    expect(rule('.val.wide')).toMatch(/grid-column: 2 \/ -1/);
    expect(rule('.apps')).toMatch(/grid-column: 2 \/ -1/);
    expect(rule('.err')).toMatch(/grid-column: 2 \/ -1/);
  });

  it('shows email, number and the buttons in order, with labels from the library strings', () => {
    const { qa, q } = make();
    expect(qa('.lbl').map((e) => e.textContent!.trim())).toEqual(['Email', 'Number']);
    expect(qa('.val').map((e) => e.textContent!.trim())).toEqual(['aisha.ibrahim@example.com', '+960 777 1234']);
    expect(q('.val[data-row="email"]')!.getAttribute('title')).toBe('aisha.ibrahim@example.com');
    const buttons = qa('.apps ui-messenger-button button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Send to Aisha on WhatsApp, Opened in WhatsApp · 3:14 pm',
      'Send to Aisha on Viber',
      'Send to Aisha on Telegram',
    ]);
    // Small (28px, 44px to tap), the logos alone, not stretched: left-aligned with equal 8px gaps.
    expect(buttons.every((b) => b.dataset['size'] === 'sm' && b.classList.contains('icon-only'))).toBe(true);
    expect(qa('.apps ui-messenger-button').some((b) => b.classList.contains('expand'))).toBe(false);
    expect(rule('.apps')).toMatch(/display: flex/);
    expect(rule('.apps')).toMatch(/justify-content: flex-start/);
    expect(rule('.apps')).toMatch(/gap: var\(--ui-space-2\)/);
    expect(rule('.apps')).toMatch(/padding-top: 4px/);
    expect(rule('.apps')).not.toMatch(/grid-template-columns/);
  });

  it('ticks a sent or delivered email, named by its tick label', () => {
    const { f, h, q } = make();
    const tick = q('.status .tick')!;
    expect(tick.getAttribute('role')).toBe('img');
    expect(tick.getAttribute('aria-label')).toBe('Emailed 4 Nov, 7:02 pm');
    h.status.set('delivered');
    h.tick.set(undefined);
    f.detectChanges();
    expect(q('.status .tick')!.getAttribute('aria-label')).toBe('Sent');
    expect(q('.status ui-button')).toBeNull();
  });

  it('offers Retry with the error under the row when the email failed or bounced', () => {
    const { f, h, q, el } = make();
    for (const s of ['failed', 'bounced'] as const) {
      h.status.set(s);
      h.error.set('Mailbox full');
      f.detectChanges();
      const err = q('.err')!;
      expect(err.textContent!.trim()).toBe('Mailbox full');
      const retry = q('.status ui-button button') as HTMLButtonElement;
      expect(retry.textContent!.trim()).toBe('Retry');
      expect(retry.getAttribute('aria-describedby')).toBe(err.id);
      retry.click();
    }
    expect(h.log).toEqual(['retry', 'retry']);
    expect(el.querySelector('.status .tick')).toBeNull();
  });

  it('offers Send when not sent, and a spinner while busy', () => {
    const { f, h, q } = make();
    for (const s of ['none', 'skipped'] as const) {
      h.status.set(s);
      f.detectChanges();
      const send = q('.status ui-button button') as HTMLButtonElement;
      expect(send.textContent!.trim()).toBe('Send');
      send.click();
    }
    expect(h.log).toEqual(['send', 'send']);
    h.busy.set(true);
    f.detectChanges();
    expect(q('.status ui-spinner')).not.toBeNull();
    expect(q('.status ui-button')).toBeNull();
  });

  it('reports which messenger was pressed; ticked buttons still press', () => {
    const { h, qa } = make();
    for (const b of qa('.apps ui-messenger-button button')) b.click();
    expect(h.log).toEqual(['whatsapp', 'viber', 'telegram']);
  });

  it('leaves out rows without a value, and hidden messengers', () => {
    const { f, h, qa, q } = make();
    h.messengers.update((m) => m.map((x) => (x.app === 'viber' ? { ...x, hidden: true } : x)));
    f.detectChanges();
    expect(qa('.apps ui-messenger-button').length).toBe(2);
    h.email.set(null);
    f.detectChanges();
    expect(qa('.lbl').map((e) => e.textContent!.trim())).toEqual(['Number']);
    h.phone.set('');
    f.detectChanges();
    expect(qa('.lbl')).toEqual([]);
    expect(q('.apps')).toBeNull();
  });

  it('takes its words from the library strings', () => {
    TestBed.configureTestingModule({ providers: [provideUiStrings({ contactEmail: 'E', contactNumber: 'N', contactRetry: 'Again' })] });
    const { f, h, qa, q } = make();
    h.status.set('failed');
    f.detectChanges();
    expect(qa('.lbl').map((e) => e.textContent!.trim())).toEqual(['E', 'N']);
    expect(q('.status ui-button')!.textContent!.trim()).toBe('Again');
  });
});

describe('ui-contact-channels layout="compact"', () => {
  @Component({
    imports: [UiContactChannels],
    template: `
      <ui-contact-channels layout="compact" [email]="email()" [emailStatus]="status()" emailTickLabel="Emailed 4 Nov, 7:02 pm"
        [emailError]="error()" phone="+960 777 1234" [messengers]="messengers"
        (emailSend)="log.push('send')" (emailRetry)="log.push('retry')" (messengerPress)="log.push($event)" />`,
  })
  class CompactHost {
    email = signal<string | null>('aisha@example.com');
    status = signal<UiEmailStatus>('sent');
    error = signal<string | undefined>(undefined);
    messengers: UiMessengerChannel[] = [
      { app: 'whatsapp', ticked: true, tickLabel: 'Opened 3:14 pm', ariaLabel: 'Send to Aisha on WhatsApp' },
      { app: 'viber', ariaLabel: 'Send to Aisha on Viber' },
      { app: 'telegram', ariaLabel: 'Send to Aisha on Telegram' },
    ];
    log: string[] = [];
  }

  function make() {
    const f = TestBed.createComponent(CompactHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, h: f.componentInstance, el, q: (s: string) => el.querySelector(s) as HTMLElement | null };
  }

  it('has no label column: an icon, the value (named for screen readers), and the state right after it', () => {
    const { el, q } = make();
    expect(q('.cc')).toBeNull();
    expect(q('.lbl')).toBeNull();
    const email = q('.line[data-row="email"]')!;
    expect([...email.children].map((c) => c.classList[0])).toEqual(['ico', 'v', 'st']);
    expect(email.querySelector('.v')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Email: aisha@example.com');
    expect(email.querySelector('.v .vh')!.textContent!.trim()).toBe('Email:');
    expect(email.querySelector('.st .tick')!.getAttribute('aria-label')).toBe('Emailed 4 Nov, 7:02 pm');
    const num = q('.line[data-row="number"]')!;
    expect(num.querySelector('.v')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Number: +960 777 1234');
    // The buttons are on the number line, after the value.
    expect([...num.querySelectorAll('.rest > *')].map((c) => c.classList[0])).toEqual(['v', 'capps']);
    expect([...el.querySelectorAll('.capps ui-messenger-button button')].map((b) => (b as HTMLElement).dataset['size'])).toEqual(['sm', 'sm', 'sm']);
  });

  it('shows Send, Retry (with the error under the value) and the spinner in the same place, and emits', () => {
    const { f, h, q } = make();
    h.status.set('failed');
    h.error.set('Mailbox full');
    f.detectChanges();
    const retry = q('.line[data-row="email"] .st ui-button button') as HTMLButtonElement;
    expect(retry.textContent!.trim()).toBe('Retry');
    expect(q('.cerr')!.textContent!.trim()).toBe('Mailbox full');
    expect(retry.getAttribute('aria-describedby')).toBe(q('.cerr')!.id);
    retry.click();
    h.status.set('none');
    f.detectChanges();
    (q('.line[data-row="email"] .st ui-button button') as HTMLButtonElement).click();
    for (const b of [...(f.nativeElement as HTMLElement).querySelectorAll('.capps ui-messenger-button button')] as HTMLElement[]) b.click();
    expect(h.log).toEqual(['retry', 'send', 'whatsapp', 'viber', 'telegram']);
  });

  it('lays out tight: 8px gaps, 28px lines, buttons pushed to the end, a measured wrap under the value', () => {
    const css = ((UiContactChannels as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\s+/g, ' ');
    expect(css).toMatch(/\.cmp\[_ngcontent-[^\]]*\] \{ display: flex; flex-direction: column; gap: var\(--ui-space-2\)/);
    expect(css).toMatch(/\.line\[_ngcontent-[^\]]*\] \{ display: flex; align-items: center; gap: var\(--ui-space-2\); min-height: 28px/);
    expect(css).toMatch(/\.capps\[_ngcontent-[^\]]*\] \{[^}]*margin-inline-start: auto/);
    expect(css).toMatch(/\.rest\.wrapped\[_ngcontent-[^\]]*\] \{ flex-direction: column; align-items: flex-start/);
    expect(css).toMatch(/\.rest\.wrapped[^{]*\.capps[^{]*\{ margin-inline-start: 0/);
    expect(css).not.toMatch(/\.cmp[^{]*\{[^}]*padding/);
  });

  it('leaves the columns layout as it was', () => {
    @Component({ imports: [UiContactChannels], template: `<ui-contact-channels email="a@b.c" phone="+1 202 555 0123" />` })
    class Plain {}
    const f = TestBed.createComponent(Plain);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.cc')).not.toBeNull();
    expect(el.querySelector('.cmp')).toBeNull();
    expect([...el.querySelectorAll('.lbl')].map((e) => e.textContent!.trim())).toEqual(['Email', 'Number']);
  });
});

describe('ui-contact-channels SMS row (0.114.0)', () => {
  @Component({
    imports: [UiContactChannels],
    template: `
      <ui-contact-channels [layout]="layout()" email="aisha@example.com" emailStatus="none" [phone]="phone()" [messengers]="messengers"
        [sms]="sms()" [smsStatus]="status()" [smsTickLabel]="tick()" [smsError]="error()" [smsBusy]="busy()"
        [smsLabel]="label()" [smsValue]="value()"
        (emailSend)="log.push('email-send')" (emailRetry)="log.push('email-retry')" (smsSend)="log.push('sms-send')" (smsRetry)="log.push('sms-retry')" />`,
  })
  class SmsHost {
    layout = signal<'columns' | 'compact'>('columns');
    phone = signal<string | null>('+960 777 1234');
    sms = signal(true);
    status = signal<UiSendStatus>('none');
    tick = signal<string | undefined>(undefined);
    error = signal<string | undefined>(undefined);
    busy = signal(false);
    label = signal<string | undefined>(undefined);
    value = signal<string | undefined>(undefined);
    messengers: UiMessengerChannel[] = [{ app: 'whatsapp', ariaLabel: 'Send to Aisha on WhatsApp' }];
    log: string[] = [];
  }

  function make(layout: 'columns' | 'compact' = 'columns') {
    const f = TestBed.createComponent(SmsHost);
    f.componentInstance.layout.set(layout);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const q = (s: string) => el.querySelector(s) as HTMLElement | null;
    const set = (fn: (h: SmsHost) => void) => {
      fn(f.componentInstance);
      f.detectChanges();
    };
    return { f, h: f.componentInstance, el, q, set };
  }

  it('is absent by default, so existing uses are unchanged', () => {
    @Component({ imports: [UiContactChannels], template: `<ui-contact-channels email="a@b.c" phone="+1 202 555 0123" />` })
    class Plain {}
    const f = TestBed.createComponent(Plain);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[data-row="sms"]')).toBeNull();
    expect([...el.querySelectorAll('.lbl')].map((e) => e.textContent!.trim())).toEqual(['Email', 'Number']);
  });

  it('needs a phone as well as sms, in both layouts', () => {
    for (const layout of ['columns', 'compact'] as const) needsPhone(layout);
  });

  function needsPhone(layout: 'columns' | 'compact') {
    const { q, set } = make(layout);
    expect(q('[data-row="sms"]')).not.toBeNull();
    set((h) => h.phone.set(''));
    expect(q('[data-row="sms"]')).toBeNull();
    set((h) => {
      h.phone.set('+960 777 1234');
      h.sms.set(false);
    });
    expect(q('[data-row="sms"]')).toBeNull();
  }

  it('columns: sits under the messenger buttons on the same three columns, with the library words', () => {
    const { el, q } = make();
    const cells = [...el.querySelector('.cc')!.children].map((c) => `${c.className.split(' ')[0]}:${(c as HTMLElement).dataset['row'] ?? ''}`);
    expect(cells).toEqual(['lbl:email', 'val:email', 'status:email', 'lbl:number', 'val:number', 'apps:', 'lbl:sms', 'val:sms', 'status:sms']);
    expect(q('.lbl[data-row="sms"]')!.textContent!.trim()).toBe('SMS');
    expect(q('.val[data-row="sms"]')!.textContent!.trim()).toBe('Text message');
    expect(q('.val[data-row="sms"]')!.classList.contains('wide')).toBe(false);
  });

  it('takes label and value overrides, and its default words from the library strings', () => {
    const { q, set } = make();
    set((h) => {
      h.label.set('Text');
      h.value.set('+960 777 1234');
    });
    expect(q('.lbl[data-row="sms"]')!.textContent!.trim()).toBe('Text');
    expect(q('.val[data-row="sms"]')!.textContent!.trim()).toBe('+960 777 1234');
  });

  it('library strings: contactSms, contactSmsValue, contactSmsSent', () => {
    TestBed.configureTestingModule({ providers: [provideUiStrings({ contactSms: 'S', contactSmsValue: 'V', contactSmsSent: 'Done' })] });
    const { q, set } = make();
    set((h) => h.status.set('sent'));
    expect(q('.lbl[data-row="sms"]')!.textContent!.trim()).toBe('S');
    expect(q('.val[data-row="sms"]')!.textContent!.trim()).toBe('V');
    expect(q('.status[data-row="sms"] .tick')!.getAttribute('aria-label')).toBe('Done');
  });

  for (const layout of ['columns', 'compact'] as const) {
    const st = layout === 'columns' ? '.status[data-row="sms"]' : '.line[data-row="sms"] .st';
    const err = layout === 'columns' ? '.err' : '.cerr';

    describe(layout, () => {
      it('ticks when sent or delivered, the tick label being its name; the email keeps its own state', () => {
        const { q, set } = make(layout);
        for (const s of ['sent', 'delivered'] as const) {
          set((h) => {
            h.status.set(s);
            h.tick.set('Texted 4 Nov, 7:02 pm');
          });
          const tick = q(`${st} .tick`)!;
          expect(tick.getAttribute('role')).toBe('img');
          expect(tick.getAttribute('aria-label')).toBe('Texted 4 Nov, 7:02 pm');
          expect(q(`${st} ui-button`)).toBeNull();
        }
        set((h) => h.tick.set(undefined));
        expect(q(`${st} .tick`)!.getAttribute('aria-label')).toBe('Sent');
        // The email row is 'none': still Send, no tick.
        const emailSt = layout === 'columns' ? '.status[data-row="email"]' : '.line[data-row="email"] .st';
        expect(q(`${emailSt} .tick`)).toBeNull();
        expect(q(`${emailSt} ui-button`)!.textContent!.trim()).toBe('Send');
      });

      it('offers Retry with the error under the row when failed or bounced, and emits smsRetry', () => {
        const { h, q, set, el } = make(layout);
        for (const s of ['failed', 'bounced'] as const) {
          set((x) => {
            x.status.set(s);
            x.error.set('Number unreachable');
          });
          const e = el.querySelectorAll(err);
          expect(e.length).toBe(1);
          expect(e[0].textContent!.trim()).toBe('Number unreachable');
          const retry = q(`${st} ui-button button`) as HTMLButtonElement;
          expect(retry.textContent!.trim()).toBe('Retry');
          expect(retry.getAttribute('aria-describedby')).toBe(e[0].id);
          // Its own id, not the email's.
          expect(e[0].id).toMatch(/^ui-cc-sms-err-/);
          retry.click();
        }
        expect(h.log).toEqual(['sms-retry', 'sms-retry']);
        // The error comes right after the SMS row.
        const row = layout === 'columns' ? q('.status[data-row="sms"]')! : q('.line[data-row="sms"]')!;
        expect(row.nextElementSibling).toBe(el.querySelector(err));
        set((x) => x.status.set('sent'));
        expect(el.querySelector(err)).toBeNull();
      });

      it('offers Send when not sent (emits smsSend, not emailSend), and a spinner while busy', () => {
        const { h, q, set } = make(layout);
        for (const s of ['none', 'skipped'] as const) {
          set((x) => x.status.set(s));
          const send = q(`${st} ui-button button`) as HTMLButtonElement;
          expect(send.textContent!.trim()).toBe('Send');
          send.click();
        }
        expect(h.log).toEqual(['sms-send', 'sms-send']);
        set((x) => x.busy.set(true));
        expect(q(`${st} ui-spinner`)).not.toBeNull();
        expect(q(`${st} ui-button`)).toBeNull();
      });
    });
  }

  it('compact: one line after the number line, a message icon, the value named for screen readers, then the state', () => {
    const { el, q } = make('compact');
    expect([...el.querySelectorAll('.line')].map((l) => (l as HTMLElement).dataset['row'])).toEqual(['email', 'number', 'sms']);
    const line = q('.line[data-row="sms"]')!;
    expect([...line.children].map((c) => c.classList[0])).toEqual(['ico', 'v', 'st']);
    expect(line.querySelector('.v')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('SMS: Text message');
    expect(line.querySelector('.st ui-button')!.textContent!.trim()).toBe('Send');
  });
});

describe('ui-contact-channels disabled SMS row (0.115.0)', () => {
  @Component({
    imports: [UiContactChannels],
    template: `
      <ui-contact-channels [layout]="layout()" email="aisha@example.com" emailStatus="none" phone="+44 7700 900123" [messengers]="messengers"
        [sms]="true" [smsStatus]="status()" [smsError]="error()" [smsBusy]="busy()" [smsValue]="value()"
        [smsDisabled]="disabled()" [smsDisabledReason]="reason()"
        (smsSend)="log.push('sms-send')" (smsRetry)="log.push('sms-retry')" />`,
  })
  class DisHost {
    layout = signal<'columns' | 'compact'>('columns');
    status = signal<UiSendStatus>('none');
    error = signal<string | undefined>(undefined);
    busy = signal(false);
    value = signal<string | undefined>(undefined);
    disabled = signal(true);
    reason = signal<string | undefined>('SMS: Maldives numbers only');
    messengers: UiMessengerChannel[] = [{ app: 'whatsapp', ariaLabel: 'Send to Aisha on WhatsApp' }];
    log: string[] = [];
  }

  function make(layout: 'columns' | 'compact') {
    const f = TestBed.createComponent(DisHost);
    f.componentInstance.layout.set(layout);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const q = (s: string) => el.querySelector(s) as HTMLElement | null;
    const set = (fn: (h: DisHost) => void) => {
      fn(f.componentInstance);
      f.detectChanges();
    };
    return { f, h: f.componentInstance, el, q, set };
  }

  it('styles the disabled value and the reason in the muted text colour, not danger', () => {
    expect(rule('.val.off, .line.off .v')).toMatch(/color: var\(--ui-color-text-muted\)/);
    expect(rule('.err.reason, .cerr.reason')).toMatch(/color: var\(--ui-color-text-muted\)/);
    expect(rule('.smsrow')).toMatch(/display: contents/);
  });

  for (const layout of ['columns', 'compact'] as const) {
    // The row element that carries the group semantics, and its status cell.
    const rowSel = layout === 'columns' ? '.smsrow' : '.line[data-row="sms"]';
    const st = layout === 'columns' ? '.status[data-row="sms"]' : '.line[data-row="sms"] .st';
    const val = layout === 'columns' ? '.val[data-row="sms"]' : '.line[data-row="sms"] .v';
    const err = layout === 'columns' ? '.err' : '.cerr';

    describe(layout, () => {
      it('has no Send, Retry, tick or spinner whatever the status, and the outputs never emit', () => {
        const { h, q, set, el } = make(layout);
        for (const s of ['none', 'skipped', 'sent', 'delivered', 'failed', 'bounced'] as const) {
          for (const busy of [false, true]) {
            set((x) => {
              x.status.set(s);
              x.busy.set(busy);
              x.error.set('Number unreachable');
            });
            const cell = q(st)!;
            expect(cell).not.toBeNull();
            expect(cell.querySelector('ui-button, .tick, ui-spinner')).toBeNull();
            // The error never shows while disabled; the reason does.
            expect([...el.querySelectorAll(err)].map((e) => e.textContent!.trim())).toEqual(['SMS: Maldives numbers only']);
          }
        }
        for (const b of el.querySelectorAll<HTMLButtonElement>(`${rowSel} button`)) b.click();
        expect(h.log).toEqual([]);
        // The email row is untouched: still its own Send.
        const emailSt = layout === 'columns' ? '.status[data-row="email"]' : '.line[data-row="email"] .st';
        expect(q(`${emailSt} ui-button`)!.textContent!.trim()).toBe('Send');
      });

      it('shows the reason under the row, in the error\'s place, as the row\'s description; the row is aria-disabled', () => {
        const { q, el, set } = make(layout);
        const row = q(rowSel)!;
        expect(row.getAttribute('role')).toBe('group');
        expect(row.getAttribute('aria-disabled')).toBe('true');
        expect(row.getAttribute('aria-label')).toBe('SMS');
        const reason = el.querySelector(`${err}.reason`) as HTMLElement;
        expect(reason.textContent!.trim()).toBe('SMS: Maldives numbers only');
        expect(row.getAttribute('aria-describedby')).toBe(reason.id);
        expect(reason.id).toMatch(/^ui-cc-sms-why-/);
        // Right after the row, as the error would be.
        expect(row.nextElementSibling).toBe(reason);
        expect(q(val)!.classList.contains('off') || q('.line[data-row="sms"]')!.classList.contains('off')).toBe(true);
        expect(q(val)!.textContent!.replace(/\s+/g, ' ').trim()).toMatch(/Text message$/);
        // No reason: no line and no description, still disabled.
        set((x) => x.reason.set(undefined));
        expect(el.querySelector(`${err}.reason`)).toBeNull();
        expect(q(rowSel)!.hasAttribute('aria-describedby')).toBe(false);
        expect(q(rowSel)!.getAttribute('aria-disabled')).toBe('true');
        // smsValue still shows, muted.
        set((x) => x.value.set('+44 7700 900123'));
        expect(q(val)!.textContent!.replace(/\s+/g, ' ').trim()).toMatch(/\+44 7700 900123$/);
      });

      it('turning it off restores the normal row: Send emits, no group, no reason', () => {
        const { h, q, el, set } = make(layout);
        set((x) => x.disabled.set(false));
        expect(el.querySelector('.smsrow')).toBeNull();
        expect(el.querySelector('.reason')).toBeNull();
        expect(el.querySelector('[aria-disabled]')).toBeNull();
        expect(el.querySelector('.off')).toBeNull();
        (q(`${st} ui-button button`) as HTMLButtonElement).click();
        expect(h.log).toEqual(['sms-send']);
      });
    });
  }

  it('columns: the cells stay on the same three grid columns (inside a display: contents group)', () => {
    const { el } = make('columns');
    const cells = [...el.querySelector('.cc')!.children].map((c) => `${c.className.split(' ')[0]}:${(c as HTMLElement).dataset['row'] ?? ''}`);
    expect(cells).toEqual(['lbl:email', 'val:email', 'status:email', 'lbl:number', 'val:number', 'apps:', 'smsrow:', 'err:']);
    const group = el.querySelector('.smsrow')!;
    expect([...group.children].map((c) => `${c.className.split(' ')[0]}:${(c as HTMLElement).dataset['row']}`)).toEqual(['lbl:sms', 'val:sms', 'status:sms']);
  });

  it('compact: still one line of icon, value and an (empty) state slot', () => {
    const { el, q } = make('compact');
    expect([...el.querySelectorAll('.line')].map((l) => (l as HTMLElement).dataset['row'])).toEqual(['email', 'number', 'sms']);
    expect([...q('.line[data-row="sms"]')!.children].map((c) => c.classList[0])).toEqual(['ico', 'v', 'st']);
  });

  it('defaults to enabled: no smsDisabled input means the 0.114 row', () => {
    @Component({ imports: [UiContactChannels], template: `<ui-contact-channels phone="+960 777 1234" [sms]="true" smsDisabledReason="ignored" />` })
    class Plain {}
    const f = TestBed.createComponent(Plain);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[aria-disabled]')).toBeNull();
    expect(el.querySelector('.reason')).toBeNull();
    expect(el.querySelector('.status[data-row="sms"] ui-button')!.textContent!.trim()).toBe('Send');
  });
});
