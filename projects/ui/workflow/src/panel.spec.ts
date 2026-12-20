import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { UiWfApiError, type UiWfAuditEntry, type UiWfRecord, type UiWorkflowApi } from './api';
import { createWorkflow } from './definition';
import { UiWorkflowPanel, wfPanelPath, type UiWorkflowPanelLayout } from './panel';

const states = [
  { key: 'Draft', label: 'Draft', category: 'initial', tone: null },
  { key: 'Submitted', label: 'Submitted', category: 'active', tone: null },
  { key: 'Review', label: 'Under review', category: 'active', tone: null },
  { key: 'Approved', label: 'Approved', category: 'terminal', tone: 'success' },
  { key: 'Rejected', label: 'Rejected', category: 'terminal', tone: 'danger' },
  { key: 'Cancelled', label: 'Cancelled', category: 'terminal', tone: 'neutral' },
];

function record(state: string, extra: Partial<UiWfRecord> = {}): UiWfRecord {
  return {
    entity: 'application', id: '1', title: 'A', lifecycle: 'review', lifecycleTitle: 'Review', state, stateLabel: states.find((s) => s.key === state)?.label ?? state,
    stateTone: null, status: 'active', stateEnteredAt: new Date().toISOString(), transitions: [], tasks: [], instances: [], manual: [], states, ...extra,
  };
}

let seq = 0;
function entry(action: string, after: string | null, before: string | null = null, data: Record<string, unknown> = {}, category = 'lifecycle'): UiWfAuditEntry {
  seq++;
  return {
    seq, id: `a${seq}`, at: new Date(2026, 9, 1, 9, seq).toISOString(), tenant: null, actorType: 'user', actorId: 'ali', actorName: 'Ali', category, action,
    subjectType: 'record', subjectId: '1', entity: 'application', entityId: '1', instanceId: 'i1', definitionId: 'd1',
    before: before ? JSON.stringify({ state: before }) : null, after: after ? JSON.stringify({ state: after }) : null, data: JSON.stringify(data),
    correlationId: 'c', causationId: null, prevHash: '', hash: '',
  };
}

const keys = (p: ReturnType<typeof wfPanelPath>) => p.steps.map((s) => s.key);

