import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UI_LINK_NAVIGATOR, UiStringsService, uiStringsDv } from '@zouriel/ui';
import { UiDeadlineList, UiDeadlineRow, uiDeadlineState } from './deadline-list';

@Component({
  imports: [UiDeadlineList, UiDeadlineRow],
  template: `
    <ui-deadline-list label="Open notices">
      <ui-deadline-row
        id="job"
        type="Job"
        title="Civil engineer"
        meta="Planning section · JOB-41"
        [closes]="closes()"
        published="2026-12-03"
        amount="18,500 a month"
        today="2026-12-20"
        [(open)]="open"
      >
        <p id="details">What the job is</p>
      </ui-deadline-row>
      <ui-deadline-row
        id="tender"
        type="Tender"
        typeTone="warning"
        title="Streetlight fittings"
        closes="2027-01-08"
        published="2026-12-09"
        amount="8,000"
        amountLabel="Bid security"
        layout="link"
        href="/jobs?open=t1"
        today="2026-12-20"
      />
    </ui-deadline-list>
  `,
})
class Host {
  closes = signal('2026-12-22');
  open = signal(false);
}

function setup(init?: (h: Host) => void) {
  const f = TestBed.createComponent(Host);
  init?.(f.componentInstance);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return {
    f,
    el,
    job: el.querySelector('#job') as HTMLElement,
    tender: el.querySelector('#tender') as HTMLElement,
  };
}

describe('uiDeadlineState', () => {
  it('counts whole local days, open through the closing day, soon within soonDays', () => {
    expect(uiDeadlineState('2026-12-22', '2026-12-20')).toEqual({
      days: 2,
      open: true,
      soon: true,
    });
    expect(uiDeadlineState('2026-12-20', '2026-12-20')).toEqual({
      days: 0,
      open: true,
      soon: true,
    });
    expect(uiDeadlineState('2026-12-19', '2026-12-20')).toEqual({
      days: -1,
      open: false,
      soon: false,
    });
    expect(uiDeadlineState('2027-01-05', '2026-12-20')).toEqual({
      days: 16,
      open: true,
      soon: false,
    });
    expect(uiDeadlineState('2026-12-27', '2026-12-20', 7).soon).toBe(true);
    expect(uiDeadlineState('2026-12-28', '2026-12-20', 7).soon).toBe(false);
    // Across a daylight-saving change the count stays whole.
    expect(uiDeadlineState('2027-04-01', '2027-03-01').days).toBe(31);
  });
});

describe('ui-deadline-row', () => {
  afterEach(() => TestBed.inject(UiStringsService).set({}));

  it('lists its rows under a named list; an expand row shows type, title, meta, published, amount and the countdown', () => {
    const { el, job } = setup();
    const list = el.querySelector('[role="list"]')!;
    expect(list.getAttribute('aria-label')).toBe('Open notices');
    expect(job.getAttribute('role')).toBe('listitem');
    expect(job.querySelector('.type')!.textContent).toBe('Job');
    expect(job.querySelector('.type')!.getAttribute('data-tone')).toBe('primary');
    expect(job.querySelector('.title')!.textContent).toBe('Civil engineer');
    expect(
      Array.from(job.querySelectorAll('.s-main .meta')).map((m) => m.textContent!.trim()),
    ).toEqual(['Planning section · JOB-41', 'Published December 3, 2026']);
    expect(job.querySelector('.amount')!.textContent).toBe('18,500 a month');
    expect(job.querySelector('.date')!.textContent).toBe('December 22, 2026');
    const left = job.querySelector('.left')!;
    expect(left.textContent).toBe('2 days left');
    expect(left.classList).toContain('soon');
  });

  // English dates come from Intl (en-US here); Dhivehi from the library's own month names.
  it('counts down: "1 day left", "Closes today", a calm colour further out, and "Closed" once passed', () => {
    const { f, job } = setup();
    const left = () => job.querySelector('.left')!;
    f.componentInstance.closes.set('2026-12-21');
    f.detectChanges();
    expect(left().textContent).toBe('1 day left');
    f.componentInstance.closes.set('2026-12-20');
    f.detectChanges();
    expect(left().textContent).toBe('Closes today');
    f.componentInstance.closes.set('2027-01-05');
    f.detectChanges();
    expect(left().textContent).toBe('16 days left');
    expect(left().classList).not.toContain('soon');
    expect(job.hasAttribute('data-closed')).toBe(false);
    f.componentInstance.closes.set('2026-12-18');
    f.detectChanges();
    expect(job.querySelector('.date')!.textContent).toBe('Closed');
    expect(left().textContent).toBe('December 18, 2026');
    expect(job.hasAttribute('data-closed')).toBe(true);
  });

  it('opens in place: a native disclosure whose state is two-way with [(open)]', () => {
    const { f, job } = setup((h) => h.open.set(true));
    const details = job.querySelector('details')!;
    expect(details.open).toBe(true);
    expect(details.querySelector('.body #details')).not.toBeNull();
    details.open = false;
    details.dispatchEvent(new Event('toggle'));
    f.detectChanges();
    expect(f.componentInstance.open()).toBe(false);
  });

  it('link layout: one link with the amount label, the short closing date and the published date', () => {
    const { tender } = setup();
    const a = tender.querySelector('a.line') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/jobs?open=t1');
    expect(tender.querySelector('details')).toBeNull();
    expect(tender.querySelector('.type')!.getAttribute('data-tone')).toBe('warning');
    expect(Array.from(tender.querySelectorAll('.c-amount span')).map((s) => s.textContent)).toEqual(
      ['Bid security', '8,000'],
    );
    expect(tender.querySelector('.closes')!.textContent).toBe('Closes Jan 8, 2027');
    expect(tender.querySelector('.closes')!.classList).not.toContain('soon');
    expect(tender.querySelector('.c-when .meta')!.textContent!.trim()).toBe(
      'Published Dec 9, 2026',
    );
  });

  it('link layout hands a plain click to the app navigator', () => {
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: UI_LINK_NAVIGATOR, useValue: { navigate } }],
    });
    const { tender } = setup();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    tender.querySelector('a')!.dispatchEvent(click);
    expect(navigate).toHaveBeenCalledWith('/jobs?open=t1', click);
  });

  it('speaks Dhivehi: countdown, labels and month names', () => {
    TestBed.inject(UiStringsService).set(uiStringsDv);
    const { job, tender } = setup();
    expect(job.querySelector('.left')!.textContent).toBe('2 ދުވަސް ބާކީ');
    expect(job.querySelectorAll('.s-main .meta')[1].textContent!.trim()).toBe(
      'ޝާއިޢުކުރީ 3 ޑިސެމްބަރު 2026',
    );
    expect(tender.querySelector('.closes')!.textContent!.startsWith('ނިމޭނީ')).toBe(true);
  });
});