describe('wfPanelPath', () => {
  it('visited states first, then the ones not reached, in the lifecycle order', () => {
    const h = [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft', { label: 'Submit' })];
    const p = wfPanelPath(record('Submitted'), h);
    expect(keys(p)).toEqual(['Draft', 'Submitted', 'Review', 'Approved']);
    expect(p.active).toBe(1);
  });

  it('puts each entry under the state it happened in, whatever order the history arrives in', () => {
    const created = entry('created', 'Draft');
    const moved = entry('transitioned', 'Submitted', 'Draft');
    const task = entry('created', null, null, { title: 'Check' }, 'task');
    const p = wfPanelPath(record('Submitted'), [moved, task, created]);
    expect(p.steps[0].entries.map((e) => e.id)).toEqual([created.id]);
    expect(p.steps[1].entries.map((e) => e.id)).toEqual([moved.id, task.id]);
  });

  it('a finished record shows only the path it took', () => {
    const h = [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft'), entry('transitioned', 'Rejected', 'Submitted')];
    const p = wfPanelPath(record('Rejected'), h);
    expect(keys(p)).toEqual(['Draft', 'Submitted', 'Rejected']);
    expect(p.active).toBe(2);
  });

  it('sent back: the record is active on the earlier state and the later one counts as not reached', () => {
    const h = [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft'), entry('transitioned', 'Draft', 'Submitted')];
    const p = wfPanelPath(record('Draft'), h);
    expect(keys(p).slice(0, 2)).toEqual(['Draft', 'Submitted']);
    expect(p.active).toBe(0);
    expect(p.steps[0].entries).toHaveLength(2);
  });

  it('shows only the way forward: a final state appears on the path once the record reaches it', () => {
    const h = [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft', { label: 'Submit' })];
    const ahead = wfPanelPath(record('Submitted'), h);
    expect(keys(ahead)).not.toContain('Rejected');
    expect(keys(ahead)).not.toContain('Cancelled');
    // The green final state is where the path leads, so it stays in view as the last step.
    expect(keys(ahead).at(-1)).toBe('Approved');
    // Reached, an outcome shows — and the path ends there.
    const rejected = wfPanelPath(record('Rejected'), [...h, entry('transitioned', 'Rejected', 'Submitted')]);
    expect(keys(rejected)).toEqual(['Draft', 'Submitted', 'Rejected']);
    const cancelled = wfPanelPath(record('Cancelled'), [...h, entry('transitioned', 'Cancelled', 'Submitted')]);
    expect(keys(cancelled)).toEqual(['Draft', 'Submitted', 'Cancelled']);
  });

  it('keeps a state toned as a failure out of the way forward even when the lifecycle does not end there', () => {
    // The case lifecycle: a rejection can still be appealed, so the definition does not call it final — it is
    // still not a step on the way, so it shows only once the record is there.
    const caseStates = [
      { key: 'submitted', label: 'Submitted', category: 'initial', tone: 'neutral' },
      { key: 'in_review', label: 'In review', category: 'active', tone: 'info' },
      { key: 'action_needed', label: 'Action needed', category: 'active', tone: 'warning' },
      { key: 'approved', label: 'Approved', category: 'active', tone: 'success' },
      { key: 'rejected', label: 'Rejected', category: 'active', tone: 'danger' },
      { key: 'cancelled', label: 'Cancelled', category: 'terminal', tone: 'neutral' },
      { key: 'closed', label: 'Closed', category: 'terminal', tone: 'neutral' },
    ];
    const h = [
      entry('created', 'submitted'),
      entry('transitioned', 'in_review', 'submitted'),
      entry('transitioned', 'action_needed', 'in_review'),
    ];
    const p = wfPanelPath(record('action_needed', { states: caseStates, stateLabel: 'Action needed' }), h);
    expect(keys(p)).toEqual(['submitted', 'in_review', 'action_needed', 'approved']);
    // Reached, the rejection shows where it belongs: on the path, in the order the record went.
    const rejected = wfPanelPath(record('rejected', { states: caseStates, stateLabel: 'Rejected' }), [...h, entry('transitioned', 'rejected', 'action_needed')]);
    expect(keys(rejected).slice(0, 4)).toEqual(['submitted', 'in_review', 'action_needed', 'rejected']);
  });

  it('keeps a final state with no tone on the way forward: a lifecycle without tones keeps its end', () => {
    const untoned = [
      { key: 'draft', label: 'Draft', category: 'initial', tone: null },
      { key: 'in_review', label: 'In review', category: 'active', tone: null },
      { key: 'published', label: 'Published', category: 'terminal', tone: null },
    ];
    const p = wfPanelPath(record('draft', { states: untoned, stateLabel: 'Draft' }), [entry('created', 'draft')]);
    expect(keys(p)).toEqual(['draft', 'in_review', 'published']);
  });

  it('leaves a detour off the way forward until the record is there: a state whose moves only lead back (or end it)', () => {
    // A permit lifecycle: "More information needed" is reached from review and only goes back to it; Expired only
    // goes back to Issued or ends the permit. Neither is a step still to come.
    const permitStates = [
      { key: 'applied', label: 'Applied', category: 'initial', tone: 'neutral', next: ['in_review', 'action_needed'] },
      { key: 'in_review', label: 'In review', category: 'active', tone: 'info', next: ['action_needed', 'site_review', 'approved', 'refused'] },
      { key: 'action_needed', label: 'More information needed', category: 'active', tone: 'warning', next: ['in_review'] },
      { key: 'site_review', label: 'Site review', category: 'active', tone: 'info', next: ['action_needed', 'approved', 'refused'] },
      { key: 'approved', label: 'Approved', category: 'active', tone: 'success', next: ['issued'] },
      { key: 'refused', label: 'Refused', category: 'terminal', tone: 'danger', next: [] },
      { key: 'issued', label: 'Issued', category: 'active', tone: 'success', next: ['expired', 'revoked', 'closed'] },
      { key: 'expired', label: 'Expired', category: 'active', tone: 'warning', next: ['issued', 'revoked', 'closed'] },
      { key: 'revoked', label: 'Revoked', category: 'terminal', tone: 'danger', next: [] },
      { key: 'closed', label: 'Closed', category: 'terminal', tone: 'neutral', next: [] },
    ];
    const h = [entry('created', 'applied'), entry('transitioned', 'in_review', 'applied')];
    const ahead = wfPanelPath(record('in_review', { states: permitStates, stateLabel: 'In review' }), h);
    expect(keys(ahead)).toEqual(['applied', 'in_review', 'site_review', 'approved', 'issued']);
    // Reached, the detour shows where the record went.
    const detour = wfPanelPath(record('action_needed', { states: permitStates, stateLabel: 'More information needed' }),
      [...h, entry('transitioned', 'action_needed', 'in_review')]);
    expect(keys(detour)).toEqual(['applied', 'in_review', 'action_needed', 'site_review', 'approved', 'issued']);
    expect(detour.active).toBe(2);
    // A state whose moves only end the record (Approved → Closed in a case lifecycle) is still on the way forward.
    const caseLike = [
      { key: 'in_review', label: 'In review', category: 'initial', tone: 'info', next: ['approved'] },
      { key: 'approved', label: 'Approved', category: 'active', tone: 'success', next: ['closed'] },
      { key: 'closed', label: 'Closed', category: 'terminal', tone: 'neutral', next: [] },
    ];
    expect(keys(wfPanelPath(record('in_review', { states: caseLike, stateLabel: 'In review' }), []))).toEqual(['in_review', 'approved']);
    // An engine that sends no moves per state keeps the order-only path.
    const noMoves = permitStates.map(({ next: _, ...rest }) => rest);
    expect(keys(wfPanelPath(record('in_review', { states: noMoves, stateLabel: 'In review' }), h))).toContain('action_needed');
  });

  it('a record without history yet starts at its current state', () => {
    const p = wfPanelPath(record('Draft'), []);
    expect(keys(p)).toEqual(['Draft', 'Submitted', 'Review', 'Approved']);
    expect(p.active).toBe(0);
  });
});

function fakeApi(r: UiWfRecord, history: UiWfAuditEntry[]): UiWorkflowApi {
  return { record: async () => r, recordHistory: async () => history } as unknown as UiWorkflowApi;
}

@Component({
  imports: [UiWorkflowPanel],
  template: `<ui-workflow-panel entity="application" entityId="1" [layout]="layout()" [api]="api" [(open)]="open" />`,
})
class Host {
  layout = signal<UiWorkflowPanelLayout>('vertical');
  open = signal(false);
  api = fakeApi(record('Submitted'), [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft', { label: 'Submit' })]);
}

/** jsdom's PointerEvent drops pointerType, which the panel reads to tell a mouse from a finger. */
function pointer(type: string, pointerType: 'mouse' | 'touch'): Event {
  const e = new Event(type);
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  return e;
}

// jsdom has no ResizeObserver; the remarks box sizes itself with one.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

/** Lets a test hold an API call open and finish it later. */
function deferred<T>(): { promise: Promise<T>; resolve: (v: T) => void } {
  let resolve!: (v: T) => void;
  return { promise: new Promise<T>((r) => (resolve = r)), resolve };
}

describe('UiWorkflowPanel', () => {
  async function render(layout: UiWorkflowPanelLayout) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.layout.set(layout);
    fixture.detectChanges();
    // The fake API answers in a microtask; let it land, then render.
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('compact: the state as a badge and a strip, the moves, and one flat history newest first (what the record panel was)', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.layout.set('compact');
    fixture.componentInstance.api = fakeApi(record('Submitted', { transitions: [{ key: 'approve', label: 'Approve', to: 'Approved', toLabel: 'Approved', tone: 'success', confirm: null, form: null }] }),
      [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft', { label: 'Submit' })]);
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('ui-stepper')).toBeNull();
    expect([...el.querySelectorAll('.track li')].map((l) => l.textContent?.trim())).toEqual(['Draft', 'Submitted', 'Under review', 'Approved']);
    expect(el.querySelector('.track li.here')?.textContent?.trim()).toBe('Submitted');
    expect(el.querySelector('.track li.done')?.textContent?.trim()).toBe('Draft');
    expect([...el.querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).toContain('Approve');
    expect([...el.querySelectorAll('.log li .hw')].map((h) => h.textContent?.trim())).toEqual(['Submit: Draft → Submitted', 'Started in Draft']);
  });

  it('a record type with no lifecycle still shows its manual workflows and history, in every layout', async () => {
    for (const layout of ['vertical', 'horizontal', 'compact'] as const) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentInstance.layout.set(layout);
      fixture.componentInstance.api = fakeApi(
        { ...record('Draft'), lifecycle: null, lifecycleTitle: null, state: null, stateLabel: null, status: null, stateEnteredAt: null, states: [], manual: [{ key: 'remind', label: 'Send a reminder', form: null }] },
        [entry('started', null, null, {}, 'instance')]);
      fixture.detectChanges();
      await new Promise((r) => setTimeout(r));
      fixture.detectChanges();
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('No lifecycle for this record type.');
      expect([...el.querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).toContain('Send a reminder');
      expect(el.querySelectorAll('.log li').length).toBe(1);
    }
  });

  it('leaves out "since" when the record has no date for entering its state, and shows it when it has', async () => {
    for (const [enteredAt, shown] of [[null, false], [new Date().toISOString(), true]] as const) {
      for (const layout of ['vertical', 'horizontal'] as const) {
        const fixture = TestBed.createComponent(Host);
        fixture.componentInstance.layout.set(layout);
        fixture.componentInstance.api = fakeApi({ ...record('Draft'), stateEnteredAt: enteredAt }, []);
        fixture.detectChanges();
        await new Promise((r) => setTimeout(r));
        fixture.detectChanges();
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        expect(!!el.querySelector('.since'), `${layout}, date ${enteredAt}`).toBe(shown);
        if (!shown) expect(el.textContent).not.toMatch(/since\s*$/m);
      }
    }
  });

  it('a drawer still opens for a record with no lifecycle: its rail keeps one dot', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.layout.set('side-drawer');
    fixture.componentInstance.api = fakeApi({ ...record('Draft'), lifecycle: null, state: null, stateLabel: null, status: null, states: [] }, []);
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.rail ui-stepper li').length).toBe(1);
  });

  it('vertical: every state with its history, the current one marked', async () => {
    const { el } = await render('vertical');
    const steps = [...el.querySelectorAll('ui-stepper li.step')];
    expect(steps.map((s) => s.querySelector('.label')?.textContent?.trim())).toEqual(['Draft', 'Submitted', 'Under review', 'Approved']);
    expect(steps[1].getAttribute('aria-current')).toBe('step');
    expect(steps[0].classList.contains('done')).toBe(true);
    expect(steps[1].textContent).toContain('Submit: Draft → Submitted');
    expect(steps[3].textContent).toContain('Not reached yet');
  });

  it('the current state offers this person\'s moves; with none it says so', async () => {
    const { el } = await render('vertical');
    expect(el.textContent).toContain('Nothing for you to do here right now.');
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.api = fakeApi(
      record('Submitted', { transitions: [{ key: 'start', label: 'Start review', to: 'Review', toLabel: 'Under review', tone: 'primary', confirm: null, form: null }] }),
      [entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft')],
    );
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    const active = (fixture.nativeElement as HTMLElement).querySelector('li.step.active')!;
    expect(active.querySelector('ui-button')?.textContent?.trim()).toBe('Start review');
    expect(active.textContent).not.toContain('Nothing for you to do');
  });

  it('side drawer: a rail of dots; a mouse hover opens it, a finger does not', async () => {
    const { fixture, el } = await render('side-drawer');
    const rail = el.querySelector<HTMLButtonElement>('.rail')!;
    // Four steps: the ones it has been through, then the way forward (Rejected and Cancelled are outcomes).
    expect(rail.querySelectorAll('.step').length).toBe(4);
    expect(rail.getAttribute('aria-label')).toBe('Workflow: Submitted, step 2 of 4. Open');
    // A side rail names its state in its tooltip (never sideways text) and counts the steps for the phone button.
    expect(rail.querySelector('.rail-now')).toBeNull();
    expect(rail.querySelector('.rail-mini')?.textContent).toBe('2/4');
    expect(rail.getAttribute('title')).toBe('Workflow: Submitted, step 2 of 4. Open');

    rail.dispatchEvent(pointer('pointerenter', 'touch'));
    expect(fixture.componentInstance.open()).toBe(false);

    rail.dispatchEvent(pointer('pointerenter', 'mouse'));
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it('side drawer: names the current state and step beside the rail while it has keyboard focus, not as sideways text', async () => {
    const { el } = await render('side-drawer');
    const tip = el.querySelector<HTMLElement>('.rail + .rail-tip')!;
    expect(tip).not.toBeNull();
    expect(tip.textContent!.trim()).toBe('Submitted · 2/4');
    expect(tip.getAttribute('aria-hidden')).toBe('true');
    const css = ((UiWorkflowPanel as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? []).join('\n').replace(/\s+/g, ' ');
    expect(css).toMatch(/\.rail[^{,]*:focus-visible ?\+ ?\.rail-tip[^{]*\{ ?display: block/);
    // The bottom rail names its state in itself, so it has no tip.
    const bottom = await render('bottom-drawer');
    expect(bottom.el.querySelector('.rail-tip')).toBeNull();
  });

  it('a tap or click on the rail opens the drawer, and again closes it', async () => {
    const { fixture, el } = await render('side-drawer');
    const rail = el.querySelector<HTMLButtonElement>('.rail')!;
    rail.click();
    expect(fixture.componentInstance.open()).toBe(true);
    fixture.detectChanges();
    expect(rail.getAttribute('aria-expanded')).toBe('true');
    rail.click();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('a hover-opened drawer closes when the pointer leaves, but not while it is inside', async () => {
    const { fixture, el } = await render('bottom-drawer');
    const rail = el.querySelector<HTMLButtonElement>('.rail')!;
    rail.dispatchEvent(pointer('pointerenter', 'mouse'));
    rail.dispatchEvent(pointer('pointerleave', 'mouse'));
    await new Promise((r) => setTimeout(r, 350));
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('offers the reset to those allowed: confirm first, then the engine starts the record over', async () => {
    const calls: unknown[] = [];
    const fixture = TestBed.createComponent(Host);
    const r = record('Review', { reset: { label: 'Start over', to: 'Draft', toLabel: 'Draft', confirm: 'Start this application over?', form: null } });
    fixture.componentInstance.api = {
      record: async () => r,
      recordHistory: async () => [entry('created', 'Draft'), entry('transitioned', 'Review', 'Draft')],
      resetRecord: async (...args: unknown[]) => { calls.push(args); return record('Draft'); },
    } as unknown as UiWorkflowApi;
    fixture.detectChanges();
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const btn = [...el.querySelectorAll('ui-button')].find((b) => b.textContent?.trim() === 'Start over') as HTMLElement;
    expect(btn).toBeTruthy();
    expect(el.textContent).toContain('Back to “Draft”');
    btn.querySelector('button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.body.textContent).toContain('Start this application over?');
    const confirm = [...document.body.querySelectorAll('ui-modal ui-button, .ui-layer ui-button')].find((b) => b.textContent?.trim() === 'Start over' && !el.contains(b)) as HTMLElement;
    confirm.querySelector('button')!.click();
    await new Promise((res) => setTimeout(res));
    expect(calls).toEqual([['application', '1', {}, undefined, undefined, undefined]]);
  });

  it('lists what the workflow did in the reset: ticked by default, changed-since unticked, messages locked, and sends the chosen ids', async () => {
    const calls: unknown[] = [];
    const fixture = TestBed.createComponent(Host);
    const reset = { label: 'Start over', to: 'Draft', toLabel: 'Draft', confirm: null, form: null };
    const item = (id: string, kind: string, title: string, undoable: boolean, selected: boolean, warning: string | null = null) =>
      ({ id, kind, title, detail: null, workflow: 'Application review', step: 'Assign', undoable, selected, warning });
    fixture.componentInstance.api = {
      record: async () => record('Review', { reset }),
      recordHistory: async () => [entry('created', 'Draft')],
      resetPreview: async () => ({ reset, items: [
        item('created:document:d9', 'created', 'Delete Document “Checklist”', true, true),
        item('field:programme:p1:budget', 'field', 'Budget of Programme “Engineering”: back to 50000', true, false, 'Changed again since the workflow set it to 60000; ticking it overwrites that.'),
        item('message:s3', 'message', 'Message to Ali', false, false, 'Already sent; it can\'t be taken back.'),
      ] }),
      resetRecord: async (...args: unknown[]) => { calls.push(args); return record('Draft'); },
    } as unknown as UiWorkflowApi;
    fixture.detectChanges();
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    ([...el.querySelectorAll('ui-button')].find((b) => b.textContent?.trim() === 'Start over') as HTMLElement).querySelector('button')!.click();
    fixture.detectChanges();
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    await fixture.whenStable();
    // ngModel writes the ticks a tick later.
    fixture.detectChanges();
    await fixture.whenStable();
    const rows = [...document.body.querySelectorAll('.undo-list li')] as HTMLElement[];
    expect(rows.map((r) => r.querySelector('.undo-title')!.textContent!.trim())).toEqual([
      'Delete Document “Checklist”', 'Budget of Programme “Engineering”: back to 50000', 'Message to Ali',
    ]);
    const boxes = rows.map((r) => r.querySelector('input[type=checkbox]') as HTMLInputElement);
    expect(boxes.map((b) => b.checked)).toEqual([true, false, false]);
    expect(boxes[2].disabled).toBe(true);
    expect(rows[1].textContent).toContain('Changed again since');
    // Keep the new document, put the budget back.
    boxes[0].click();
    boxes[1].click();
    fixture.detectChanges();
    const confirm = [...document.body.querySelectorAll('ui-modal ui-button, .ui-layer ui-button')].find((b) => b.textContent?.trim() === 'Start over' && !el.contains(b)) as HTMLElement;
    confirm.querySelector('button')!.click();
    await new Promise((res) => setTimeout(res));
    expect(calls).toEqual([['application', '1', {}, ['field:programme:p1:budget'], undefined, undefined]]);
  });

  async function open(fixture: ReturnType<typeof TestBed.createComponent<Host>>, label: string): Promise<HTMLElement> {
    fixture.detectChanges();
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    ([...el.querySelectorAll('ui-button')].find((b) => b.textContent?.trim() === label) as HTMLElement).querySelector('button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    return el;
  }
  const dialogButton = (el: HTMLElement, label: string) =>
    ([...document.body.querySelectorAll('ui-modal ui-button, .ui-layer ui-button')].find((b) => b.textContent?.trim() === label && !el.contains(b)) as HTMLElement).querySelector('button')!;
  const remarks = () => document.body.querySelector('ui-modal textarea, .ui-layer textarea') as HTMLTextAreaElement | null;

  it('a red move asks for optional remarks and sends them; a required one refuses to go without', async () => {
    const calls: unknown[] = [];
    const fixture = TestBed.createComponent(Host);
    const reject = { key: 'reject', label: 'Reject', to: 'Draft', toLabel: 'Draft', tone: 'danger', confirm: null, form: null };
    let comment: string | undefined = undefined;
    fixture.componentInstance.api = {
      record: async () => record('Review', { transitions: [{ ...reject, comment } as never] }),
      recordHistory: async () => [entry('created', 'Draft')],
      applyTransition: async (...args: unknown[]) => { calls.push(args); return record('Draft'); },
    } as unknown as UiWorkflowApi;
    let el = await open(fixture, 'Reject');
    expect(document.body.textContent).toContain('Remarks (optional)');
    const box = remarks()!;
    box.value = '  Missing transcript ';
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    dialogButton(el, 'Reject').click();
    await new Promise((res) => setTimeout(res));
    expect(calls).toEqual([['application', '1', 'reject', {}, 'Missing transcript']]);

    // Required: nothing is sent until there are remarks.
    calls.length = 0;
    comment = 'required' as never;
    const again = TestBed.createComponent(Host);
    again.componentInstance.api = fixture.componentInstance.api;
    el = await open(again, 'Reject');
    expect(document.body.textContent).toContain('Remarks (required)');
    dialogButton(el, 'Reject').click();
    await new Promise((res) => setTimeout(res));
    again.detectChanges();
    expect(calls).toEqual([]);
    expect(document.body.textContent).toContain('Add remarks to explain this.');
  });

  it('a move that is not red, has no form and no setting goes straight through', async () => {
    const calls: unknown[] = [];
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.api = {
      record: async () => record('Draft', { transitions: [{ key: 'submit', label: 'Submit', to: 'Review', toLabel: 'Review', tone: 'primary', confirm: null, form: null }] }),
      recordHistory: async () => [entry('created', 'Draft')],
      applyTransition: async (...args: unknown[]) => { calls.push(args); return record('Review'); },
    } as unknown as UiWorkflowApi;
    await open(fixture, 'Submit');
    await new Promise((res) => setTimeout(res));
    expect(calls).toEqual([['application', '1', 'submit', {}, undefined]]);
  });

  it('the reset can\'t be confirmed while its list is loading, and sends remarks with it', async () => {
    const calls: unknown[] = [];
    const preview = deferred<unknown>();
    const fixture = TestBed.createComponent(Host);
    const reset = { label: 'Start over', to: 'Draft', toLabel: 'Draft', confirm: null, form: null };
    fixture.componentInstance.api = {
      record: async () => record('Review', { reset }),
      recordHistory: async () => [entry('created', 'Draft')],
      resetPreview: () => preview.promise,
      resetRecord: async (...args: unknown[]) => { calls.push(args); return record('Draft'); },
    } as unknown as UiWorkflowApi;
    const el = await open(fixture, 'Start over');
    expect(document.body.textContent).toContain('Looking up what the workflow did');
    expect(dialogButton(el, 'Start over').disabled).toBe(true);
    preview.resolve({ reset, token: 'tk1', items: [{ id: 'created:document:d9', kind: 'created', title: 'Delete Document “Checklist”', detail: null, workflow: 'W', step: 'S', undoable: true, selected: true, warning: null }] });
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dialogButton(el, 'Start over').disabled).toBe(false);
    const box = remarks()!;
    box.value = 'Wrong programme';
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    dialogButton(el, 'Start over').click();
    await new Promise((res) => setTimeout(res));
    // The list's token goes back with it, so a list that changed since fails instead of overwriting.
    expect(calls).toEqual([['application', '1', {}, ['created:document:d9'], 'Wrong programme', 'tk1']]);
  });

  it('after a stale list the reset reads it again and keeps what the person unticked', async () => {
    let reads = 0;
    const calls: unknown[] = [];
    const fixture = TestBed.createComponent(Host);
    const reset = { label: 'Start over', to: 'Draft', toLabel: 'Draft', confirm: null, form: null };
    const item = (id: string, title: string) => ({ id, kind: 'field', title, detail: null, workflow: 'W', step: 'S', undoable: true, selected: true, warning: null });
    fixture.componentInstance.api = {
      record: async () => record('Review', { reset }),
      recordHistory: async () => [entry('created', 'Draft')],
      resetPreview: async () => ({ reset, items: ++reads === 1 ? [item('a', 'Keep me'), item('b', 'Take back')] : [item('a', 'Keep me'), item('b', 'Take back'), item('c', 'New one')] }),
      resetRecord: async (...args: unknown[]) => {
        calls.push(args);
        if (calls.length === 1) throw new UiWfApiError(409, 'resetChanged', 'What the workflow did has changed.');
        return record('Draft');
      },
    } as unknown as UiWorkflowApi;
    const el = await open(fixture, 'Start over');
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const rows = () => [...document.body.querySelectorAll('.undo-list li')] as HTMLElement[];
    (rows()[0].querySelector('input[type=checkbox]') as HTMLInputElement).click();
    fixture.detectChanges();
    dialogButton(el, 'Start over').click();
    await new Promise((res) => setTimeout(res));
    await new Promise((res) => setTimeout(res));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(rows().map((r) => (r.querySelector('input[type=checkbox]') as HTMLInputElement).checked)).toEqual([false, true, true]);
    expect(document.body.textContent).toContain('What the workflow did has changed.');
    dialogButton(el, 'Start over').click();
    await new Promise((res) => setTimeout(res));
    expect(calls.at(-1)).toEqual(['application', '1', {}, ['b', 'c'], undefined, undefined]);
  });

  it('lists the record\'s workflows still running: a stopped one opens with its steps, a waiting one opens when clicked', async () => {
    const run = (id: string, title: string, status: string, error: string | null = null) => ({
      id, definitionId: 'd', definitionKey: 'k', title, version: 1, kind: 'automation', parentId: null, reason: null, entity: 'application', entityId: '1',
      entityTitle: 'A', status, state: null, stateLabel: null, error, errorStepId: null, initiatorId: null, initiatorName: null,
      startedAt: new Date().toISOString(), updatedAt: '', endedAt: null, trigger: null, steps: [], tokens: [], outputs: null, variables: null, tasks: null,
    });
    const instances = [run('w1', 'Tell the panel', 'waiting'), run('s1', 'Pay approved scholarships', 'incident', 'Bank API: 503'), run('d1', 'Old run', 'completed')];
    const loaded: string[] = [];
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.layout.set('compact');
    fixture.componentInstance.api = {
      ...fakeApi(record('Submitted', { instances: instances as never }), []),
      instance: async (id: string) => { loaded.push(id); return instances.find((i) => i.id === id); },
      instanceDefinition: async () => ({ ...createWorkflow('automation', 'W', 'application'), steps: [] }),
      me: async () => ({ can: { intervene: true } }),
    } as unknown as UiWorkflowApi;
    fixture.detectChanges();
    for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r)); fixture.detectChanges(); await fixture.whenStable(); }
    const el = fixture.nativeElement as HTMLElement;
    const rows = [...el.querySelectorAll('.run')] as HTMLElement[];
    // Stopped first, finished runs not listed.
    expect(rows.map((r) => r.querySelector('.rt')?.textContent?.trim())).toEqual(['Pay approved scholarships', 'Tell the panel']);
    expect(rows[0].querySelector('.rs')?.textContent).toContain('Bank API: 503');
    expect(rows[0].querySelector('ui-wf-run-view')).not.toBeNull();
    expect(rows[1].querySelector('ui-wf-run-view')).toBeNull();
    expect([...rows[0].querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).toContain('Try again');
    (rows[1].querySelector('.run-row') as HTMLButtonElement).click();
    for (let i = 0; i < 3; i++) { await new Promise((r) => setTimeout(r)); fixture.detectChanges(); await fixture.whenStable(); }
    expect(rows[1].querySelector('ui-wf-run-view')).not.toBeNull();
    expect(loaded).toEqual(['s1', 'w1']);
  });
  it('a run stopped by a parked reminder (incident, task still open) is listed first, open, with the readable error and Try again', async () => {
    const run = (id: string, title: string, status: string, error: string | null = null) => ({
      id, definitionId: 'd', definitionKey: 'k', title, version: 1, kind: 'run', parentId: 'rec', reason: 'onEnter:s', entity: 'application', entityId: '1',
      entityTitle: 'A', status, state: null, stateLabel: null, error, errorStepId: null, initiatorId: null, initiatorName: null,
      startedAt: new Date().toISOString(), updatedAt: '', endedAt: null, trigger: null, steps: [], tokens: [{ id: 'root', status: 'waiting', waiting: 'task', stepId: null }],
      outputs: null, variables: null, tasks: null,
    });
    const instances = [run('w1', 'Tell the panel', 'waiting'), run('p1', 'Remind the reviewer', 'incident', 'A timer (reminder) failed 10 times and was stopped: InvalidOperationException: mail down')];
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.layout.set('compact');
    fixture.componentInstance.api = {
      ...fakeApi(record('Submitted', { instances: instances as never }), []),
      instance: async (id: string) => instances.find((i) => i.id === id),
      instanceDefinition: async () => ({ ...createWorkflow('automation', 'W', 'application'), steps: [] }),
      me: async () => ({ can: { intervene: true } }),
    } as unknown as UiWorkflowApi;
    fixture.detectChanges();
    for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r)); fixture.detectChanges(); await fixture.whenStable(); }
    const el = fixture.nativeElement as HTMLElement;
    const rows = [...el.querySelectorAll('.run')] as HTMLElement[];
    expect(rows.map((r) => r.querySelector('.rt')?.textContent?.trim())).toEqual(['Remind the reviewer', 'Tell the panel']);
    expect(rows[0].querySelector('.wf-chip')?.textContent?.trim()).toBe('Stopped');
    expect(rows[0].querySelector('.rs')?.textContent?.trim()).toBe('A reminder failed 10 times and was stopped: mail down');
    expect(rows[0].querySelector('ui-wf-run-view')).not.toBeNull();
    expect(rows[1].querySelector('ui-wf-run-view')).toBeNull();
    expect([...rows[0].querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).toEqual(expect.arrayContaining(['Try again', 'Skip']));
    expect(el.querySelector('.runs h3')?.textContent?.trim()).toBe('Running');
  });
});

describe('UiWorkflowPanel when the record itself is stuck (a parked timer: status incident)', () => {
  const error = 'A timer (auto:tx) failed 10 times and was stopped: InvalidOperationException: The database refused writing application.status.';
  const submit = { key: 'submit', label: 'Submit', to: 'Submitted', toLabel: 'Submitted', tone: 'primary', confirm: null, form: null };
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => { for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r)); f.detectChanges(); await f.whenStable(); } };
  const buttons = (root: ParentNode) => [...root.querySelectorAll('ui-button')].map((b) => b.textContent?.trim());
  const press = (root: ParentNode, label: string) => ([...root.querySelectorAll('ui-button')].find((b) => b.textContent?.trim() === label) as HTMLElement).querySelector('button')!.click();

  function stuckApi(intervene: boolean) {
    const calls: unknown[][] = [];
    let status = 'incident';
    const api = {
      record: async () => record('Draft', status === 'incident' ? { status: 'incident', error, transitions: [submit] } : { status: 'active', error: null, transitions: [submit] }),
      recordHistory: async () => [],
      me: async () => ({ can: { intervene } }),
      instances: async (q: unknown) => {
        calls.push(['instances', q]);
        return { total: 2, items: [{ id: 'other', definitionKey: 'another', kind: 'record', status: 'incident' }, { id: 'ri1', definitionKey: 'review', kind: 'record', status: 'incident' }] };
      },
      retry: async (id: string) => { calls.push(['retry', id]); status = 'active'; return {}; },
      skip: async (id: string) => { calls.push(['skip', id]); status = 'active'; return {}; },
    } as unknown as UiWorkflowApi;
    return { api, calls };
  }

  async function render(intervene: boolean, layout: UiWorkflowPanelLayout = 'compact') {
    const { api, calls } = stuckApi(intervene);
    const f = TestBed.createComponent(SwitchHost);
    f.componentInstance.layout.set(layout);
    f.componentInstance.api = api;
    await settle(f);
    return { f, el: f.nativeElement as HTMLElement, calls };
  }

  it('shows a warning banner with the readable error, and the moves still work', async () => {
    for (const layout of ['vertical', 'horizontal', 'compact'] as const) {
      const { el } = await render(false, layout);
      const banner = el.querySelector('ui-alert.stuck');
      expect(banner?.getAttribute('ng-reflect-tone') ?? banner?.querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('warning');
      expect(banner?.textContent).toContain('Needs attention');
      expect(banner?.textContent).toContain('An automatic move failed 10 times and was stopped: The database refused writing application.status.');
      expect(buttons(el)).toContain('Submit');
    }
  });

  it('people who may not intervene read the reason and that someone has been told, without buttons', async () => {
    const { el } = await render(false);
    const banner = el.querySelector('ui-alert.stuck')!;
    expect(banner.textContent).toContain('Someone who looks after workflows has been told.');
    expect(buttons(banner)).toEqual([]);
  });

  it('Try again finds the record\'s own lifecycle instance and retries it, then reads the record again', async () => {
    const { f, el, calls } = await render(true);
    const banner = el.querySelector('ui-alert.stuck')!;
    expect(buttons(banner)).toEqual(['Try again', 'Skip']);
    press(banner, 'Try again');
    await settle(f);
    expect(calls).toEqual([
      ['instances', { entity: 'application', entityId: '1', kind: ['record'], status: ['incident'], take: 10 }],
      ['retry', 'ri1'],
    ]);
    expect(el.querySelector('ui-alert.stuck')).toBeNull();
  });

  it('Skip asks first, then skips the record\'s lifecycle instance', async () => {
    const { f, el, calls } = await render(true);
    press(el.querySelector('ui-alert.stuck')!, 'Skip');
    await settle(f);
    expect(calls).toEqual([]);
    expect(document.body.textContent).toContain('Skip the automatic move');
    const confirm = [...document.body.querySelectorAll('ui-modal ui-button, .ui-layer ui-button')].find((b) => b.textContent?.trim() === 'Skip it') as HTMLElement;
    confirm.querySelector('button')!.click();
    await settle(f);
    expect(calls.map((c) => c[0])).toEqual(['instances', 'skip']);
    expect(calls[1]).toEqual(['skip', 'ri1']);
    expect(el.querySelector('ui-alert.stuck')).toBeNull();
  });
});

describe('wfPanelPath after a reset and with a cut-short history', () => {
  it('groups what happened before the latest reset apart; states visited only before it count as not reached', () => {
    const h = [
      entry('created', 'Draft'), entry('transitioned', 'Submitted', 'Draft'), entry('transitioned', 'Review', 'Submitted'),
      entry('reset', 'Draft', 'Review', { label: 'Start over' }), entry('transitioned', 'Submitted', 'Draft'),
    ];
    const p = wfPanelPath(record('Submitted'), h);
    expect(p.earlier.map((e) => e.seq)).toEqual(h.slice(0, 3).map((e) => e.seq));
    expect(keys(p)).toEqual(['Draft', 'Submitted', 'Review', 'Approved']);
    expect(p.steps[0].entries.map((e) => e.action)).toEqual(['reset']);
    // "Under review" was only reached before starting over: no entries, so it reads as not reached.
    expect(p.steps[2].entries).toEqual([]);
    expect(p.active).toBe(1);
  });

  it('entries before the first move of a cut-short history belong to the state that move left', () => {
    const task = entry('created', null, null, { title: 'Check' }, 'task');
    const moved = entry('transitioned', 'Review', 'Submitted');
    const p = wfPanelPath(record('Review'), [task, moved]);
    expect(keys(p).slice(0, 2)).toEqual(['Submitted', 'Review']);
    expect(p.steps[0].entries.map((e) => e.id)).toEqual([task.id]);
  });
});

describe('UiWorkflowPanel reloads', () => {
  async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }, rounds = 4) {
    for (let i = 0; i < rounds; i++) { await new Promise((r) => setTimeout(r)); f.detectChanges(); await f.whenStable(); }
  }

  it('drops the old record\'s buttons at once when it is pointed at another record', async () => {
    const second = deferred<UiWfRecord>();
    const api = {
      record: (_e: string, id: string) => (id === '1'
        ? Promise.resolve(record('Draft', { transitions: [{ key: 'submit', label: 'Submit', to: 'Submitted', toLabel: 'Submitted', tone: 'primary', confirm: null, form: null }] }))
        : second.promise),
      recordHistory: async () => [],
    } as unknown as UiWorkflowApi;
    const f2 = TestBed.createComponent(SwitchHost);
    f2.componentInstance.api = api;
    await settle(f2);
    const el2 = f2.nativeElement as HTMLElement;
    expect([...el2.querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).toContain('Submit');
    f2.componentInstance.id.set('2');
    await settle(f2);
    expect([...el2.querySelectorAll('ui-button')].map((b) => b.textContent?.trim())).not.toContain('Submit');
    expect(el2.textContent).toContain('Loading…');
    second.resolve(record('Review', { id: '2' }));
    await settle(f2);
    expect(el2.textContent).toContain('Under review');
  });

  it('fires (changed) after any reload that finds a new state, not only for moves made in the panel', async () => {
    let state = 'Submitted';
    const changed: string[] = [];
    const f = TestBed.createComponent(SwitchHost);
    f.componentInstance.api = { record: async () => record(state, { tasks: [] }), recordHistory: async () => [] } as unknown as UiWorkflowApi;
    f.componentInstance.onChanged = (r) => changed.push(r.state ?? '');
    await settle(f);
    const panel = f.debugElement.query((d) => d.componentInstance instanceof UiWorkflowPanel).componentInstance as UiWorkflowPanel;
    await panel.reload();
    expect(changed).toEqual([]);
    state = 'Review';
    await panel.reload();
    expect(changed).toEqual(['Review']);
  });

  it('shows a failed reload over the record it still shows, and a failed history as such', async () => {
    let fail = false;
    const f = TestBed.createComponent(SwitchHost);
    f.componentInstance.layout.set('compact');
    f.componentInstance.api = {
      record: async () => { if (fail) throw new UiWfApiError(503, 'unavailable', 'The engine is not answering.'); return record('Submitted'); },
      recordHistory: async () => { throw new Error('nope'); },
    } as unknown as UiWorkflowApi;
    await settle(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('The history could not be loaded.');
    expect(el.textContent).not.toContain('Nothing yet.');
    fail = true;
    const panel = f.debugElement.query((d) => d.componentInstance instanceof UiWorkflowPanel).componentInstance as UiWorkflowPanel;
    await panel.reload();
    f.detectChanges();
    expect(el.querySelector('.stale')?.textContent).toContain('The engine is not answering.');
    expect(el.querySelector('ui-workflow-state-badge')).not.toBeNull();
  });

  it('says "Stopped" over runs that all stopped, and looks again every 15 s while one is still going', async () => {
    const run = (id: string, status: string) => ({ id, title: id, status, startedAt: new Date().toISOString(), error: null } as never);
    let instances = [run('s1', 'incident')];
    let reads = 0;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      const f = TestBed.createComponent(SwitchHost);
      f.componentInstance.layout.set('compact');
      f.componentInstance.api = {
        record: async () => { reads++; return record('Submitted', { instances }); }, recordHistory: async () => [],
        instance: () => new Promise(() => undefined), instanceDefinition: () => new Promise(() => undefined),
      } as unknown as UiWorkflowApi;
      await settle(f);
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('.runs h3')?.textContent?.trim()).toBe('Stopped');
      const before = reads;
      vi.advanceTimersByTime(16_000);
      await settle(f);
      expect(reads).toBe(before);

      instances = [run('s1', 'incident'), run('w1', 'waiting')];
      const panel = f.debugElement.query((d) => d.componentInstance instanceof UiWorkflowPanel).componentInstance as UiWorkflowPanel;
      await panel.reload();
      await settle(f);
      expect(el.querySelector('.runs h3')?.textContent?.trim()).toBe('Running');
      const now = reads;
      vi.advanceTimersByTime(15_000);
      await settle(f);
      expect(reads).toBe(now + 1);
      f.destroy();
      vi.advanceTimersByTime(30_000);
      await new Promise((r) => setTimeout(r));
      expect(reads).toBe(now + 1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('vertical: what happened before starting over is grouped apart, not under states not reached', async () => {
    const h = [entry('created', 'Draft'), entry('transitioned', 'Review', 'Draft'), entry('reset', 'Draft', 'Review', { label: 'Start over' })];
    const f = TestBed.createComponent(SwitchHost);
    f.componentInstance.api = { record: async () => record('Draft'), recordHistory: async () => h } as unknown as UiWorkflowApi;
    await settle(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('details.earlier summary')?.textContent?.trim()).toBe('Earlier, before starting over (2)');
    const review = [...el.querySelectorAll('ui-stepper li.step')].find((s) => s.querySelector('.label')?.textContent?.trim() === 'Under review')!;
    expect(review.textContent).toContain('Not reached yet');
  });

  it('reads 500 history entries and says when only the latest were read', async () => {
    const takes: unknown[] = [];
    const many = Array.from({ length: 500 }, () => entry('created', null, null, { title: 'x' }, 'task'));
    const f = TestBed.createComponent(SwitchHost);
    f.componentInstance.layout.set('compact');
    f.componentInstance.api = { record: async () => record('Submitted'), recordHistory: async (_e: string, _i: string, take: number) => { takes.push(take); return many; } } as unknown as UiWorkflowApi;
    await settle(f);
    expect(takes).toEqual([500]);
    expect((f.nativeElement as HTMLElement).textContent).toContain('Showing the latest 500 entries.');
  });

  it('compact strip: passed states are styled as passed, not as not reached', () => {
    const css = (UiWorkflowPanel as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n');
    expect(css).toMatch(/\.track\S*\s+li\.done[^{]*\{[^}]*--ui-color-success/);
  });
});

@Component({
  imports: [UiWorkflowPanel],
  template: `<ui-workflow-panel entity="application" [entityId]="id()" [layout]="layout()" [api]="api" (changed)="onChanged($event)" />`,
})
class SwitchHost {
  id = signal('1');
  layout = signal<UiWorkflowPanelLayout>('vertical');
  api!: UiWorkflowApi;
  onChanged: (r: UiWfRecord) => void = () => undefined;
}

describe('UiWorkflowPanel side rail size', () => {
  const css = () =>
    ((UiWorkflowPanel as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles ?? [])
      .join('\n')
      .replace(/\s+/g, ' ');

  it('keeps its footprint (edge gap + width) to --ui-wf-rail-size, floating inside the screen, never clipping its dots', () => {
    const styles = css();
    expect(styles).toMatch(/width: ?calc\(var\(--[^)]*ui-wf-rail-size\) - var\(--[^)]*ui-space-1\)\)/);
    expect(styles).toMatch(/\.rail\[data-edge=["']?right["']?\][^{]*\{ ?right: var\(--[^)]*ui-space-1\)/);
    // A long path scrolls inside the pill instead of hiding its last dots.
    expect(styles).toMatch(/overflow-y: auto/);
    expect(styles).not.toMatch(/writing-mode/);
  });

  it('becomes a small round step-count button on phones instead of a rail over the content', () => {
    const phone = css().slice(css().indexOf('@media (max-width: 600px)'));
    expect(phone).toMatch(/width: var\(--[^)]*ui-size-touch\); height: var\(--[^)]*ui-size-touch\)/);
    expect(phone).toMatch(/ui-stepper[^{]*\{ ?display: none/);
    expect(phone).toMatch(/\.rail-mini[^{]*\{ ?display: inline/);
  });

  it('grows the touch target in height only, never sideways over the content', () => {
    const blocks = [...css().matchAll(/@media \(pointer: ?coarse\) ?\{(.*?\}) ?\}/g)].map(
      (m) => m[1],
    );
    const rail = blocks.find((b) => b.includes('.rail'));
    expect(rail).toBeDefined();
    expect(rail).toContain('min-height: var(--ui-size-touch)');
    // Only the bottom rail may widen to the touch size; the side rails keep --ui-wf-rail-size.
    expect(rail).not.toMatch(/\.rail\[_ngcontent-%COMP%\] ?\{[^}]*min-width/);
    expect(rail).toMatch(
      /\.rail\[data-edge=["']?bottom["']?\]\[_ngcontent-%COMP%\] ?\{[^}]*min-width/,
    );
  });
});
